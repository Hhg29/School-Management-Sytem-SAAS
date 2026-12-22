import mongoose from 'mongoose';
import addressSchema from './shared/addressSchema.js';
import { GENDERS, TEACHER_STATUS, EMAIL_REGEX } from '../utils/constants.js';

const { Schema } = mongoose;

const teacherSchema = new Schema(
  {
    // Login account (optional until the admin creates credentials)
    user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    firstName: { type: String, required: [true, 'First name is required'], trim: true, maxlength: 50 },
    lastName: { type: String, required: [true, 'Last name is required'], trim: true, maxlength: 50 },
    gender: { type: String, enum: GENDERS, required: [true, 'Gender is required'] },
    dateOfBirth: { type: Date },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    address: addressSchema,
    qualification: { type: String, trim: true, maxlength: 200 },
    specialization: { type: String, trim: true, maxlength: 200 },
    experienceYears: { type: Number, min: 0, default: 0 },
    joiningDate: { type: Date, default: Date.now },
    salary: { type: Number, min: 0 },
    subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }], // subjects the teacher can teach
    classes: [{ type: Schema.Types.ObjectId, ref: 'Class' }], // classes the teacher is assigned to
    status: { type: String, enum: TEACHER_STATUS, default: 'active' },
    photo: { type: String, trim: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

teacherSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

teacherSchema.index({ firstName: 1, lastName: 1 });
teacherSchema.index({ status: 1 });

export default mongoose.models.Teacher || mongoose.model('Teacher', teacherSchema);
