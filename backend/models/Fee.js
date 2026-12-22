import crypto from 'crypto';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import { FEE_STATUS, FEE_STATUS_VALUES, PAYMENT_METHODS } from '../utils/constants.js';
import { round2 } from '../utils/grade.js';

const { Schema } = mongoose;

const itemSchema = new Schema(
  {
    title: { type: String, required: [true, 'Item title is required'], trim: true, maxlength: 100 },
    amount: { type: Number, required: [true, 'Item amount is required'], min: [0, 'Amount cannot be negative'] },
  },
  { _id: false }
);

// Each payment keeps its own _id so it can be used as a receipt number
const paymentSchema = new Schema({
  amount: { type: Number, required: [true, 'Payment amount is required'], min: [0.01, 'Payment must be greater than 0'] },
  method: { type: String, enum: PAYMENT_METHODS, default: 'cash' },
  paidOn: { type: Date, default: Date.now },
  reference: { type: String, trim: true, maxlength: 100 },
  note: { type: String, trim: true, maxlength: 200 },
  receivedBy: { type: Schema.Types.ObjectId, ref: 'User' },
});

// A fee challan / invoice for one student
const feeSchema = new Schema(
  {
    invoiceNumber: { type: String, unique: true, uppercase: true, trim: true },
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: [true, 'Student is required'] },
    class: { type: Schema.Types.ObjectId, ref: 'Class', required: [true, 'Class is required'] }, // snapshot at billing time
    title: { type: String, required: [true, 'Invoice title is required'], trim: true, maxlength: 150 }, // "Monthly Fee - December 2026"
    feeMonth: { type: Number, min: 1, max: 12 },
    feeYear: { type: Number, min: 2000, max: 2100 },
    items: {
      type: [itemSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Add at least one fee item',
      },
    },
    discount: { type: Number, default: 0, min: 0 },
    fine: { type: Number, default: 0, min: 0 },

    // Calculated automatically - never trust values sent by the client
    totalAmount: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    status: { type: String, enum: FEE_STATUS_VALUES, default: FEE_STATUS.UNPAID },

    dueDate: { type: Date, required: [true, 'Due date is required'] },
    payments: [paymentSchema],
    remarks: { type: String, trim: true, maxlength: 300 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

feeSchema.index({ student: 1, createdAt: -1 });
feeSchema.index({ class: 1, status: 1 });
feeSchema.index({ status: 1, dueDate: 1 });
feeSchema.index({ feeYear: 1, feeMonth: 1 });

// Unpaid/partial and past the due date => defaulter
feeSchema.virtual('isOverdue').get(function () {
  return this.status !== FEE_STATUS.PAID && !!this.dueDate && this.dueDate < new Date();
});

feeSchema.pre('validate', function (next) {
  if (this.isNew && !this.invoiceNumber) {
    const now = new Date();
    const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    this.invoiceNumber = `INV-${stamp}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  const total = this.items.reduce((sum, item) => sum + item.amount, 0);
  this.totalAmount = round2(total);
  this.netAmount = round2(Math.max(total - this.discount + this.fine, 0));
  this.amountPaid = round2(this.payments.reduce((sum, p) => sum + p.amount, 0));

  if (this.amountPaid > this.netAmount) {
    return next(new ApiError(400, 'Total payments cannot exceed the net payable amount'));
  }

  this.balance = round2(this.netAmount - this.amountPaid);

  if (this.balance === 0) this.status = FEE_STATUS.PAID;
  else if (this.amountPaid > 0) this.status = FEE_STATUS.PARTIAL;
  else this.status = FEE_STATUS.UNPAID;

  next();
});

export default mongoose.models.Fee || mongoose.model('Fee', feeSchema);
