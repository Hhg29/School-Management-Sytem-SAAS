export const ROLES = Object.freeze({
  ADMIN: 'admin',
  TEACHER: 'teacher',
  STUDENT: 'student', // Student / Parent portal account
});
export const ROLE_VALUES = Object.values(ROLES);

export const ATTENDANCE_STATUS = Object.freeze({
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
});
export const ATTENDANCE_VALUES = Object.values(ATTENDANCE_STATUS);

export const FEE_STATUS = Object.freeze({
  UNPAID: 'unpaid',
  PARTIAL: 'partial',
  PAID: 'paid',
});
export const FEE_STATUS_VALUES = Object.values(FEE_STATUS);

export const PAYMENT_METHODS = ['cash', 'bank_transfer', 'cheque', 'online', 'card'];
export const FEE_FREQUENCIES = ['monthly', 'quarterly', 'annual', 'one_time'];

export const GENDERS = ['male', 'female', 'other'];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GUARDIAN_RELATIONS = ['father', 'mother', 'guardian', 'other'];
export const STUDENT_STATUS = ['active', 'inactive', 'graduated', 'transferred'];
export const TEACHER_STATUS = ['active', 'inactive', 'on_leave'];

export const WEEK_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const EXAM_TYPES = ['unit_test', 'mid_term', 'final', 'practical', 'other'];
export const ANNOUNCEMENT_AUDIENCES = ['all', 'teacher', 'student'];
export const ANNOUNCEMENT_PRIORITIES = ['low', 'normal', 'high'];

export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/; // HH:mm (24h)
