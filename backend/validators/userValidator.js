import { body } from 'express-validator';

export const resetPasswordRules = [
  body('newPassword').isString().withMessage('New password is required').bail().isLength({ min: 6, max: 128 }).withMessage('Password must be at least 6 characters'),
];

export const setStatusRules = [body('isActive').isBoolean().withMessage('isActive must be true or false').toBoolean()];
