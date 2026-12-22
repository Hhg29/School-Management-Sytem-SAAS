import { getTeacherClassIds, getOwnStudent } from './access.js';
import { ROLES } from './constants.js';

// Mongo filter for the announcements a user is allowed to see (admins see everything)
export const buildAnnouncementFilter = async (user) => {
  if (user.role === ROLES.ADMIN) return {};

  const classConditions = [{ class: { $exists: false } }, { class: null }];
  let audiences = ['all'];

  if (user.role === ROLES.TEACHER) {
    audiences.push('teacher');
    const ids = await getTeacherClassIds(user._id);
    if (ids.length) classConditions.push({ class: { $in: ids } });
  } else {
    audiences.push('student');
    const student = await getOwnStudent(user);
    classConditions.push({ class: student.class });
  }

  return {
    $and: [
      { audience: { $in: audiences } },
      { $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }] },
      { $or: classConditions },
    ],
  };
};
