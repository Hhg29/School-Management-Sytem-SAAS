import { Exam, ExamResult, Class } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { getPagination, paginationMeta, escapeRegex } from '../utils/pagination.js';
import { assertClassAccess, resolveClassScope } from '../utils/access.js';
import { ROLES } from '../utils/constants.js';

const populateRefs = [
  { path: 'class', select: 'name section academicYear' },
  { path: 'subjects.subject', select: 'name code' },
];

// Every exam subject must be a subject that the class actually studies
const assertSubjectsBelongToClass = (cls, subjects) => {
  const classSubjects = new Set(cls.subjects.map((s) => String(s.subject)));
  if (!classSubjects.size) throw new ApiError(400, 'Assign subjects to the class before creating an exam');
  for (const s of subjects) {
    if (!classSubjects.has(String(s.subject))) {
      throw new ApiError(400, 'Every exam subject must be one of the class subjects');
    }
  }
};

// @route GET /api/exams   (all roles, scoped to their classes)
export const getExams = asyncHandler(async (req, res) => {
  const { class: classId, academicYear, isPublished, search } = req.query;
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = {};

  const classScope = await resolveClassScope(req.user, classId);
  if (classScope) filter.class = classScope;
  if (academicYear) filter.academicYear = academicYear;
  if (isPublished !== undefined) filter.isPublished = isPublished === 'true';
  if (search) filter.name = new RegExp(escapeRegex(search), 'i');

  const [exams, total] = await Promise.all([
    Exam.find(filter).populate(populateRefs).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Exam.countDocuments(filter),
  ]);
  res.json({ success: true, data: exams, pagination: paginationMeta(total, page, limit) });
});

// @route GET /api/exams/:id
export const getExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id).populate(populateRefs);
  if (!exam) throw new ApiError(404, 'Exam not found');
  if (req.user.role !== ROLES.ADMIN) await resolveClassScope(req.user, exam.class._id);
  res.json({ success: true, data: exam });
});

// @route POST /api/exams   (admin, teacher of the class)
export const createExam = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.body.class);
  if (!cls) throw new ApiError(400, 'The selected class does not exist');
  await assertClassAccess(req.user, cls._id);
  assertSubjectsBelongToClass(cls, req.body.subjects);

  const exam = await Exam.create({
    ...pick(req.body, ['name', 'examType', 'startDate', 'endDate', 'subjects']),
    class: cls._id,
    academicYear: req.body.academicYear || cls.academicYear,
    createdBy: req.user._id,
  });

  const populated = await Exam.findById(exam._id).populate(populateRefs);
  res.status(201).json({ success: true, data: populated });
});

// @route PUT /api/exams/:id   (admin, teacher of the class)
export const updateExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) throw new ApiError(404, 'Exam not found');
  await assertClassAccess(req.user, exam.class);

  if (req.body.subjects) {
    if (await ExamResult.exists({ exam: exam._id })) {
      throw new ApiError(409, 'Marks have already been entered, so the exam subjects can no longer be changed');
    }
    const cls = await Class.findById(exam.class);
    assertSubjectsBelongToClass(cls, req.body.subjects);
  }

  exam.set(pick(req.body, ['name', 'examType', 'startDate', 'endDate', 'subjects']));
  await exam.save();

  const populated = await Exam.findById(exam._id).populate(populateRefs);
  res.json({ success: true, data: populated });
});

// @route PATCH /api/exams/:id/publish   (admin) - students/parents only see results of published exams
export const setPublished = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) throw new ApiError(404, 'Exam not found');

  if (req.body.isPublished && !(await ExamResult.exists({ exam: exam._id }))) {
    throw new ApiError(400, 'Enter marks before publishing the results');
  }
  exam.isPublished = req.body.isPublished;
  await exam.save();

  res.json({
    success: true,
    message: exam.isPublished ? 'Results published' : 'Results hidden from students',
    data: { _id: exam._id, isPublished: exam.isPublished },
  });
});

// @route DELETE /api/exams/:id   (admin) - also deletes all results of the exam
export const deleteExam = asyncHandler(async (req, res) => {
  const exam = await Exam.findById(req.params.id);
  if (!exam) throw new ApiError(404, 'Exam not found');

  await ExamResult.deleteMany({ exam: exam._id });
  await exam.deleteOne();
  res.json({ success: true, message: 'Exam and its results deleted' });
});
