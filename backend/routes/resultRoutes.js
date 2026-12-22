import { Router } from 'express';
import {
  saveResults, getResultSheet, getExamResults, getStudentResults, getReportCard, deleteResult,
} from '../controllers/resultController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/commonValidator.js';
import { saveResultsRules } from '../validators/resultValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const staff = authorize(ROLES.ADMIN, ROLES.TEACHER);

router.put('/exam/:examId', staff, idParam('examId'), saveResultsRules, validate, saveResults);
router.get('/exam/:examId/sheet', staff, idParam('examId'), validate, getResultSheet);
router.get('/exam/:examId', staff, idParam('examId'), validate, getExamResults);

router.get('/student/:studentId', idParam('studentId'), validate, getStudentResults);
router.get('/report-card/:examId/:studentId', idParam('examId'), idParam('studentId'), validate, getReportCard);

router.delete('/:id', staff, idParam(), validate, deleteResult);

export default router;
