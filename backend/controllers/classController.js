import { Class, Teacher, Subject, Student, Exam, Fee, Attendance, FeeStructure, Announcement } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { assertIdsExist } from '../utils/exists.js';
import { assertClassAccess, resolveClassScope } from '../utils/access.js';
import { escapeRegex } from '../utils/pagination.js';
import { ROLES } from '../utils/constants.js';

const FIELDS = ['name', 'section', 'academicYear', 'capacity', 'isActive'];

const detailPopulate = [
  { path: 'classTeacher', select: 'firstName lastName employeeId' },
  { path: 'subjects.subject', select: 'name code' },
  { path: 'subjects.teacher', select: 'firstName lastName employeeId' },
  { path: 'timetable.periods.subject', select: 'name code' },
  { path: 'timetable.periods.teacher', select: 'firstName lastName' },
];

const normaliseSubjects = (subjects = []) =>
  subjects.map((s) => ({ subject: s.subject, teacher: s.teacher || undefined }));

// Teacher.classes mirrors Class.classTeacher + Class.subjects[].teacher (Class is the source of truth)
const syncTeachers = async (cls) => {
  const teacherIds = [
    ...new Set(
      [cls.classTeacher, ...cls.subjects.map((s) => s.teacher)].filter(Boolean).map(String)
    ),
  ];

  await Teacher.updateMany({ _id: { $in: teacherIds } }, { $addToSet: { classes: cls._id } });
  await Teacher.updateMany({ _id: { $nin: teacherIds }, classes: cls._id }, { $pull: { classes: cls._id } });

  await Promise.all(
    cls.subjects
      .filter((s) => s.teacher)
      .map((s) => Teacher.updateOne({ _id: s.teacher }, { $addToSet: { subjects: s.subject } }))
  );
};

const validateReferences = async (cls) => {
  await assertIdsExist(Subject, cls.subjects.map((s) => s.subject), 'subjects');
  await assertIdsExist(
    Teacher,
    [cls.classTeacher, ...cls.subjects.map((s) => s.teacher)],
    'teachers'
  );
};

// @route GET /api/classes   (admin: all, teacher: own classes, student: own class)
export const getClasses = asyncHandler(async (req, res) => {
  const { academicYear, isActive, search } = req.query;
  const filter = {};

  const scope = await resolveClassScope(req.user, undefined);
  if (scope) filter._id = scope;
  if (academicYear) filter.academicYear = academicYear;
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (search) filter.name = new RegExp(escapeRegex(search), 'i');

  const classes = await Class.find(filter)
    .populate('classTeacher', 'firstName lastName employeeId')
    .populate('subjects.subject', 'name code')
    .populate('subjects.teacher', 'firstName lastName')
    .populate('studentCount')
    .sort({ name: 1, section: 1 });

  res.json({ success: true, count: classes.length, data: classes });
});

// @route GET /api/classes/:id
export const getClass = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id).populate(detailPopulate).populate('studentCount');
  if (!cls) throw new ApiError(404, 'Class not found');

  if (req.user.role !== ROLES.ADMIN) await resolveClassScope(req.user, cls._id);
  res.json({ success: true, data: cls });
});

// @route GET /api/classes/:id/students   (admin, teacher of the class)
export const getClassStudents = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id).select('name section academicYear');
  if (!cls) throw new ApiError(404, 'Class not found');
  await assertClassAccess(req.user, cls._id);

  const students = await Student.find({ class: cls._id, status: 'active' })
    .select('firstName lastName admissionNumber rollNumber gender photo guardian.name guardian.phone')
    .sort({ rollNumber: 1, firstName: 1 });

  res.json({ success: true, count: students.length, class: cls, data: students });
});

// @route POST /api/classes   (admin)
export const createClass = asyncHandler(async (req, res) => {
  const cls = new Class({
    ...pick(req.body, FIELDS),
    classTeacher: req.body.classTeacher || undefined,
    subjects: normaliseSubjects(req.body.subjects),
  });
  await validateReferences(cls);
  await cls.save();
  await syncTeachers(cls);

  const populated = await Class.findById(cls._id).populate(detailPopulate);
  res.status(201).json({ success: true, data: populated });
});

// @route PUT /api/classes/:id   (admin)
export const updateClass = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found');

  cls.set(pick(req.body, FIELDS));
  if ('classTeacher' in req.body) cls.classTeacher = req.body.classTeacher || undefined;
  if (req.body.subjects) cls.subjects = normaliseSubjects(req.body.subjects);

  await validateReferences(cls);
  await cls.save();
  await syncTeachers(cls);

  const populated = await Class.findById(cls._id).populate(detailPopulate);
  res.json({ success: true, data: populated });
});

// @route PUT /api/classes/:id/subjects   (admin) - replace the subject -> teacher list
export const setClassSubjects = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found');

  cls.subjects = normaliseSubjects(req.body.subjects);
  await validateReferences(cls);
  await cls.save();
  await syncTeachers(cls);

  const populated = await Class.findById(cls._id).populate(detailPopulate);
  res.json({ success: true, data: populated });
});

// @route PUT /api/classes/:id/timetable   (admin) - replace the weekly timetable
export const setTimetable = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found');

  const classSubjects = new Set(cls.subjects.map((s) => String(s.subject)));
  const periods = req.body.timetable.flatMap((day) => day.periods);

  for (const period of periods) {
    if (!classSubjects.has(String(period.subject))) {
      throw new ApiError(400, 'Every timetable subject must first be added to the class subjects');
    }
  }
  await assertIdsExist(Teacher, periods.map((p) => p.teacher), 'teachers');

  cls.timetable = req.body.timetable.map((day) => ({
    day: day.day,
    periods: day.periods.map((p) => ({
      subject: p.subject,
      teacher: p.teacher || undefined,
      startTime: p.startTime,
      endTime: p.endTime,
      room: p.room,
    })),
  }));
  await cls.save();

  const populated = await Class.findById(cls._id).populate(detailPopulate);
  res.json({ success: true, data: populated });
});

// @route DELETE /api/classes/:id   (admin)
export const deleteClass = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id);
  if (!cls) throw new ApiError(404, 'Class not found');

  if (await Student.exists({ class: cls._id })) {
    throw new ApiError(409, 'This class still has students. Move or remove them first.');
  }
  const [hasExams, hasFees, hasAttendance] = await Promise.all([
    Exam.exists({ class: cls._id }),
    Fee.exists({ class: cls._id }),
    Attendance.exists({ class: cls._id }),
  ]);
  if (hasExams || hasFees || hasAttendance) {
    throw new ApiError(409, 'This class has exam, fee or attendance history. Mark it inactive instead of deleting it.');
  }

  await Promise.all([
    Teacher.updateMany({ classes: cls._id }, { $pull: { classes: cls._id } }),
    FeeStructure.deleteMany({ class: cls._id }),
    Announcement.updateMany({ class: cls._id }, { $unset: { class: 1 } }),
  ]);
  await cls.deleteOne();
  res.json({ success: true, message: 'Class deleted' });
});
