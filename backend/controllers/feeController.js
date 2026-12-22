import mongoose from 'mongoose';
import { Fee, FeeStructure, Student, Class } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { getPagination, paginationMeta, escapeRegex } from '../utils/pagination.js';
import { getOwnStudentId } from '../utils/access.js';
import { MONTH_NAMES } from '../utils/dates.js';
import { round2 } from '../utils/grade.js';
import { ROLES, FEE_STATUS } from '../utils/constants.js';

const OPEN_STATUSES = [FEE_STATUS.UNPAID, FEE_STATUS.PARTIAL];

const feePopulate = [
  { path: 'student', select: 'firstName lastName admissionNumber rollNumber' },
  { path: 'class', select: 'name section academicYear' },
];

const FEE_FIELDS = ['title', 'feeMonth', 'feeYear', 'items', 'discount', 'fine', 'dueDate', 'remarks'];

// ---------------------------------------------------------------- fee structures (admin)

// @route GET /api/fees/structures
export const getFeeStructures = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.class) filter.class = req.query.class;
  if (req.query.academicYear) filter.academicYear = req.query.academicYear;

  const structures = await FeeStructure.find(filter)
    .populate('class', 'name section academicYear')
    .sort({ academicYear: -1 });
  res.json({ success: true, count: structures.length, data: structures });
});

// @route POST /api/fees/structures
export const createFeeStructure = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.body.class);
  if (!cls) throw new ApiError(400, 'The selected class does not exist');

  const structure = await FeeStructure.create({
    class: cls._id,
    academicYear: req.body.academicYear || cls.academicYear,
    items: req.body.items,
    isActive: req.body.isActive,
  });
  res.status(201).json({ success: true, data: structure });
});

// @route PUT /api/fees/structures/:id
export const updateFeeStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.findById(req.params.id);
  if (!structure) throw new ApiError(404, 'Fee structure not found');

  structure.set(pick(req.body, ['academicYear', 'items', 'isActive']));
  await structure.save();
  res.json({ success: true, data: structure });
});

// @route DELETE /api/fees/structures/:id
export const deleteFeeStructure = asyncHandler(async (req, res) => {
  const structure = await FeeStructure.findById(req.params.id);
  if (!structure) throw new ApiError(404, 'Fee structure not found');
  await structure.deleteOne();
  res.json({ success: true, message: 'Fee structure deleted (existing invoices are unaffected)' });
});

// ---------------------------------------------------------------- invoices

// @route POST /api/fees/generate   (admin)
// Creates one invoice per active student of the class from the class fee structure.
// Students who already have an invoice with the same title/month/year are skipped, so it is safe to re-run.
export const generateFees = asyncHandler(async (req, res) => {
  const { classId, month, year, dueDate, discount = 0, includeFrequencies = ['monthly'] } = req.body;

  const cls = await Class.findById(classId);
  if (!cls) throw new ApiError(404, 'Class not found');

  const structure = await FeeStructure.findOne({ class: classId, academicYear: cls.academicYear, isActive: true });
  if (!structure) {
    throw new ApiError(404, `No active fee structure for ${cls.displayName} (${cls.academicYear}). Create one first.`);
  }

  const items = structure.items
    .filter((item) => includeFrequencies.includes(item.frequency))
    .map((item) => ({ title: item.title, amount: item.amount }));
  if (!items.length) throw new ApiError(400, 'The fee structure has no items for the selected frequencies');

  const title = req.body.title || `Fee - ${MONTH_NAMES[month - 1]} ${year}`;
  const students = await Student.find({ class: classId, status: 'active' }).select('_id');
  if (!students.length) throw new ApiError(400, 'This class has no active students');

  const existing = await Fee.find({
    class: classId, feeMonth: month, feeYear: year, title, student: { $in: students.map((s) => s._id) },
  }).select('student');
  const alreadyBilled = new Set(existing.map((f) => String(f.student)));
  const toBill = students.filter((s) => !alreadyBilled.has(String(s._id)));

  await Fee.create(
    toBill.map((s) => ({
      student: s._id, class: classId, title, feeMonth: month, feeYear: year,
      items, discount, dueDate, createdBy: req.user._id,
    }))
  );

  res.status(201).json({
    success: true,
    message: `${toBill.length} invoice(s) created, ${alreadyBilled.size} skipped (already billed)`,
    data: { created: toBill.length, skipped: alreadyBilled.size, title },
  });
});

// @route POST /api/fees   (admin) - single invoice
export const createFee = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.body.student).select('class');
  if (!student) throw new ApiError(400, 'The selected student does not exist');

  const fee = await Fee.create({
    ...pick(req.body, FEE_FIELDS),
    student: student._id,
    class: student.class,
    createdBy: req.user._id,
  });
  const populated = await Fee.findById(fee._id).populate(feePopulate);
  res.status(201).json({ success: true, data: populated });
});

// @route GET /api/fees   (admin; student -> own invoices only)
// Filters: student, class, status, month, year, defaulters=true (unpaid/partial and past due), from/to (due date), search
export const getFees = asyncHandler(async (req, res) => {
  const { student, class: classId, status, month, year, defaulters, search, from, to } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (req.user.role === ROLES.STUDENT) filter.student = await getOwnStudentId(req.user);
  else if (student) filter.student = student;

  if (classId) filter.class = classId;
  if (month) filter.feeMonth = Number(month);
  if (year) filter.feeYear = Number(year);

  const isDefaulterQuery = defaulters === 'true';
  if (isDefaulterQuery) {
    filter.status = OPEN_STATUSES.includes(status) ? status : { $in: OPEN_STATUSES };
    filter.dueDate = { $lt: new Date() };
  } else if (status) {
    filter.status = status;
  }

  if (from || to) {
    filter.dueDate = { ...(filter.dueDate || {}), ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to) }) };
  }

  if (search && req.user.role === ROLES.ADMIN) {
    const term = String(search).trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    const matches = await Student.find({
      $or: [
        { firstName: rx }, { lastName: rx }, { admissionNumber: rx },
        { $expr: { $regexMatch: { input: { $concat: ['$firstName', ' ', '$lastName'] }, regex: escapeRegex(term), options: 'i' } } },
      ],
    }).select('_id');
    filter.$or = [{ invoiceNumber: rx }, { student: { $in: matches.map((s) => s._id) } }];
  }

  const sort = isDefaulterQuery ? { dueDate: 1 } : { createdAt: -1 };
  const [fees, total] = await Promise.all([
    Fee.find(filter).populate(feePopulate).sort(sort).skip(skip).limit(limit),
    Fee.countDocuments(filter),
  ]);

  res.json({ success: true, data: fees, pagination: paginationMeta(total, page, limit) });
});

// @route GET /api/fees/summary   (admin) - totals for optional class / month / year filters
export const getFeeSummary = asyncHandler(async (req, res) => {
  const match = {};
  if (req.query.class) match.class = new mongoose.Types.ObjectId(req.query.class);
  if (req.query.month) match.feeMonth = Number(req.query.month);
  if (req.query.year) match.feeYear = Number(req.query.year);

  const [totals, byStatus, overdue] = await Promise.all([
    Fee.aggregate([
      { $match: match },
      { $group: { _id: null, invoices: { $sum: 1 }, billed: { $sum: '$netAmount' }, collected: { $sum: '$amountPaid' }, outstanding: { $sum: '$balance' } } },
    ]),
    Fee.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 }, balance: { $sum: '$balance' } } },
    ]),
    Fee.aggregate([
      { $match: { ...match, status: { $in: OPEN_STATUSES }, dueDate: { $lt: new Date() } } },
      { $group: { _id: null, invoices: { $sum: 1 }, amount: { $sum: '$balance' } } },
    ]),
  ]);

  const t = totals[0] || { invoices: 0, billed: 0, collected: 0, outstanding: 0 };
  res.json({
    success: true,
    data: {
      invoices: t.invoices,
      billed: round2(t.billed),
      collected: round2(t.collected),
      outstanding: round2(t.outstanding),
      collectionRate: t.billed ? round2((t.collected / t.billed) * 100) : 0,
      overdue: { invoices: overdue[0] ? overdue[0].invoices : 0, amount: round2(overdue[0] ? overdue[0].amount : 0) },
      byStatus: byStatus.map((s) => ({ status: s._id, count: s.count, balance: round2(s.balance) })),
    },
  });
});

const loadFeeFor = async (req) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw new ApiError(404, 'Invoice not found');
  if (req.user.role === ROLES.STUDENT && String(fee.student) !== String(await getOwnStudentId(req.user))) {
    throw new ApiError(403, 'You do not have access to this invoice');
  }
  return fee;
};

// @route GET /api/fees/:id   (admin, the student themself)
export const getFee = asyncHandler(async (req, res) => {
  const fee = await loadFeeFor(req);
  await fee.populate([...feePopulate, { path: 'payments.receivedBy', select: 'name' }]);
  res.json({ success: true, data: fee });
});

// @route PUT /api/fees/:id   (admin)
export const updateFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw new ApiError(404, 'Invoice not found');

  fee.set(pick(req.body, FEE_FIELDS));
  await fee.save(); // totals/status are recalculated; lowering the amount below what was already paid is rejected

  const populated = await Fee.findById(fee._id).populate(feePopulate);
  res.json({ success: true, data: populated });
});

// @route DELETE /api/fees/:id   (admin) - only invoices without payments
export const deleteFee = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw new ApiError(404, 'Invoice not found');
  if (fee.payments.length) {
    throw new ApiError(409, 'This invoice has payments recorded. Void the payments first.');
  }
  await fee.deleteOne();
  res.json({ success: true, message: 'Invoice deleted' });
});

// @route POST /api/fees/:id/payments   (admin) - record a (partial) payment
export const recordPayment = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw new ApiError(404, 'Invoice not found');
  if (fee.balance <= 0) throw new ApiError(409, 'This invoice is already fully paid');

  const amount = round2(req.body.amount);
  if (amount > fee.balance) {
    throw new ApiError(400, `Payment exceeds the outstanding balance (${fee.balance})`);
  }

  fee.payments.push({
    amount,
    method: req.body.method,
    paidOn: req.body.paidOn,
    reference: req.body.reference,
    note: req.body.note,
    receivedBy: req.user._id,
  });
  await fee.save();

  const receipt = fee.payments[fee.payments.length - 1];
  const populated = await Fee.findById(fee._id).populate(feePopulate);
  res.status(201).json({ success: true, message: `Payment of ${amount} recorded`, receipt, data: populated });
});

// @route DELETE /api/fees/:id/payments/:paymentId   (admin) - void a payment
export const voidPayment = asyncHandler(async (req, res) => {
  const fee = await Fee.findById(req.params.id);
  if (!fee) throw new ApiError(404, 'Invoice not found');
  if (!fee.payments.id(req.params.paymentId)) throw new ApiError(404, 'Payment not found');

  fee.payments.pull(req.params.paymentId);
  await fee.save();

  const populated = await Fee.findById(fee._id).populate(feePopulate);
  res.json({ success: true, message: 'Payment voided', data: populated });
});
