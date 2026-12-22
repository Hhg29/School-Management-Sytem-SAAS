import { Student, Class, User, Attendance, ExamResult, Fee } from '../models/index.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import pick from '../utils/pick.js';
import { getPagination, paginationMeta, escapeRegex } from '../utils/pagination.js';
import { createLoginAccount, syncUserDetails } from '../utils/account.js';
import { assertStudentAccess, resolveClassScope } from '../utils/access.js';
import { ROLES } from '../utils/constants.js';

const FIELDS = [
  'admissionNumber', 'rollNumber', 'firstName', 'lastName', 'gender', 'dateOfBirth', 'bloodGroup',
  'class', 'admissionDate', 'address', 'guardian', 'status', 'photo',
];

const populateRefs = [
  { path: 'class', select: 'name section academicYear' },
  { path: 'user', select: 'email isActive lastLogin' },
];

const assertCapacity = async (cls) => {
  const enrolled = await Student.countDocuments({ class: cls._id, status: 'active' });
  if (enrolled >= cls.capacity) {
    throw new ApiError(409, `${cls.displayName} is full (capacity ${cls.capacity})`);
  }
};

// @route GET /api/students   (admin, teacher - teachers only see their own classes)
export const getStudents = asyncHandler(async (req, res) => {
  const { search, class: classId, status, gender } = req.query;
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};

  const classScope = await resolveClassScope(req.user, classId);
  if (classScope) filter.class = classScope;
  if (status) filter.status = status;
  if (gender) filter.gender = gender;

  if (search) {
    const term = String(search).trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    filter.$or = [
      { firstName: rx }, { lastName: rx }, { admissionNumber: rx }, { rollNumber: rx },
      { 'guardian.name': rx }, { 'guardian.phone': rx },
      { $expr: { $regexMatch: { input: { $concat: ['$firstName', ' ', '$lastName'] }, regex: escapeRegex(term), options: 'i' } } },
    ];
  }

  const [students, total] = await Promise.all([
    Student.find(filter).populate(populateRefs).sort({ firstName: 1, lastName: 1 }).skip(skip).limit(limit),
    Student.countDocuments(filter),
  ]);

  res.json({ success: true, data: students, pagination: paginationMeta(total, page, limit) });
});

// @route GET /api/students/:id   (admin, teacher of the class, the student themself)
export const getStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id).populate(populateRefs);
  if (!student) throw new ApiError(404, 'Student not found');
  await assertStudentAccess(req.user, student);
  res.json({ success: true, data: student });
});

// @route POST /api/students   (admin) - optionally creates the portal login via `account: { email, password }`
export const createStudent = asyncHandler(async (req, res) => {
  const data = pick(req.body, FIELDS);

  const cls = await Class.findById(data.class);
  if (!cls) throw new ApiError(400, 'The selected class does not exist');
  if (data.status === undefined || data.status === 'active') await assertCapacity(cls);

  let user = null;
  if (req.body.account) {
    user = await createLoginAccount({
      name: `${data.firstName} ${data.lastName}`,
      email: req.body.account.email,
      password: req.body.account.password,
      role: ROLES.STUDENT,
      phone: data.guardian && data.guardian.phone,
    });
  }

  let student;
  try {
    student = await Student.create({ ...data, user: user ? user._id : undefined });
  } catch (err) {
    if (user) await User.findByIdAndDelete(user._id); // roll back the orphan login
    throw err;
  }

  const populated = await Student.findById(student._id).populate(populateRefs);
  res.status(201).json({ success: true, data: populated });
});

// @route PUT /api/students/:id   (admin)
export const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');

  const data = pick(req.body, FIELDS);
  const movingClass = data.class && String(data.class) !== String(student.class);
  const reactivating = data.status === 'active' && student.status !== 'active';

  if (movingClass || reactivating) {
    const cls = await Class.findById(data.class || student.class);
    if (!cls) throw new ApiError(400, 'The selected class does not exist');
    const willBeActive = (data.status || student.status) === 'active';
    if (willBeActive) await assertCapacity(cls);
  }

  student.set(data);
  await student.save();

  if (req.body.account) {
    if (student.user) throw new ApiError(409, 'This student already has a login. Use the Users endpoints to change it.');
    const user = await createLoginAccount({
      name: student.fullName,
      email: req.body.account.email,
      password: req.body.account.password,
      role: ROLES.STUDENT,
      phone: student.guardian && student.guardian.phone,
    });
    student.user = user._id;
    await student.save();
  } else {
    await syncUserDetails(student.user, { name: student.fullName });
  }

  const populated = await Student.findById(student._id).populate(populateRefs);
  res.json({ success: true, data: populated });
});

// @route DELETE /api/students/:id   (admin) - removes the student and everything that belongs to them.
// To keep history instead, update the student's status to "inactive" / "transferred" / "graduated".
export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw new ApiError(404, 'Student not found');
  const id = student._id;

  await Promise.all([
    ExamResult.deleteMany({ student: id }),
    Fee.deleteMany({ student: id }),
    Attendance.updateMany({ 'records.student': id }, { $pull: { records: { student: id } } }),
    student.user ? User.findByIdAndDelete(student.user) : null,
  ]);
  await Attendance.deleteMany({ records: { $size: 0 } });

  await student.deleteOne();
  res.json({ success: true, message: 'Student deleted' });
});
