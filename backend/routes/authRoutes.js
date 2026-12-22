import { Router } from 'express';
import {
  login,
  logout,
  getMe,
  register,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import {
  loginRules,
  registerRules,
  updateProfileRules,
  changePasswordRules,
} from '../validators/authValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.post('/login', loginLimiter, loginRules, validate, login);
router.post('/logout', logout);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfileRules, validate, updateProfile);
router.put('/change-password', protect, changePasswordRules, validate, changePassword);

router.post('/register', protect, authorize(ROLES.ADMIN), registerRules, validate, register);

export default router;
