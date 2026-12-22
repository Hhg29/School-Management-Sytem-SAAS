import { body, query, param } from 'express-validator';
import { ATTENDANCE_VALUES } from '../utils/constants.js';

export const markAttendanceRules = [
  body('classId').isMongoId().withMessage('A valid classId is required'),
  body('date').isISO8601().withMessage('A valid date (YYYY-MM-DD) is required'),
  body('records').isArray({ min: 1, max: 500 }).withMessage('records must be a non-empty array'),
  body('records.*.student').isMongoId().withMessage('Each record needs a valid student id'),
  body('records.*.status').isIn(ATTENDANCE_VALUES).withMessage(`status must be one of: ${ATTENDANCE_VALUES.join(', ')}`),
  body('records.*.remark').optional({ values: 'falsy' }).isString().trim().isLength({ max: 200 }),
];

export const sheetQueryRules = [
  query('classId').isMongoId().withMessage('A valid classId is required'),
  query('date').optional().isISO8601().withMessage('date must be YYYY-MM-DD'),
];

const monthYear = [
  query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('year must be between 2000 and 2100'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('month must be between 1 and 12'),
];

export const classSummaryRules = [query('classId').isMongoId().withMessage('A valid classId is required'), ...monthYear];

export const studentAttendanceRules = [param('studentId').isMongoId().withMessage('Invalid studentId'), ...monthYear];
