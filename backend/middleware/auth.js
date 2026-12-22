import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const extractToken = (req) => {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.split(' ')[1];
  if (req.cookies && req.cookies.token) return req.cookies.token;
  return null;
};

/**
 * Authentication: accepts either `Authorization: Bearer <token>` or the HTTP-only `token` cookie.
 * Attaches the fresh user document to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw new ApiError(401, 'Not authenticated. Please log in.');

  // JsonWebTokenError / TokenExpiredError are converted to 401 by the error handler
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'The account belonging to this token no longer exists.');
  if (!user.isActive) throw new ApiError(401, 'Your account has been deactivated.');
  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(401, 'Password was changed recently. Please log in again.');
  }

  req.user = user;
  next();
});
