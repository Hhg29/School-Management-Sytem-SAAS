import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { EXAM_TYPES } from '../utils/constants.js';

const { Schema } = mongoose;

const examSubjectSchema = new Schema(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    totalMarks: { type: Number, required: true, min: [1, 'Total marks must be at least 1'], default: 100 },
    passingMarks: { type: Number, required: true, min: 0, default: 33 },
    examDate: { type: Date },
  },
  { _id: false }
);

// An exam is created per class (e.g. "Mid-Term 2026" for Grade 5 - A)
const examSchema = new Schema(
  {
    name: { type: String, required: [true, 'Exam name is required'], trim: true, maxlength: 100 },
    examType: { type: String, enum: EXAM_TYPES, default: 'mid_term' },
    academicYear: { type: String, required: [true, 'Academic year is required'], trim: true },
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] },
    subjects: {
      type: [examSubjectSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Add at least one subject to the exam',
      },
    },
    startDate: { type: Date },
    endDate: { type: Date },
    // Students/parents can only see results of published exams
    isPublished: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

examSchema.index({ name: 1, class: 1, academicYear: 1 }, { unique: true });
examSchema.index({ class: 1, isPublished: 1 });

examSchema.pre('validate', function (next) {
  const ids = this.subjects.map((s) => String(s.subject));
  if (new Set(ids).size !== ids.length) {
    return next(new ApiError(400, 'A subject can only be added once per exam'));
  }
  for (const s of this.subjects) {
    if (s.passingMarks > s.totalMarks) {
      return next(new ApiError(400, 'Passing marks cannot be greater than total marks'));
    }
  }
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    return next(new ApiError(400, 'End date cannot be before start date'));
  }
  next();
});

export default mongoose.models.Exam || mongoose.model('Exam', examSchema);
