import { body } from 'express-validator';
import { WEEK_DAYS, TIME_REGEX } from '../utils/constants.js';

const subjectsRules = [
  body('subjects').optional().isArray().withMessage('subjects must be an array'),
  body('subjects.*.subject').isMongoId().withMessage('Each subject entry needs a valid subject id'),
  body('subjects.*.teacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid teacher id'),
];

export const classRules = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('name')).isString().trim().isLength({ min: 1, max: 50 }).withMessage('Class name is required (max 50 characters)'),
    body('section').optional().isString().trim().isLength({ min: 1, max: 10 }).withMessage('Section must be 1-10 characters'),
    f(body('academicYear')).isString().trim().notEmpty().withMessage('Academic year is required (e.g. 2026-2027)'),
    body('classTeacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid class teacher id'),
    body('capacity').optional().isInt({ min: 1, max: 500 }).withMessage('Capacity must be between 1 and 500').toInt(),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
    ...subjectsRules,
  ];
};

export const classSubjectsRules = [
  body('subjects').isArray().withMessage('subjects must be an array'),
  body('subjects.*.subject').isMongoId().withMessage('Each subject entry needs a valid subject id'),
  body('subjects.*.teacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid teacher id'),
];

export const timetableRules = [
  body('timetable').isArray().withMessage('timetable must be an array'),
  body('timetable.*.day').isIn(WEEK_DAYS).withMessage(`day must be one of: ${WEEK_DAYS.join(', ')}`),
  body('timetable.*.periods').isArray().withMessage('periods must be an array'),
  body('timetable.*.periods.*.subject').isMongoId().withMessage('Each period needs a valid subject id'),
  body('timetable.*.periods.*.teacher').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid teacher id'),
  body('timetable.*.periods.*.startTime').matches(TIME_REGEX).withMessage('startTime must be HH:mm'),
  body('timetable.*.periods.*.endTime').matches(TIME_REGEX).withMessage('endTime must be HH:mm'),
  body('timetable.*.periods.*.room').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 }),
];
