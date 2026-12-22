import { body } from 'express-validator';

export const saveResultsRules = [
  body('entries').isArray({ min: 1, max: 200 }).withMessage('entries must be a non-empty array (max 200)'),
  body('entries.*.student').isMongoId().withMessage('Each entry needs a valid student id'),
  body('entries.*.marks').isArray({ min: 1 }).withMessage('Each entry needs at least one subject mark'),
  body('entries.*.marks.*.subject').isMongoId().withMessage('Each mark needs a valid subject id'),
  body('entries.*.marks.*.obtainedMarks').isFloat({ min: 0 }).withMessage('Obtained marks must be a number >= 0').toFloat(),
  body('entries.*.remarks').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }),
];
