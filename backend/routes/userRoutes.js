import { Router } from 'express';
import { getUsers, resetUserPassword, setUserStatus } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules } from '../validators/commonValidator.js';
import { resetPasswordRules, setStatusRules } from '../validators/userValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect, authorize(ROLES.ADMIN));

router.get('/', listQueryRules, validate, getUsers);
router.put('/:id/password', idParam(), resetPasswordRules, validate, resetUserPassword);
router.put('/:id/status', idParam(), setStatusRules, validate, setUserStatus);

export default router;
