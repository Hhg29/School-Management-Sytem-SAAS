import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { calculateGrade, calculatePercentage, round2 } from '../utils/grade.js';

const { Schema } = mongoose;

const markSchema = new Schema(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    totalMarks: { type: Number, required: true, min: 1 },
    passingMarks: { type: Number, default: 0, min: 0 },
    obtainedMarks: { type: Number, required: [true, 'Obtained marks are required'], min: 0 },
    grade: { type: String }, // auto-calculated
  },
  { _id: false }
);

// One document per student per exam. Totals, percentage, grade and result are auto-calculated.
const examResultSchema = new Schema(
  {
    exam: { type: Schema.Types.ObjectId, ref: 'Exam', required: [true, 'Exam is required'] },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: [true, 'Student is required'] },
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] },
    marks: {
      type: [markSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Enter marks for at least one subject',
      },
    },
    totalObtained: { type: Number, default: 0 },
    totalMax: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    grade: { type: String },
    result: { type: String, enum: ['pass', 'fail'], default: 'fail' },
    remarks: { type: String, trim: true, maxlength: 300 },
    enteredBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

examResultSchema.index({ exam: 1, student: 1 }, { unique: true });
examResultSchema.index({ student: 1 });
examResultSchema.index({ class: 1, exam: 1 });

examResultSchema.pre('validate', function (next) {
  const ids = this.marks.map((m) => String(m.subject));
  if (new Set(ids).size !== ids.length) {
    return next(new ApiError(400, 'A subject can only appear once in a result'));
  }

  let obtained = 0;
  let max = 0;
  let failedAnySubject = false;

  for (const m of this.marks) {
    if (m.obtainedMarks > m.totalMarks) {
      return next(new ApiError(400, 'Obtained marks cannot exceed total marks'));
    }
    obtained += m.obtainedMarks;
    max += m.totalMarks;
    m.grade = calculateGrade(calculatePercentage(m.obtainedMarks, m.totalMarks));
    if (m.obtainedMarks < m.passingMarks) failedAnySubject = true;
  }

  this.totalObtained = round2(obtained);
  this.totalMax = round2(max);
  this.percentage = calculatePercentage(obtained, max);
  this.result = failedAnySubject ? 'fail' : 'pass';
  // Failing any subject means an overall "F" regardless of the aggregate percentage
  this.grade = failedAnySubject ? 'F' : calculateGrade(this.percentage);
  next();
});

export default mongoose.models.ExamResult || mongoose.model('ExamResult', examResultSchema);
