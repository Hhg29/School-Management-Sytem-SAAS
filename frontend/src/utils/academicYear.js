// Academic years run April to March (2026-2027 starts in April 2026)
export const currentAcademicYear = (date = new Date()) => {
  const year = date.getFullYear();
  return date.getMonth() + 1 >= 4 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
};
