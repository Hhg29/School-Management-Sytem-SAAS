import { Teacher, Class, User, Subject } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { getPagination, paginationMeta, escapeRegex } from '../utils/pagination.js';
import { createLoginAccount, syncUserDetails } from '../utils/account.js';
import { assertIdsExist } from '../utils/exists.js';
import { ROLES, WEEK_DAYS } from '../utils/constants.js';

// `classes` is intentionally not writable here: it is derived from class assignments (see classController)
const FIELDS = [
  'employeeId', 'firstName', 'lastName', 'gender', 'dateOfBirth', 'phone', 'email', 'address',
  'qualification', 'specialization', 'experienceYears', 'joiningDate', 'salary', 'subjects', 'status', 'photo',
];

const populateRefs = [
  { path: 'subjects', select: 'name code' },
  { path: 'classes', select: 'name section academicYear' },
  { path: 'user', select: 'email isActive lastLogin' },
];

// @route GET /api/teachers   (admin)
export const getTeachers = asyncHandler(async (req, res) => {
  const { search, status, subject } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  if (status) filter.status = status;
  if (subject) filter.subjects = subject;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { firstName: rx }, { lastName: rx }, { employeeId: rx }, { phone: rx }, { email: rx },
      { $expr: { $regexMatch: { input: { $concat: ['$firstName', ' ', '$lastName'] }, regex: escapeRegex(search), options: 'i' } } },
    ];
  }

  const [teachers, total] = await Promise.all([
    Teacher.find(filter).populate(populateRefs).sort({ firstName: 1, lastName: 1 }).skip(skip).limit(limit),
    Teacher.countDocuments(filter),
  ]);

  res.json({ success: true, data: teachers, pagination: paginationMeta(total, page, limit) });
});

// @route GET /api/teachers/me/timetable   (teacher) - own weekly timetable across all classes
export const getMyTimetable = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findOne({ user: req.user._id }).select('firstName lastName employeeId');
  if (!teacher) throw new ApiError(404, 'No teacher record is linked to this account');

  const classes = await Class.find({ isActive: true, 'timetable.periods.teacher': teacher._id })
    .populate('timetable.periods.subject', 'name code');

  const week = Object.fromEntries(WEEK_DAYS.map((day) => [day, []]));
  for (const cls of classes) {
    for (const day of cls.timetable) {
      for (const period of day.periods) {
        if (String(period.teacher) !== String(teacher._id)) continue;
        week[day.day].push({
          class: { _id: cls._id, name: cls.name, section: cls.section, displayName: cls.displayName },
          subject: period.subject,
          startTime: period.startTime,
          endTime: period.endTime,
          room: period.room,
        });
      }
    }
  }
  WEEK_DAYS.forEach((day) => week[day].sort((a, b) => a.startTime.localeCompare(b.startTime)));

  res.json({ success: true, teacher, data: week });
});

// @route GET /api/teachers/:id   (admin, or the teacher themself)
export const getTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).populate(populateRefs);
  if (!teacher) throw new ApiError(404, 'Teacher not found');

  const isSelf = teacher.user && String(teacher.user._id) === String(req.user._id);
  if (req.user.role !== ROLES.ADMIN && !isSelf) throw new ApiError(403, 'You can only view your own profile');

  res.json({ success: true, data: teacher });
});

// @route POST /api/teachers   (admin) - optionally creates the login account via `account: { email, password }`
export const createTeacher = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);
  await assertIdsExist(Subject, data.subjects || [], 'subjects');

  let user = null;
  if (req.body.account) {
    user = await createLoginAccount({
      name: `${data.firstName} ${data.lastName}`,
      email: req.body.account.email,
      password: req.body.account.password,
      role: ROLES.TEACHER,
      phone: data.phone,
    });
  }

  let teacher;
  try {
    teacher = await Teacher.create({ ...data, user: user ? user._id : undefined });
  } catch (err) {
    if (user) await User.findByIdAndDelete(user._id); // roll back the orphan login
    throw err;
  }

  const populated = await Teacher.findById(teacher._id).populate(populateRefs);
  res.status(201).json({ success: true, data: populated });
});

// @route PUT /api/teachers/:id   (admin)
export const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw new ApiError(404, 'Teacher not found');

  const data = pick(req.body, FIELDS);
  if (data.subjects) await assertIdsExist(Subject, data.subjects, 'subjects');

  teacher.set(data);
  await teacher.save();

  if (req.body.account) {
    if (teacher.user) throw new ApiError(409, 'This teacher already has a login. Use the Users endpoints to change it.');
    const user = await createLoginAccount({
      name: teacher.fullName,
      email: req.body.account.email,
      password: req.body.account.password,
      role: ROLES.TEACHER,
      phone: teacher.phone,
    });
    teacher.user = user._id;
    await teacher.save();
  } else {
    await syncUserDetails(teacher.user, { name: teacher.fullName, phone: teacher.phone });
  }

  const populated = await Teacher.findById(teacher._id).populate(populateRefs);
  res.json({ success: true, data: populated });
});

// @route DELETE /api/teachers/:id   (admin) - also removes the login and unassigns the teacher from classes
export const deleteTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw new ApiError(404, 'Teacher not found');
  const id = teacher._id;

  await Promise.all([
    Class.updateMany({ classTeacher: id }, { $unset: { classTeacher: 1 } }),
    Class.updateMany(
      { 'subjects.teacher': id },
      { $unset: { 'subjects.$[s].teacher': 1 } },
      { arrayFilters: [{ 's.teacher': id }] }
    ),
    Class.updateMany(
      { 'timetable.periods.teacher': id },
      { $unset: { 'timetable.$[].periods.$[p].teacher': 1 } },
      { arrayFilters: [{ 'p.teacher': id }] }
    ),
    teacher.user ? User.findByIdAndDelete(teacher.user) : null,
  ]);

  await teacher.deleteOne();
  res.json({ success: true, message: 'Teacher deleted' });
});
