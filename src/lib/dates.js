// Dates are stored in SQLite as 'YYYY-MM-DD' text so they sort correctly.
import { EXPIRING_SOON_DAYS } from '../config';
import { colors } from '../theme';

const pad = (n) => String(n).padStart(2, '0');

export function toISODate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value) {
  if (!value) return null;
  const [y, m, d] = String(value).split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isValidISODate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') && parseISODate(value) !== null;
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Whole days from today until the given ISO date (negative = already expired). */
export function daysUntil(isoDate) {
  const target = parseISODate(isoDate);
  if (!target) return null;
  const today = parseISODate(todayISO());
  return Math.round((target - today) / 86400000);
}

export function formatDate(isoDate) {
  const d = parseISODate(isoDate);
  if (!d) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function timeAgo(timestamp) {
  if (!timestamp) return '';
  const then = new Date(timestamp).getTime();
  const secs = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

/** Label + colors describing how urgent an expiry date is. */
export function expiryStatus(isoDate) {
  const days = daysUntil(isoDate);
  if (days === null) return { label: 'No date', color: colors.textMuted, bg: colors.border, level: 'none' };
  if (days < 0)
    return {
      label: `Expired ${Math.abs(days)}d ago`,
      color: colors.danger,
      bg: colors.dangerLight,
      level: 'expired',
    };
  if (days === 0) return { label: 'Expires today', color: colors.danger, bg: colors.dangerLight, level: 'today' };
  if (days <= EXPIRING_SOON_DAYS)
    return {
      label: days === 1 ? 'Expires tomorrow' : `${days} days left`,
      color: colors.warning,
      bg: colors.warningLight,
      level: 'soon',
    };
  return { label: `${days} days left`, color: colors.primary, bg: colors.primaryLight, level: 'fresh' };
}
