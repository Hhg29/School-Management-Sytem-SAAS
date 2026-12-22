// <select> options for a list of classes. The academic year is only shown when classes span several years.
export const classOptions = (classes = []) => {
  const years = new Set(classes.map((c) => c.academicYear));
  return classes.map((c) => ({
    value: c._id,
    label: years.size > 1 ? `${c.name} - ${c.section} (${c.academicYear})` : `${c.name} - ${c.section}`,
  }));
};

export const classLabel = (cls) => (cls && cls.name ? `${cls.name} - ${cls.section}` : '-');
