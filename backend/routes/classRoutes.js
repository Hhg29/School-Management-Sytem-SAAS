import { Router } from 'express';
import {
  getClasses, getClass, getClassStudents, createClass, updateClass,
  setClassSubjects, setTimetable, deleteClass,
} from '../controllers/classController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/commonValidator.js';
import { classRules, classSubjectsRules, timetableRules } from '../validators/classValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', getClasses);
router.get('/:id', idParam(), validate, getClass);
router.get('/:id/students', authorize(ROLES.ADMIN, ROLES.TEACHER), idParam(), validate, getClassStudents);

router.post('/', authorize(ROLES.ADMIN), classRules(), validate, createClass);
router.put('/:id', authorize(ROLES.ADMIN), idParam(), classRules(true), validate, updateClass);
router.put('/:id/subjects', authorize(ROLES.ADMIN), idParam(), classSubjectsRules, validate, setClassSubjects);
router.put('/:id/timetable', authorize(ROLES.ADMIN), idParam(), timetableRules, validate, setTimetable);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteClass);

export default router;
