import { body } from 'express-validator';
import { GENDERS, TEACHER_STATUS } from '../utils/constants.js';

export const teacherRules = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('employeeId')).isString().trim().notEmpty().withMessage('Employee ID is required'),
    f(body('firstName')).isString().trim().isLength({ min: 1, max: 50 }).withMessage('First name is required (max 50 characters)'),
    f(body('lastName')).isString().trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required (max 50 characters)'),
    f(body('gender')).isIn(GENDERS).withMessage(`Gender must be one of: ${GENDERS.join(', ')}`),
    f(body('phone')).isString().trim().notEmpty().withMessage('Phone number is required'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email address'),
    body('dateOfBirth').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date of birth').toDate(),
    body('joiningDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid joining date').toDate(),
    body('experienceYears').optional().isFloat({ min: 0 }).withMessage('Experience cannot be negative').toFloat(),
    body('salary').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Salary cannot be negative').toFloat(),
    body('status').optional().isIn(TEACHER_STATUS).withMessage(`Status must be one of: ${TEACHER_STATUS.join(', ')}`),
    body('subjects').optional().isArray().withMessage('subjects must be an array'),
    body('subjects.*').isMongoId().withMessage('Invalid subject id'),
  ];
};
