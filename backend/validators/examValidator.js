import { body } from 'express-validator';
import { EXAM_TYPES } from '../utils/constants.js';

const subjectRules = [
  body('subjects').isArray({ min: 1 }).withMessage('Add at least one subject'),
  body('subjects.*.subject').isMongoId().withMessage('Each exam subject needs a valid subject id'),
  body('subjects.*.totalMarks').isFloat({ min: 1 }).withMessage('Total marks must be at least 1').toFloat(),
  body('subjects.*.passingMarks').isFloat({ min: 0 }).withMessage('Passing marks cannot be negative').toFloat(),
  body('subjects.*.examDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid exam date').toDate(),
];

const commonRules = [
  body('examType').optional().isIn(EXAM_TYPES).withMessage(`examType must be one of: ${EXAM_TYPES.join(', ')}`),
  body('startDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid start date').toDate(),
  body('endDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid end date').toDate(),
];

export const createExamRules = [
  body('name').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Exam name is required (max 100 characters)'),
  body('class').isMongoId().withMessage('A valid class is required'),
  body('academicYear').optional({ values: 'falsy' }).isString().trim(),
  ...commonRules,
  ...subjectRules,
];

export const updateExamRules = [
  body('name').optional().isString().trim().isLength({ min: 1, max: 100 }).withMessage('Exam name must be 1-100 characters'),
  ...commonRules,
  body('subjects').optional().isArray({ min: 1 }).withMessage('Add at least one subject'),
  body('subjects.*.subject').isMongoId().withMessage('Each exam subject needs a valid subject id'),
  body('subjects.*.totalMarks').isFloat({ min: 1 }).withMessage('Total marks must be at least 1').toFloat(),
  body('subjects.*.passingMarks').isFloat({ min: 0 }).withMessage('Passing marks cannot be negative').toFloat(),
  body('subjects.*.examDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid exam date').toDate(),
];

export const publishRules = [body('isPublished').isBoolean().withMessage('isPublished must be true or false').toBoolean()];
