import mongoose from 'mongoose';
import { Student, Teacher, Class, Attendance, Fee, Exam, ExamResult, Announcement } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getTeacherClassIds, getOwnStudent } from '../utils/access.js';
import { buildAnnouncementFilter } from '../utils/announcementFilter.js';
import { todayUTC, monthRange, currentYearMonth, MONTH_NAMES, DAY_NAMES } from '../utils/dates.js';
import { round2 } from '../utils/grade.js';
import { FEE_STATUS } from '../utils/constants.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const OPEN_STATUSES = [FEE_STATUS.UNPAID, FEE_STATUS.PARTIAL];

const percentOf = (counts) => {
  const total = (counts.present || 0) + (counts.absent || 0) + (counts.late || 0);
  return total ? round2((((counts.present || 0) + (counts.late || 0)) / total) * 100) : null;
};

// Overall attendance counts for any date condition
const attendanceCounts = async (dateCondition, extraMatch = {}) => {
  const rows = await Attendance.aggregate([
    { $match: { date: dateCondition, ...extraMatch } },
    { $unwind: '$records' },
    { $group: { _id: '$records.status', count: { $sum: 1 } } },
  ]);
  const counts = { present: 0, absent: 0, late: 0 };
  rows.forEach((r) => { counts[r._id] = r.count; });
  return counts;
};

const recentAnnouncements = async (user) =>
  Announcement.find(await buildAnnouncementFilter(user))
    .populate('class', 'name section')
    .sort({ isPinned: -1, createdAt: -1 })
    .limit(5);

// @route GET /api/dashboard/admin   (admin)
export const getAdminDashboard = asyncHandler(async (req, res) => {
  const today = todayUTC();
  const { year, month } = currentYearMonth();
  const { start: monthStart, end: monthEnd } = monthRange(year, month);
  const trendStart = new Date(Date.UTC(year, month - 1 - 5, 1));
  const weekStart = new Date(today.getTime() - 6 * DAY_MS);

  const [
    totalStudents, totalTeachers, totalClasses, classesMarkedToday,
    feeTotals, overdue, collectedThisMonth, collectionAgg, feeStatusAgg,
    todayCounts, monthCounts, weekAgg, perClassAgg, announcements,
  ] = await Promise.all([
    Student.countDocuments({ status: 'active' }),
    Teacher.countDocuments({ status: 'active' }),
    Class.countDocuments({ isActive: true }),
    Attendance.countDocuments({ date: today }),
    Fee.aggregate([{ $group: { _id: null, billed: { $sum: '$netAmount' }, collected: { $sum: '$amountPaid' }, outstanding: { $sum: '$balance' } } }]),
    Fee.aggregate([
      { $match: { status: { $in: OPEN_STATUSES }, dueDate: { $lt: new Date() } } },
      { $group: { _id: null, invoices: { $sum: 1 }, amount: { $sum: '$balance' } } },
    ]),
    Fee.aggregate([
      { $unwind: '$payments' },
      { $match: { 'payments.paidOn': { $gte: monthStart, $lt: monthEnd } } },
      { $group: { _id: null, total: { $sum: '$payments.amount' } } },
    ]),
    Fee.aggregate([
      { $unwind: '$payments' },
      { $match: { 'payments.paidOn': { $gte: trendStart, $lt: monthEnd } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$payments.paidOn' } }, total: { $sum: '$payments.amount' } } },
    ]),
    Fee.aggregate([{ $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$netAmount' } } }]),
    attendanceCounts(today),
    attendanceCounts({ $gte: monthStart, $lt: monthEnd }),
    Attendance.aggregate([
      { $match: { date: { $gte: weekStart, $lte: today } } },
      { $unwind: '$records' },
      { $group: { _id: { date: '$date', status: '$records.status' }, count: { $sum: 1 } } },
    ]),
    Student.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$class', students: { $sum: 1 } } },
      { $lookup: { from: Class.collection.name, localField: '_id', foreignField: '_id', as: 'cls' } },
      { $unwind: '$cls' },
      { $project: { _id: 0, classId: '$_id', name: { $concat: ['$cls.name', ' - ', '$cls.section'] }, students: 1 } },
      { $sort: { name: 1 } },
    ]),
    recentAnnouncements(req.user),
  ]);

  // Fee collection: last 6 months, empty months filled with 0
  const collectionByMonth = new Map(collectionAgg.map((r) => [r._id, r.total]));
  const feeCollectionTrend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 1 - (5 - i), 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    return { month: key, label: `${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`, collected: round2(collectionByMonth.get(key) || 0) };
  });

  // Attendance: last 7 days, days with no data -> percentage null
  const weekByDate = new Map();
  weekAgg.forEach((r) => {
    const key = r._id.date.toISOString().slice(0, 10);
    if (!weekByDate.has(key)) weekByDate.set(key, { present: 0, absent: 0, late: 0 });
    weekByDate.get(key)[r._id.status] = r.count;
  });
  const attendanceTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart.getTime() + i * DAY_MS);
    const key = d.toISOString().slice(0, 10);
    const counts = weekByDate.get(key);
    return { date: key, label: `${DAY_NAMES[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()}`, percentage: counts ? percentOf(counts) : null };
  });

  const totals = feeTotals[0] || { billed: 0, collected: 0, outstanding: 0 };
  res.json({
    success: true,
    data: {
      kpis: {
        totalStudents,
        totalTeachers,
        totalClasses,
        feesCollected: round2(totals.collected),
        feesCollectedThisMonth: round2(collectedThisMonth[0] ? collectedThisMonth[0].total : 0),
        feesOutstanding: round2(totals.outstanding),
        feesOverdue: { invoices: overdue[0] ? overdue[0].invoices : 0, amount: round2(overdue[0] ? overdue[0].amount : 0) },
        attendanceToday: percentOf(todayCounts),
        attendanceThisMonth: percentOf(monthCounts),
        classesMarkedToday,
      },
      charts: {
        feeCollectionTrend,
        attendanceTrend,
        studentsPerClass: perClassAgg,
        feeStatus: feeStatusAgg.map((s) => ({ status: s._id, count: s.count, amount: round2(s.amount) })),
        attendanceToday: [
          { status: 'present', count: todayCounts.present },
          { status: 'late', count: todayCounts.late },
          { status: 'absent', count: todayCounts.absent },
        ],
      },
      announcements,
    },
  });
});

// @route GET /api/dashboard/teacher   (teacher)
export const getTeacherDashboard = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findOne({ user: req.user._id }).populate('subjects', 'name code');
  if (!teacher) throw new ApiError(404, 'No teacher record is linked to this account');

  const today = todayUTC();
  const dayName = DAY_NAMES[today.getUTCDay()];
  const classIds = await getTeacherClassIds(req.user._id);

  const [classes, sheetsToday, upcomingExams, announcements] = await Promise.all([
    Class.find({ _id: { $in: classIds }, isActive: true })
      .populate('studentCount')
      .populate('timetable.periods.subject', 'name code')
      .sort({ name: 1, section: 1 }),
    Attendance.find({ class: { $in: classIds }, date: today }).select('class records'),
    Exam.find({ class: { $in: classIds }, $or: [{ startDate: { $gte: today } }, { endDate: { $gte: today } }] })
      .populate('class', 'name section')
      .sort({ startDate: 1 })
      .limit(5),
    recentAnnouncements(req.user),
  ]);

  const sheetByClass = new Map(sheetsToday.map((s) => [String(s.class), s]));
  const classCards = classes.map((cls) => {
    const sheet = sheetByClass.get(String(cls._id));
    const counts = { present: 0, absent: 0, late: 0 };
    if (sheet) sheet.records.forEach((r) => { counts[r.status] += 1; });
    return {
      _id: cls._id,
      displayName: cls.displayName,
      academicYear: cls.academicYear,
      isClassTeacher: String(cls.classTeacher) === String(teacher._id),
      studentCount: cls.studentCount,
      attendanceMarkedToday: Boolean(sheet),
      attendanceToday: sheet ? percentOf(counts) : null,
    };
  });

  const todaySchedule = [];
  classes.forEach((cls) => {
    const day = cls.timetable.find((d) => d.day === dayName);
    if (!day) return;
    day.periods
      .filter((p) => p.teacher && String(p.teacher) === String(teacher._id))
      .forEach((p) => todaySchedule.push({
        class: { _id: cls._id, displayName: cls.displayName },
        subject: p.subject, startTime: p.startTime, endTime: p.endTime, room: p.room,
      }));
  });
  todaySchedule.sort((a, b) => a.startTime.localeCompare(b.startTime));

  res.json({
    success: true,
    data: {
      teacher: { _id: teacher._id, fullName: teacher.fullName, employeeId: teacher.employeeId, subjects: teacher.subjects },
      stats: {
        classes: classCards.length,
        students: classCards.reduce((sum, c) => sum + c.studentCount, 0),
        attendanceMarkedToday: classCards.filter((c) => c.attendanceMarkedToday).length,
        attendancePendingToday: classCards.filter((c) => !c.attendanceMarkedToday).length,
      },
      classes: classCards,
      todaySchedule,
      upcomingExams,
      announcements,
    },
  });
});

// @route GET /api/dashboard/student   (student / parent)
export const getStudentDashboard = asyncHandler(async (req, res) => {
  const student = await getOwnStudent(req.user);
  await student.populate('class', 'name section academicYear');
  const { year, month } = currentYearMonth();

  const publishedExams = await Exam.find({ class: student.class._id, isPublished: true }).select('_id');

  const [attendance, latestResult, feeAgg, nextDue, announcements] = await Promise.all([
    Attendance.getMonthlySummary(student._id, year, month),
    ExamResult.findOne({ student: student._id, exam: { $in: publishedExams.map((e) => e._id) } })
      .sort({ createdAt: -1 })
      .populate('exam', 'name academicYear'),
    Fee.aggregate([
      { $match: { student: new mongoose.Types.ObjectId(student._id), status: { $in: OPEN_STATUSES } } },
      { $group: { _id: null, invoices: { $sum: 1 }, outstanding: { $sum: '$balance' }, overdue: { $sum: { $cond: [{ $lt: ['$dueDate', new Date()] }, 1, 0] } } } },
    ]),
    Fee.findOne({ student: student._id, status: { $in: OPEN_STATUSES } }).sort({ dueDate: 1 }).select('title dueDate balance status invoiceNumber'),
    recentAnnouncements(req.user),
  ]);

  const fees = feeAgg[0] || { invoices: 0, outstanding: 0, overdue: 0 };
  res.json({
    success: true,
    data: {
      student: {
        _id: student._id, fullName: student.fullName, admissionNumber: student.admissionNumber,
        rollNumber: student.rollNumber, class: student.class,
      },
      attendance: { year, month, ...attendance },
      latestResult: latestResult && {
        resultId: latestResult._id,
        examId: latestResult.exam._id,
        exam: latestResult.exam.name,
        percentage: latestResult.percentage,
        grade: latestResult.grade,
        result: latestResult.result,
      },
      fees: { openInvoices: fees.invoices, overdueInvoices: fees.overdue, outstanding: round2(fees.outstanding), nextDue },
      announcements,
    },
  });
});
