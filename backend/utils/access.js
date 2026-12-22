import { Teacher, Class, Student } from '../models/index.js';
import { ROLES } from './constants.js';
import ApiError from './ApiError.js';
import { idOf } from './exists.js';

const same = (a, b) => String(idOf(a)) === String(idOf(b));

// Every class a teacher is the class teacher of, teaches a subject in, or is assigned to
export const getTeacherClassIds = async (userId) => {
  const teacher = await Teacher.findOne({ user: userId }).select('classes');
  if (!teacher) return [];
  const classes = await Class.find({
    $or: [
      { classTeacher: teacher._id },
      { 'subjects.teacher': teacher._id },
      { _id: { $in: teacher.classes } },
    ],
  }).select('_id');
  return classes.map((c) => c._id);
};

export const getOwnStudent = async (user) => {
  const student = await Student.findOne({ user: user._id });
  if (!student) throw new ApiError(403, 'No student record is linked to this account');
  return student;
};

export const getOwnStudentId = async (user) => (await getOwnStudent(user))._id;

export const assertClassAccess = async (user, classId) => {
  if (user.role === ROLES.ADMIN) return;
  if (user.role === ROLES.TEACHER) {
    const ids = await getTeacherClassIds(user._id);
    if (ids.some((id) => same(id, classId))) return;
  }
  throw new ApiError(403, 'You do not have access to this class');
};

// student: a Student document (class may be populated)
export const assertStudentAccess = async (user, student) => {
  if (user.role === ROLES.ADMIN) return;
  if (user.role === ROLES.TEACHER) return assertClassAccess(user, student.class);
  if (user.role === ROLES.STUDENT && same(student.user, user._id)) return;
  throw new ApiError(403, 'You do not have access to this student');
};

/**
 * Value to use for a `class` filter so each role only sees its own data.
 * admin   -> whatever was requested (or no restriction)
 * teacher -> requested class (if theirs) or all of their classes
 * student -> their own class
 */
export const resolveClassScope = async (user, requestedClassId) => {
  if (user.role === ROLES.ADMIN) return requestedClassId || undefined;

  if (user.role === ROLES.TEACHER) {
    const ids = await getTeacherClassIds(user._id);
    if (requestedClassId) {
      if (!ids.some((id) => same(id, requestedClassId))) {
        throw new ApiError(403, 'You do not have access to this class');
      }
      return requestedClassId;
    }
    return { $in: ids };
  }

  const student = await getOwnStudent(user);
  if (requestedClassId && !same(requestedClassId, student.class)) {
    throw new ApiError(403, 'You do not have access to this class');
  }
  return student.class;
};
