export const ROLES = Object.freeze({
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
});

export const ROLE_LABELS = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student / Parent',
};

export const ROLE_HOME = {
  admin: '/admin/dashboard',
  teacher: '/teacher/dashboard',
  student: '/student/dashboard',
};

export const getHomePath = (role) => ROLE_HOME[role] || '/login';

// A user may only be sent back to pages that belong to their own role (or the shared profile page)
export const canAccessPath = (role, path) =>
  typeof path === 'string' && Boolean(ROLE_HOME[role]) && (path === '/profile' || path.startsWith(`/${role}/`));
