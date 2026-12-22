import mongoose from 'mongoose';
import addressSchema from './shared/addressSchema.js';
import {
  GENDERS,
  BLOOD_GROUPS,
  GUARDIAN_RELATIONS,
  STUDENT_STATUS,
  EMAIL_REGEX,
} from '../utils/constants.js';

const { Schema } = mongoose;

const guardianSchema = new Schema(
  {
    name: { type: String, required: [true, 'Guardian name is required'], trim: true, maxlength: 100 },
    relation: { type: String, enum: GUARDIAN_RELATIONS, default: 'father' },
    phone: { type: String, required: [true, 'Guardian phone is required'], trim: true },
    alternatePhone: { type: String, trim: true },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid guardian email address'],
    },
    occupation: { type: String, trim: true, maxlength: 100 },
  },
  { _id: false }
);

const studentSchema = new Schema(
  {
    // Login account used for the Student / Parent portal (optional)
    user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    admissionNumber: {
      type: String,
      required: [true, 'Admission number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    rollNumber: { type: String, trim: true },
    firstName: { type: String, required: [true, 'First name is required'], trim: true, maxlength: 50 },
    lastName: { type: String, required: [true, 'Last name is required'], trim: true, maxlength: 50 },
    gender: { type: String, enum: GENDERS, required: [true, 'Gender is required'] },
    dateOfBirth: { type: Date, required: [true, 'Date of birth is required'] },
    bloodGroup: { type: String, enum: BLOOD_GROUPS },
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] },
    admissionDate: { type: Date, default: Date.now },
    address: addressSchema,
    guardian: { type: guardianSchema, required: [true, 'Guardian information is required'] },
    status: { type: String, enum: STUDENT_STATUS, default: 'active' },
    photo: { type: String, trim: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

studentSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});

studentSchema.index({ class: 1, status: 1 });
studentSchema.index({ firstName: 1, lastName: 1 });
// Roll numbers must be unique inside a class (only enforced when a roll number is set)
studentSchema.index(
  { class: 1, rollNumber: 1 },
  { unique: true, partialFilterExpression: { rollNumber: { $type: 'string' } } }
);

export default mongoose.models.Student || mongoose.model('Student', studentSchema);
