import mongoose from 'mongoose';
import { FEE_FREQUENCIES } from '../utils/constants.js';

const { Schema } = mongoose;

const feeItemSchema = new Schema(
  {
    title: { type: String, required: [true, 'Fee item title is required'], trim: true, maxlength: 100 },
    amount: { type: Number, required: [true, 'Amount is required'], min: [0, 'Amount cannot be negative'] },
    frequency: { type: String, enum: FEE_FREQUENCIES, default: 'monthly' },
  },
  { _id: false }
);

// Template used by the admin to generate invoices for every student of a class
const feeStructureSchema = new Schema(
  {
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] },
    academicYear: { type: String, required: [true, 'Academic year is required'], trim: true },
    items: {
      type: [feeItemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Add at least one fee item',
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

feeStructureSchema.index({ class: 1, academicYear: 1 }, { unique: true });

export default mongoose.models.FeeStructure || mongoose.model('FeeStructure', feeStructureSchema);
