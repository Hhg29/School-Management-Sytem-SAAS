import { body } from 'express-validator';
import { GENDERS, BLOOD_GROUPS, STUDENT_STATUS } from '../utils/constants.js';

export const studentRules = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('admissionNumber')).isString().trim().notEmpty().withMessage('Admission number is required'),
    body('rollNumber').optional({ values: 'falsy' }).isString().trim().isLength({ max: 20 }).withMessage('Roll number is too long'),
    f(body('firstName')).isString().trim().isLength({ min: 1, max: 50 }).withMessage('First name is required (max 50 characters)'),
    f(body('lastName')).isString().trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required (max 50 characters)'),
    f(body('gender')).isIn(GENDERS).withMessage(`Gender must be one of: ${GENDERS.join(', ')}`),
    f(body('dateOfBirth')).isISO8601().withMessage('A valid date of birth is required').toDate(),
    body('bloodGroup').optional({ values: 'falsy' }).isIn(BLOOD_GROUPS).withMessage(`Blood group must be one of: ${BLOOD_GROUPS.join(', ')}`),
    f(body('class')).isMongoId().withMessage('A valid class is required'),
    body('admissionDate').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid admission date').toDate(),
    body('status').optional().isIn(STUDENT_STATUS).withMessage(`Status must be one of: ${STUDENT_STATUS.join(', ')}`),
    f(body('guardian')).isObject().withMessage('Guardian information is required'),
    body('guardian.name').if(body('guardian').exists()).isString().trim().notEmpty().withMessage('Guardian name is required'),
    body('guardian.phone').if(body('guardian').exists()).isString().trim().notEmpty().withMessage('Guardian phone is required'),
    body('guardian.email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid guardian email'),
  ];
};
