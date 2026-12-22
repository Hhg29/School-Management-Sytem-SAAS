import mongoose from 'mongoose';
import { Attendance, Student, Class } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertClassAccess, assertStudentAccess } from '../utils/access.js';
import { toUTCDate, todayUTC, monthRange, currentYearMonth } from '../utils/dates.js';

const tally = (records) => {
  const counts = { present: 0, absent: 0, late: 0, total: records.length };
  records.forEach((r) => {
    counts[r.status] += 1;
  });
  const percentage = counts.total
    ? Number((((counts.present + counts.late) / counts.total) * 100).toFixed(2))
    : 0;
  return { ...counts, percentage };
};

const resolveYearMonth = (query) => {
  const current = currentYearMonth();
  return {
    year: Number(query.year) || current.year,
    month: Number(query.month) || current.month,
  };
};

// @route POST /api/attendance   (admin, teacher of the class)
// Creates or overwrites the attendance sheet of one class for one day.
export const markAttendance = asyncHandler(async (req, res) => {
  const { classId, records } = req.body;
  const date = toUTCDate(req.body.date);

  if (date > todayUTC()) throw new ApiError(400, 'Attendance cannot be marked for a future date');

  const cls = await Class.findById(classId).select('name section');
  if (!cls) throw new ApiError(404, 'Class not found');
  await assertClassAccess(req.user, classId);

  const activeStudents = await Student.find({ class: classId, status: 'active' }).select('_id');
  const validIds = new Set(activeStudents.map((s) => String(s._id)));
  if (records.some((r) => !validIds.has(String(r.student)))) {
    throw new ApiError(400, 'One or more students are not active members of this class');
  }

  const mapped = records.map((r) => ({ student: r.student, status: r.status, remark: r.remark }));

  let sheet = await Attendance.findOne({ class: classId, date });
  const created = !sheet;
  if (sheet) {
    sheet.records = mapped;
    sheet.markedBy = req.user._id;
  } else {
    sheet = new Attendance({ class: classId, date, records: mapped, markedBy: req.user._id });
  }
  await sheet.save();

  res.status(created ? 201 : 200).json({
    success: true,
    message: created ? 'Attendance marked' : 'Attendance updated',
    data: { _id: sheet._id, class: cls, date: sheet.date, summary: tally(sheet.records) },
  });
});

// @route GET /api/attendance/sheet?classId=&date=   (admin, teacher of the class)
// All active students of the class with their saved status for that day (null = not marked yet).
export const getAttendanceSheet = asyncHandler(async (req, res) => {
  const { classId } = req.query;
  const date = req.query.date ? toUTCDate(req.query.date) : todayUTC();

  const cls = await Class.findById(classId).select('name section academicYear');
  if (!cls) throw new ApiError(404, 'Class not found');
  await assertClassAccess(req.user, classId);

  const [students, sheet] = await Promise.all([
    Student.find({ class: classId, status: 'active' })
      .select('firstName lastName rollNumber admissionNumber photo')
      .sort({ rollNumber: 1, firstName: 1 }),
    Attendance.findOne({ class: classId, date }).populate('markedBy', 'name'),
  ]);

  const saved = new Map((sheet ? sheet.records : []).map((r) => [String(r.student), r]));
  const rows = students.map((student) => {
    const record = saved.get(String(student._id));
    return { student, status: record ? record.status : null, remark: record ? record.remark : undefined };
  });

  res.json({
    success: true,
    data: {
      class: cls,
      date,
      marked: Boolean(sheet),
      markedBy: sheet ? sheet.markedBy : null,
      summary: sheet ? tally(sheet.records) : null,
      students: rows,
    },
  });
});

// @route GET /api/attendance/class-summary?classId=&year=&month=   (admin, teacher of the class)
export const getClassSummary = asyncHandler(async (req, res) => {
  const { classId } = req.query;
  const { year, month } = resolveYearMonth(req.query);

  const cls = await Class.findById(classId).select('name section academicYear');
  if (!cls) throw new ApiError(404, 'Class not found');
  await assertClassAccess(req.user, classId);

  const { start, end } = monthRange(year, month);
  const [students, summaries, daysMarked] = await Promise.all([
    Student.find({ class: classId, status: 'active' })
      .select('firstName lastName rollNumber admissionNumber')
      .sort({ rollNumber: 1, firstName: 1 }),
    Attendance.getClassMonthlySummary(classId, year, month),
    Attendance.countDocuments({ class: classId, date: { $gte: start, $lt: end } }),
  ]);

  const byStudent = new Map(summaries.map((s) => [String(s.student), s]));
  const rows = students.map((student) => {
    const s = byStudent.get(String(student._id)) || { present: 0, absent: 0, late: 0, total: 0, percentage: 0 };
    return { student, present: s.present, absent: s.absent, late: s.late, total: s.total, percentage: s.percentage };
  });

  const withData = rows.filter((r) => r.total > 0);
  const classAverage = withData.length
    ? Number((withData.reduce((sum, r) => sum + r.percentage, 0) / withData.length).toFixed(2))
    : 0;

  res.json({ success: true, data: { class: cls, year, month, daysMarked, classAverage, students: rows } });
});

// @route GET /api/attendance/student/:studentId?year=&month=   (admin, teacher of the class, the student themself)
export const getStudentAttendance = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { year, month } = resolveYearMonth(req.query);

  const student = await Student.findById(studentId).select('firstName lastName admissionNumber class user');
  if (!student) throw new ApiError(404, 'Student not found');
  await assertStudentAccess(req.user, student);

  const { start, end } = monthRange(year, month);
  const sid = new mongoose.Types.ObjectId(studentId);

  const [summary, days] = await Promise.all([
    Attendance.getMonthlySummary(studentId, year, month),
    Attendance.aggregate([
      { $match: { date: { $gte: start, $lt: end }, 'records.student': sid } },
      { $unwind: '$records' },
      { $match: { 'records.student': sid } },
      { $project: { _id: 0, date: 1, status: '$records.status', remark: '$records.remark' } },
      { $sort: { date: 1 } },
    ]),
  ]);

  res.json({
    success: true,
    data: {
      student: { _id: student._id, fullName: student.fullName, admissionNumber: student.admissionNumber },
      year,
      month,
      summary,
      days,
    },
  });
});
