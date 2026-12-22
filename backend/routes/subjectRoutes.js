import { Router } from 'express';
import { getSubjects, getSubject, createSubject, updateSubject, deleteSubject } from '../controllers/subjectController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/commonValidator.js';
import { subjectRules } from '../validators/subjectValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', getSubjects);
router.get('/:id', idParam(), validate, getSubject);
router.post('/', authorize(ROLES.ADMIN), subjectRules(), validate, createSubject);
router.put('/:id', authorize(ROLES.ADMIN), idParam(), subjectRules(true), validate, updateSubject);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteSubject);

export default router;
