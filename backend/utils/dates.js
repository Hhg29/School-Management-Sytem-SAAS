export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// Any date/ISO string -> 00:00 UTC of that calendar day
export const toUTCDate = (value) => {
  const d = new Date(value);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
};

// "Today" for the school. Set SCHOOL_UTC_OFFSET_MINUTES (e.g. 300 for UTC+5) so the day rolls over at local midnight.
export const todayUTC = () => {
  const offset = Number(process.env.SCHOOL_UTC_OFFSET_MINUTES) || 0;
  return toUTCDate(new Date(Date.now() + offset * 60 * 1000));
};

export const monthRange = (year, month) => ({
  start: new Date(Date.UTC(year, month - 1, 1)),
  end: new Date(Date.UTC(year, month, 1)),
});

export const currentYearMonth = () => {
  const t = todayUTC();
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1 };
};
