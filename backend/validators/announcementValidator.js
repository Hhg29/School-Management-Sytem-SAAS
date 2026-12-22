import { body } from 'express-validator';
import { ANNOUNCEMENT_AUDIENCES, ANNOUNCEMENT_PRIORITIES } from '../utils/constants.js';

export const announcementRules = (isUpdate = false) => {
  const f = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    f(body('title')).isString().trim().isLength({ min: 1, max: 150 }).withMessage('Title is required (max 150 characters)'),
    f(body('content')).isString().trim().isLength({ min: 1, max: 3000 }).withMessage('Content is required (max 3000 characters)'),
    body('audience').optional().isArray({ min: 1 }).withMessage('audience must be a non-empty array'),
    body('audience.*').isIn(ANNOUNCEMENT_AUDIENCES).withMessage(`audience must be: ${ANNOUNCEMENT_AUDIENCES.join(', ')}`),
    body('class').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid class id'),
    body('priority').optional().isIn(ANNOUNCEMENT_PRIORITIES).withMessage(`priority must be one of: ${ANNOUNCEMENT_PRIORITIES.join(', ')}`),
    body('isPinned').optional().isBoolean().withMessage('isPinned must be true or false').toBoolean(),
    body('expiresAt').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid expiry date').toDate(),
  ];
};
