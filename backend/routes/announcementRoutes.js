import { Router } from 'express';
import {
  getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement,
} from '../controllers/announcementController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules } from '../validators/commonValidator.js';
import { announcementRules } from '../validators/announcementValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

router.get('/', listQueryRules, validate, getAnnouncements);
router.post('/', authorize(ROLES.ADMIN), announcementRules(), validate, createAnnouncement);
router.put('/:id', authorize(ROLES.ADMIN), idParam(), announcementRules(true), validate, updateAnnouncement);
router.delete('/:id', authorize(ROLES.ADMIN), idParam(), validate, deleteAnnouncement);

export default router;
