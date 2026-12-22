import { User, Teacher, Student } from '../models/index.js';
import { ROLES } from '../utils/constants.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const isProd = () => process.env.NODE_ENV === 'production';

// Cross-site (Vercel -> Render) cookies need SameSite=None + Secure in production
const cookieBaseOptions = () => ({
  httpOnly: true,
  secure: isProd(),
  sameSite: isProd() ? 'none' : 'lax',
});

// Role-specific profile so the frontend knows the teacher/student record behind a login
const getProfile = async (user) => {
  if (user.role === ROLES.TEACHER) {
    return Teacher.findOne({ user: user._id })
      .populate('subjects', 'name code')
      .populate('classes', 'name section academicYear');
  }
  if (user.role === ROLES.STUDENT) {
    return Student.findOne({ user: user._id }).populate('class', 'name section academicYear');
  }
  return null;
};

const sendTokenResponse = (user, statusCode, res, profile = null) => {
  const token = user.getSignedJwtToken();
  const days = Number(process.env.JWT_COOKIE_EXPIRE) || 7;

  res
    .status(statusCode)
    .cookie('token', token, {
      ...cookieBaseOptions(),
      expires: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    })
    .json({ success: true, token, user, profile });
};

// @desc    Log in (returns a Bearer token and also sets an HTTP-only cookie)
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact the school administration.');
  }

  await User.updateOne({ _id: user._id }, { lastLogin: new Date() });
  const profile = await getProfile(user);

  sendTokenResponse(user, 200, res, profile);
});

// @desc    Log out (clears the cookie; clients using Bearer tokens simply discard the token)
// @route   POST /api/auth/logout
// @access  Public
export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie('token', cookieBaseOptions());
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// @desc    Current user + role profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const profile = await getProfile(req.user);
  res.status(200).json({ success: true, user: req.user, profile });
});

// @desc    Create a user account of any role
// @route   POST /api/auth/register
// @access  Private (Admin)
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  if (await User.exists({ email })) {
    throw new ApiError(409, 'A user with this email already exists');
  }

  const user = await User.create({ name, email, password, role, phone });
  res.status(201).json({ success: true, user });
});

// @desc    Update own name / phone / avatar (email and role cannot be changed here)
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  ['name', 'phone', 'avatar'].forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({ success: true, user });
});

// @desc    Change own password (issues a fresh token because older tokens become invalid)
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res);
});
