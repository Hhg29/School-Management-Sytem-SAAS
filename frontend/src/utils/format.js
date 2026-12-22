import { APP } from '../config/app.js';

export const formatCurrency = (amount) =>
  new Intl.NumberFormat(APP.locale, {
    style: 'currency',
    currency: APP.currency,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

// Date-only values (birth date, due date, attendance day) are stored as 00:00 UTC, so they are shown in UTC
export const formatDate = (value) =>
  value
    ? new Intl.DateTimeFormat(APP.locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value))
    : '-';

// Real timestamps (created, paid on) are shown in the viewer's own time zone
export const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat(APP.locale, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
    : '-';

export const formatPercent = (value) => (value === null || value === undefined ? '-' : `${value}%`);

export const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || '?';

// Local calendar date as YYYY-MM-DD, the format <input type="date"> and the API use
export const toInputDate = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
