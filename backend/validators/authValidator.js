import { body } from 'express-validator';
import { ROLE_VALUES } from '../utils/constants.js';

const emailRule = body('email')
  .isString()
  .withMessage('Email is required')
  .bail()
  .trim()
  .toLowerCase()
  .isEmail()
  .withMessage('Please provide a valid email address');

export const loginRules = [
  emailRule,
  body('password').isString().withMessage('Password is required').bail().notEmpty().withMessage('Password is required'),
];

export const registerRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  emailRule,
  body('password')
    .isString()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be at least 6 characters'),
  body('role').isIn(ROLE_VALUES).withMessage(`Role must be one of: ${ROLE_VALUES.join(', ')}`),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }).withMessage('Phone is too long'),
];

export const updateProfileRules = [
  body('name')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }).withMessage('Phone is too long'),
  body('avatar').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).withMessage('Avatar URL is too long'),
];

export const changePasswordRules = [
  body('currentPassword').isString().withMessage('Current password is required').bail().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .withMessage('New password is required')
    .bail()
    .isLength({ min: 6, max: 128 })
    .withMessage('New password must be at least 6 characters')
    .bail()
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('New password must be different from the current password'),
];
