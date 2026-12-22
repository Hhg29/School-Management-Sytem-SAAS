import { body } from 'express-validator';

export const subjectRules = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('name')).isString().trim().isLength({ min: 1, max: 100 }).withMessage('Subject name is required (max 100 characters)'),
    f(body('code')).isString().trim().isLength({ min: 1, max: 20 }).withMessage('Subject code is required (max 20 characters)'),
    body('description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }).withMessage('Description is too long'),
    body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  ];
};
