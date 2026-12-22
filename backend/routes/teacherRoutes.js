import { Router } from 'express';
import {
  getTeachers, getTeacher, getMyTimetable, createTeacher, updateTeacher, deleteTeacher,
} from '../controllers/teacherController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules, accountRules } from '../validators/commonValidator.js';
import { teacherRules } from '../validators/teacherValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', authorize(ROLES.ADMIN), listQueryRules, validate, getTeachers);
router.get('/me/timetable', authorize(ROLES.TEACHER), getMyTimetable); // must stay above "/:id"
router.get('/:id', authorize(ROLES.ADMIN, ROLES.TEACHER), idParam(), validate, getTeacher);

router.post('/', authorize(ROLES.ADMIN), teacherRules(), accountRules, validate, createTeacher);
router.put('/:id', authorize(ROLES.ADMIN), idParam(), teacherRules(true), accountRules, validate, updateTeacher);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteTeacher);

export default router;
