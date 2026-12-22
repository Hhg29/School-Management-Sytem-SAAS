import { Router } from 'express';
import { getAdminDashboard, getTeacherDashboard, getStudentDashboard } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/admin', authorize(ROLES.ADMIN), getAdminDashboard);
router.get('/teacher', authorize(ROLES.TEACHER), getTeacherDashboard);
router.get('/student', authorize(ROLES.STUDENT), getStudentDashboard);

export default router;
