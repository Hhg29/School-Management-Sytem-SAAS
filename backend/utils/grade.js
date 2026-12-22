// Single source of truth for the grading scale.
// Change the thresholds here and every report card / result updates automatically.
export const GRADE_SCALE = [
  { min: 90, grade: 'A+', remark: 'Outstanding' },
  { min: 80, grade: 'A', remark: 'Excellent' },
  { min: 70, grade: 'B', remark: 'Very Good' },
  { min: 60, grade: 'C', remark: 'Good' },
  { min: 50, grade: 'D', remark: 'Satisfactory' },
  { min: 0, grade: 'F', remark: 'Fail' },
];

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const calculatePercentage = (obtained, total) =>
  total > 0 ? round2((obtained / total) * 100) : 0;

export const calculateGrade = (percentage) => {
  const pct = Number(percentage) || 0;
  const match = GRADE_SCALE.find((entry) => pct >= entry.min);
  return (match || GRADE_SCALE[GRADE_SCALE.length - 1]).grade;
};

export const gradeRemark = (grade) =>
  (GRADE_SCALE.find((entry) => entry.grade === grade) || {}).remark || '';
