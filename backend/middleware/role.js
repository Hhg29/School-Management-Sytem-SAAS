import ApiError from '../utils/ApiError.js';

/**
 * Role-based access control. Must run after `protect`.
 * Usage: router.get('/', protect, authorize(ROLES.ADMIN, ROLES.TEACHER), handler)
 */
export const authorize =
  (...allowedRoles) =>
  (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, 'Not authenticated. Please log in.'));
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Your role (${req.user.role}) cannot perform this action.`)
      );
    }
    next();
  };
