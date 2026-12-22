import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { WEEK_DAYS, TIME_REGEX } from '../utils/constants.js';

const { Schema } = mongoose;

// One teacher per subject for this class
const classSubjectSchema = new Schema(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'Teacher' },
  },
  { _id: false }
);

const periodSchema = new Schema(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'Teacher' },
    startTime: { type: String, required: true, match: [TIME_REGEX, 'Start time must be HH:mm'] },
    endTime: { type: String, required: true, match: [TIME_REGEX, 'End time must be HH:mm'] },
    room: { type: String, trim: true, maxlength: 30 },
  },
  { _id: false }
);

const timetableDaySchema = new Schema(
  {
    day: { type: String, enum: WEEK_DAYS, required: true },
    periods: [periodSchema],
  },
  { _id: false }
);

const classSchema = new Schema(
  {
    name: { type: String, required: [true, 'Class name is required'], trim: true, maxlength: 50 }, // e.g. "Grade 5"
    section: {
      type: String,
      required: [true, 'Section is required'],
      uppercase: true,
      trim: true,
      default: 'A',
      maxlength: 10,
    },
    academicYear: {
      type: String,
      required: [true, 'Academic year is required'], // e.g. "2026-2027"
      trim: true,
    },
    classTeacher: { type: Schema.Types.ObjectId, ref: 'Teacher' },
    capacity: { type: Number, min: 1, default: 40 },
    subjects: [classSubjectSchema],
    timetable: [timetableDaySchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

classSchema.index({ name: 1, section: 1, academicYear: 1 }, { unique: true });
classSchema.index({ classTeacher: 1 });

classSchema.virtual('displayName').get(function () {
  return `${this.name} - ${this.section}`;
});

// Use with .populate('studentCount') to get the number of students enrolled
classSchema.virtual('studentCount', {
  ref: 'Student',
  localField: '_id',
  foreignField: 'class',
  count: true,
});

classSchema.pre('validate', function (next) {
  const subjectIds = this.subjects.map((s) => String(s.subject));
  if (new Set(subjectIds).size !== subjectIds.length) {
    return next(new ApiError(400, 'A subject can only be added once per class'));
  }

  const days = this.timetable.map((d) => d.day);
  if (new Set(days).size !== days.length) {
    return next(new ApiError(400, 'Timetable contains the same day more than once'));
  }

  for (const day of this.timetable) {
    for (const period of day.periods) {
      if (period.startTime >= period.endTime) {
        return next(
          new ApiError(400, `Invalid period on ${day.day}: end time must be after start time`)
        );
      }
    }
  }
  next();
});

export default mongoose.models.Class || mongoose.model('Class', classSchema);
