import { Router } from 'express';
import { markAttendance, getAttendanceSheet, getClassSummary, getStudentAttendance } from '../controllers/attendanceController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { markAttendanceRules, sheetQueryRules, classSummaryRules, studentAttendanceRules } from '../validators/attendanceValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.post('/', authorize(ROLES.ADMIN, ROLES.TEACHER), markAttendanceRules, validate, markAttendance);
router.get('/sheet', authorize(ROLES.ADMIN, ROLES.TEACHER), sheetQueryRules, validate, getAttendanceSheet);
router.get('/class-summary', authorize(ROLES.ADMIN, ROLES.TEACHER), classSummaryRules, validate, getClassSummary);
router.get('/student/:studentId', studentAttendanceRules, validate, getStudentAttendance);

export default router;
