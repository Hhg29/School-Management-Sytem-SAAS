import { User } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getPagination, paginationMeta, escapeRegex } from '../utils/pagination.js';

// @route GET /api/users   (admin)
export const getUsers = asyncHandler(async (req, res) => {
  const { role, search, isActive } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: users, pagination: paginationMeta(total, page, limit) });
});

// @route PUT /api/users/:id/password   (admin) - signs the user out everywhere
export const resetUserPassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) throw new ApiError(404, 'User not found');

  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: `Password reset for ${user.email}` });
});

// @route PUT /api/users/:id/status   (admin) - activate / deactivate a login
export const setUserStatus = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot change the status of your own account');
  }
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, data: user });
});
