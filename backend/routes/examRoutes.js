import { Router } from 'express';
import { getExams, getExam, createExam, updateExam, setPublished, deleteExam } from '../controllers/examController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules } from '../validators/commonValidator.js';
import { createExamRules, updateExamRules, publishRules } from '../validators/examValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', listQueryRules, validate, getExams);
router.get('/:id', idParam(), validate, getExam);

router.post('/', authorize(ROLES.ADMIN, ROLES.TEACHER), createExamRules, validate, createExam);
router.put('/:id', authorize(ROLES.ADMIN, ROLES.TEACHER), idParam(), updateExamRules, validate, updateExam);
router.patch('/:id/publish', authorize(ROLES.ADMIN), idParam(), publishRules, validate, setPublished);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteExam);

export default router;
