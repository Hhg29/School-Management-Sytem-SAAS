import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { ATTENDANCE_STATUS, ATTENDANCE_VALUES } from '../utils/constants.js';

const { Schema } = mongoose;

const recordSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    status: { type: String, enum: ATTENDANCE_VALUES, default: ATTENDANCE_STATUS.PRESENT, required: true },
    remark: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false }
);

// One document per class per day; `records` holds every student's status for that day.
const attendanceSchema = new Schema(
  {
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] },
    date: { type: Date, required: [true, 'Date is required'] },
    records: {
      type: [recordSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one attendance record is required',
      },
    },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

attendanceSchema.index({ class: 1, date: 1 }, { unique: true });
attendanceSchema.index({ 'records.student': 1, date: 1 });

// Normalise to 00:00 UTC so "one record per class per day" works regardless of time sent
attendanceSchema.pre('validate', function (next) {
  if (this.date) {
    const d = new Date(this.date);
    this.date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  const ids = this.records.map((r) => String(r.student));
  if (new Set(ids).size !== ids.length) {
    return next(new ApiError(400, 'A student appears more than once in the attendance sheet'));
  }
  next();
});

// "Late" still counts as attended: percentage = (present + late) / total school days marked
const toSummary = (counts) => ({
  ...counts,
  percentage: counts.total
    ? Number((((counts.present + counts.late) / counts.total) * 100).toFixed(2))
    : 0,
});

const monthRange = (year, month) => ({
  start: new Date(Date.UTC(year, month - 1, 1)),
  end: new Date(Date.UTC(year, month, 1)),
});

/**
 * Monthly attendance summary for a single student.
 * @returns {{present:number, absent:number, late:number, total:number, percentage:number}}
 */
attendanceSchema.statics.getMonthlySummary = async function (studentId, year, month) {
  const { start, end } = monthRange(Number(year), Number(month));
  const sid = new mongoose.Types.ObjectId(studentId);

  const rows = await this.aggregate([
    { $match: { date: { $gte: start, $lt: end }, 'records.student': sid } },
    { $unwind: '$records' },
    { $match: { 'records.student': sid } },
    { $group: { _id: '$records.status', count: { $sum: 1 } } },
  ]);

  const counts = { present: 0, absent: 0, late: 0, total: 0 };
  rows.forEach((row) => {
    counts[row._id] = row.count;
    counts.total += row.count;
  });
  return toSummary(counts);
};

/**
 * Monthly attendance summary for every student in a class.
 * @returns {Array<{student: ObjectId, present:number, absent:number, late:number, total:number, percentage:number}>}
 */
attendanceSchema.statics.getClassMonthlySummary = async function (classId, year, month) {
  const { start, end } = monthRange(Number(year), Number(month));

  const rows = await this.aggregate([
    {
      $match: {
        class: new mongoose.Types.ObjectId(classId),
        date: { $gte: start, $lt: end },
      },
    },
    { $unwind: '$records' },
    {
      $group: {
        _id: { student: '$records.student', status: '$records.status' },
        count: { $sum: 1 },
      },
    },
  ]);

  const byStudent = new Map();
  rows.forEach((row) => {
    const key = String(row._id.student);
    if (!byStudent.has(key)) {
      byStudent.set(key, { student: row._id.student, present: 0, absent: 0, late: 0, total: 0 });
    }
    const entry = byStudent.get(key);
    entry[row._id.status] += row.count;
    entry.total += row.count;
  });

  return [...byStudent.values()].map(toSummary);
};

export default mongoose.models.Attendance || mongoose.model('Attendance', attendanceSchema);
