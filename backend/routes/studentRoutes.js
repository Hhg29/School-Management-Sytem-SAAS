import { Router } from 'express';
import { getStudents, getStudent, createStudent, updateStudent, deleteStudent } from '../controllers/studentController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules, accountRules } from '../validators/commonValidator.js';
import { studentRules } from '../validators/studentValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', authorize(ROLES.ADMIN, ROLES.TEACHER), listQueryRules, validate, getStudents);
router.get('/:id', idParam(), validate, getStudent); // admin, teacher of the class, the student themself

router.post('/', authorize(ROLES.ADMIN), studentRules(), accountRules, validate, createStudent);
router.put('/:id', authorize(ROLES.ADMIN), idParam(), studentRules(true), accountRules, validate, updateStudent);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteStudent);

export default router;
