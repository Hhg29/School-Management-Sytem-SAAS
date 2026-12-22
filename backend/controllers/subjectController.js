import { Subject, Class, Exam, Teacher } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { escapeRegex } from '../utils/pagination.js';

const FIELDS = ['name', 'code', 'description', 'isActive'];

// @route GET /api/subjects   (any logged-in user)
export const getSubjects = asyncHandler(async (req, res) => {
  const { search, isActive } = req.query;
  const filter = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { code: rx }];
  }
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const subjects = await Subject.find(filter).sort('name');
  res.json({ success: true, count: subjects.length, data: subjects });
});

// @route GET /api/subjects/:id
export const getSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new ApiError(404, 'Subject not found');
  res.json({ success: true, data: subject });
});

// @route POST /api/subjects   (admin)
export const createSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.create(pick(req.body, FIELDS));
  res.status(201).json({ success: true, data: subject });
});

// @route PUT /api/subjects/:id   (admin)
export const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new ApiError(404, 'Subject not found');
  subject.set(pick(req.body, FIELDS));
  await subject.save();
  res.json({ success: true, data: subject });
});

// @route DELETE /api/subjects/:id   (admin)
export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) throw new ApiError(404, 'Subject not found');

  const [usedInClass, usedInExam] = await Promise.all([
    Class.exists({ 'subjects.subject': subject._id }),
    Exam.exists({ 'subjects.subject': subject._id }),
  ]);
  if (usedInClass || usedInExam) {
    throw new ApiError(409, 'This subject is used by a class or an exam. Mark it inactive instead of deleting it.');
  }

  await Teacher.updateMany({ subjects: subject._id }, { $pull: { subjects: subject._id } });
  await subject.deleteOne();
  res.json({ success: true, message: 'Subject deleted' });
});
