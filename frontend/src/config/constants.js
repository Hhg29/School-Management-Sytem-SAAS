export const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((v) => ({ value: v, label: v }));
export const GUARDIAN_RELATIONS = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'other', label: 'Other' },
];
export const STUDENT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'graduated', label: 'Graduated' },
  { value: 'transferred', label: 'Transferred' },
];
export const FEE_STATUSES = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partly paid' },
  { value: 'paid', label: 'Paid' },
];
export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'online', label: 'Online' },
  { value: 'card', label: 'Card' },
];
export const FEE_FREQUENCIES = [
  { value: 'monthly', label: 'Every month' },
  { value: 'quarterly', label: 'Every quarter' },
  { value: 'annual', label: 'Once a year' },
  { value: 'one_time', label: 'One time' },
];
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
].map((label, index) => ({ value: String(index + 1), label }));
export const ATTENDANCE_OPTIONS = [
  { value: 'present', label: 'Present' },
  { value: 'late', label: 'Late' },
  { value: 'absent', label: 'Absent' },
];

export const GRADE_SCALE = [
  { range: '90% and above', grade: 'A+', remark: 'Outstanding' },
  { range: '80% to 89%', grade: 'A', remark: 'Excellent' },
  { range: '70% to 79%', grade: 'B', remark: 'Very good' },
  { range: '60% to 69%', grade: 'C', remark: 'Good' },
  { range: '50% to 59%', grade: 'D', remark: 'Satisfactory' },
  { range: 'Below 50%', grade: 'F', remark: 'Fail' },
];
export const EXAM_TYPES = [
  { value: 'unit_test', label: 'Unit test' },
  { value: 'mid_term', label: 'Mid-term' },
  { value: 'final', label: 'Final' },
  { value: 'practical', label: 'Practical' },
  { value: 'other', label: 'Other' },
];
export const TEACHER_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'on_leave', label: 'On leave' },
];
export const ANNOUNCEMENT_AUDIENCES = [
  { value: 'all', label: 'Everyone' },
  { value: 'teacher', label: 'Teachers' },
  { value: 'student', label: 'Students and parents' },
];
export const ANNOUNCEMENT_PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];
export const SCHOOL_DAYS = [
  { value: 'monday', label: 'Monday' }, { value: 'tuesday', label: 'Tuesday' }, { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' }, { value: 'friday', label: 'Friday' }, { value: 'saturday', label: 'Saturday' },
];
