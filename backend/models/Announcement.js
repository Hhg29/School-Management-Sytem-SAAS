import mongoose from 'mongoose';
import { ANNOUNCEMENT_AUDIENCES, ANNOUNCEMENT_PRIORITIES } from '../utils/constants.js';

const { Schema } = mongoose;

const announcementSchema = new Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    content: { type: String, required: [true, 'Content is required'], trim: true, maxlength: 3000 },
    audience: {
      type: [{ type: String, enum: ANNOUNCEMENT_AUDIENCES }],
      default: ['all'],
    },
    class: { type: Schema.Types.ObjectId, ref: 'Class' }, // optional: target a single class
    priority: { type: String, enum: ANNOUNCEMENT_PRIORITIES, default: 'normal' },
    isPinned: { type: Boolean, default: false },
    expiresAt: { type: Date },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

announcementSchema.index({ isPinned: -1, createdAt: -1 });
announcementSchema.index({ audience: 1 });

export default mongoose.models.Announcement || mongoose.model('Announcement', announcementSchema);
