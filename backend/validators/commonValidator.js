import { body, param, query } from 'express-validator';

export const idParam = (name = 'id') => param(name).isMongoId().withMessage(`Invalid ${name}`);

export const listQueryRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

// Optional login account created together with a student/teacher profile
export const accountRules = [
  body('account').optional().isObject().withMessage('account must be an object'),
  body('account.email')
    .if(body('account').exists())
    .isString()
    .withMessage('Account email is required')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Account email is invalid'),
  body('account.password')
    .if(body('account').exists())
    .isString()
    .withMessage('Account password is required')
    .bail()
    .isLength({ min: 6, max: 128 })
    .withMessage('Account password must be at least 6 characters'),
];
