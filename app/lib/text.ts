import type { Category } from './categories';

export const CATEGORY_LABELS: Record<Category, string> = {
  tech: 'Tech',
  games: 'Games',
  music: 'Music',
  education: 'Education',
  community: 'Community',
  design: 'Design',
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category as Category] ?? category;
}

const money = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  currencyDisplay: 'narrowSymbol',
  maximumFractionDigits: 0,
});

const compactMoney = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  currencyDisplay: 'narrowSymbol',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Whole dollars: 5000 -> "$5,000". Pinned locale so server and client agree. */
export function formatMoney(dollars: number): string {
  return money.format(dollars);
}

/** Big numbers for stats: 125000 -> "$125K". */
export function formatCompactMoney(dollars: number): string {
  return dollars < 10_000 ? money.format(dollars) : compactMoney.format(dollars);
}

/** Whole-number percentage of the goal reached. Can exceed 100 (overfunded). */
export function percentFunded(raised: number, goal: number): number {
  if (goal <= 0) return 0;
  // Integer maths first: (920 / 800) * 100 is 114.999… in floating point.
  return Math.floor((raised * 100) / goal);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days until the deadline, rounded up; 0 once it has passed. */
export function daysLeft(deadline: Date | string, now: Date = new Date()): number {
  const ms = new Date(deadline).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / DAY_MS);
}

export function isOpen(deadline: Date | string, now: Date = new Date()): boolean {
  return new Date(deadline).getTime() > now.getTime();
}

/** "12 days left", "1 day left", "Last day", "Ended". */
export function timeLeftLabel(deadline: Date | string, now: Date = new Date()): string {
  const ms = new Date(deadline).getTime() - now.getTime();
  if (ms <= 0) return 'Ended';
  if (ms < DAY_MS) return 'Last day';
  const days = daysLeft(deadline, now);
  return `${days} ${days === 1 ? 'day' : 'days'} left`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString('en-AU')} ${count === 1 ? one : many}`;
}

const longDate = new Intl.DateTimeFormat('en-AU', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'Australia/Sydney',
});

const shortDate = new Intl.DateTimeFormat('en-AU', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'Australia/Sydney',
});

/** Same shape as the 2022 `format_date` Handlebars helper, pinned to a zone. */
export function formatLongDate(value: Date | string): string {
  return longDate.format(new Date(value));
}

export function formatShortDate(value: Date | string): string {
  return shortDate.format(new Date(value));
}

/** ISO string for <time dateTime>. */
export function isoDate(value: Date | string): string {
  return new Date(value).toISOString();
}

/** Initials for avatar monograms: "Amiko Tanaka" -> "AT", "Sal" -> "SA". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
  return (words[0] ?? '?').slice(0, 2).toUpperCase();
}

/** Deterministic hue (0-359) from a string, used for avatar and cover tints. */
export function hueFor(input: string): number {
  let hash = 0;
  for (const char of input) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

/** Only allow same-origin relative redirects ("/profile"), never "//evil.com". */
export function safeRedirect(
  to: FormDataEntryValue | string | null | undefined,
  fallback = '/',
): string {
  if (
    typeof to !== 'string' ||
    !to.startsWith('/') ||
    to.startsWith('//') ||
    to.startsWith('/\\')
  ) {
    return fallback;
  }
  return to;
}
