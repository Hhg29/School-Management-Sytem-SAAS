import { body } from 'express-validator';
import { FEE_FREQUENCIES, PAYMENT_METHODS } from '../utils/constants.js';

const itemRules = (prefix = 'items') => [
  body(prefix).isArray({ min: 1 }).withMessage('Add at least one fee item'),
  body(`${prefix}.*.title`).isString().trim().notEmpty().withMessage('Each fee item needs a title'),
  body(`${prefix}.*.amount`).isFloat({ min: 0 }).withMessage('Item amount must be a number >= 0').toFloat(),
];

export const feeStructureRules = (isUpdate = false) => [
  ...(isUpdate ? [] : [body('class').isMongoId().withMessage('A valid class is required')]),
  body('academicYear').optional({ values: 'falsy' }).isString().trim(),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  ...itemRules(),
  body('items.*.frequency').optional().isIn(FEE_FREQUENCIES).withMessage(`frequency must be one of: ${FEE_FREQUENCIES.join(', ')}`),
];

const amountExtras = [
  body('discount').optional().isFloat({ min: 0 }).withMessage('Discount cannot be negative').toFloat(),
  body('fine').optional().isFloat({ min: 0 }).withMessage('Fine cannot be negative').toFloat(),
  body('feeMonth').optional({ values: 'falsy' }).isInt({ min: 1, max: 12 }).withMessage('feeMonth must be 1-12').toInt(),
  body('feeYear').optional({ values: 'falsy' }).isInt({ min: 2000, max: 2100 }).withMessage('feeYear must be 2000-2100').toInt(),
  body('remarks').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
];

export const createFeeRules = [
  body('student').isMongoId().withMessage('A valid student is required'),
  body('title').isString().trim().isLength({ min: 1, max: 150 }).withMessage('Invoice title is required (max 150 characters)'),
  body('dueDate').isISO8601().withMessage('A valid due date is required').toDate(),
  ...itemRules(),
  ...amountExtras,
];

export const updateFeeRules = [
  body('title').optional().isString().trim().isLength({ min: 1, max: 150 }).withMessage('Title must be 1-150 characters'),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date').toDate(),
  body('items').optional().isArray({ min: 1 }).withMessage('Add at least one fee item'),
  body('items.*.title').isString().trim().notEmpty().withMessage('Each fee item needs a title'),
  body('items.*.amount').isFloat({ min: 0 }).withMessage('Item amount must be a number >= 0').toFloat(),
  ...amountExtras,
];

export const generateFeeRules = [
  body('classId').isMongoId().withMessage('A valid classId is required'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('month must be 1-12').toInt(),
  body('year').isInt({ min: 2000, max: 2100 }).withMessage('year must be 2000-2100').toInt(),
  body('dueDate').isISO8601().withMessage('A valid due date is required').toDate(),
  body('title').optional({ values: 'falsy' }).isString().trim().isLength({ max: 150 }),
  body('discount').optional().isFloat({ min: 0 }).withMessage('Discount cannot be negative').toFloat(),
  body('includeFrequencies').optional().isArray({ min: 1 }).withMessage('includeFrequencies must be a non-empty array'),
  body('includeFrequencies.*').isIn(FEE_FREQUENCIES).withMessage(`frequency must be one of: ${FEE_FREQUENCIES.join(', ')}`),
];

export const paymentRules = [
  body('amount').isFloat({ gt: 0 }).withMessage('Payment amount must be greater than 0').toFloat(),
  body('method').optional().isIn(PAYMENT_METHODS).withMessage(`method must be one of: ${PAYMENT_METHODS.join(', ')}`),
  body('paidOn').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid payment date').toDate(),
  body('reference').optional({ values: 'falsy' }).isString().trim().isLength({ max: 100 }),
  body('note').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 }),
];
