import { Announcement, Class } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { getPagination, paginationMeta } from '../utils/pagination.js';
import { buildAnnouncementFilter } from '../utils/announcementFilter.js';

const FIELDS = ['title', 'content', 'audience', 'class', 'priority', 'isPinned', 'expiresAt'];
const populateRefs = [
  { path: 'class', select: 'name section' },
  { path: 'createdBy', select: 'name' },
];

// @route GET /api/announcements   (everyone; non-admins only see what is addressed to them and not expired)
export const getAnnouncements = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, { defaultLimit: 20 });
  const filter = await buildAnnouncementFilter(req.user);

  const [announcements, total] = await Promise.all([
    Announcement.find(filter).populate(populateRefs).sort({ isPinned: -1, createdAt: -1 }).skip(skip).limit(limit),
    Announcement.countDocuments(filter),
  ]);
  res.json({ success: true, data: announcements, pagination: paginationMeta(total, page, limit) });
});

// @route POST /api/announcements   (admin)
export const createAnnouncement = asyncHandler(async (req, res) => {
  if (req.body.class && !(await Class.exists({ _id: req.body.class }))) {
    throw new ApiError(400, 'The selected class does not exist');
  }
  const announcement = await Announcement.create({ ...pick(req.body, FIELDS), createdBy: req.user._id });
  const populated = await Announcement.findById(announcement._id).populate(populateRefs);
  res.status(201).json({ success: true, data: populated });
});

// @route PUT /api/announcements/:id   (admin)
export const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new ApiError(404, 'Announcement not found');

  announcement.set(pick(req.body, FIELDS));
  if ('class' in req.body && !req.body.class) announcement.class = undefined;
  if ('expiresAt' in req.body && !req.body.expiresAt) announcement.expiresAt = undefined;
  await announcement.save();

  const populated = await Announcement.findById(announcement._id).populate(populateRefs);
  res.json({ success: true, data: populated });
});

// @route DELETE /api/announcements/:id   (admin)
export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) throw new ApiError(404, 'Announcement not found');
  await announcement.deleteOne();
  res.json({ success: true, message: 'Announcement deleted' });
});
