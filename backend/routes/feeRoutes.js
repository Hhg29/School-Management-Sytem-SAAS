import { Router } from 'express';
import {
  getFeeStructures, createFeeStructure, updateFeeStructure, deleteFeeStructure,
  generateFees, createFee, getFees, getFeeSummary, getFee, updateFee, deleteFee, recordPayment, voidPayment,
} from '../controllers/feeController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import validate from '../middleware/validate.js';
import { idParam, listQueryRules } from '../validators/commonValidator.js';
import {
  feeStructureRules, createFeeRules, updateFeeRules, generateFeeRules, paymentRules,
} from '../validators/feeValidator.js';
import { ROLES } from '../utils/constants.js';

const router = Router();
router.use(protect);

const admin = authorize(ROLES.ADMIN);

// Static paths first, so they are not captured by "/:id"
router.get('/structures', admin, getFeeStructures);
router.post('/structures', admin, feeStructureRules(), validate, createFeeStructure);
router.put('/structures/:id', admin, idParam(), feeStructureRules(true), validate, updateFeeStructure);
router.delete('/structures/:id', admin, idParam(), validate, deleteFeeStructure);

router.get('/summary', admin, getFeeSummary);
router.post('/generate', admin, generateFeeRules, validate, generateFees);

router.get('/', authorize(ROLES.ADMIN, ROLES.STUDENT), listQueryRules, validate, getFees);
router.post('/', admin, createFeeRules, validate, createFee);

router.get('/:id', authorize(ROLES.ADMIN, ROLES.STUDENT), idParam(), validate, getFee);
router.put('/:id', admin, idParam(), updateFeeRules, validate, updateFee);
router.delete('/:id', admin, idParam(), validate, deleteFee);

router.post('/:id/payments', admin, idParam(), paymentRules, validate, recordPayment);
router.delete('/:id/payments/:paymentId', admin, idParam(), idParam('paymentId'), validate, voidPayment);

export default router;
