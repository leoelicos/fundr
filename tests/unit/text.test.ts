import { describe, expect, it } from 'vitest';
import {
  categoryLabel,
  daysLeft,
  formatCompactMoney,
  formatMoney,
  hueFor,
  initials,
  isOpen,
  percentFunded,
  plural,
  safeRedirect,
  timeLeftLabel,
} from '~/lib/text';

const now = new Date('2026-12-01T00:00:00Z');
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000);

describe('money', () => {
  it('formats whole dollars', () => {
    expect(formatMoney(5000)).toBe('$5,000');
    expect(formatMoney(0)).toBe('$0');
  });
  it('compacts large amounts only', () => {
    expect(formatCompactMoney(9_999)).toBe('$9,999');
    expect(formatCompactMoney(125_000)).toBe('$125K');
    expect(formatCompactMoney(1_250_000)).toBe('$1.3M');
  });
});

describe('percentFunded', () => {
  it('floors to whole percent and can exceed 100', () => {
    expect(percentFunded(0, 5000)).toBe(0);
    expect(percentFunded(2499, 5000)).toBe(49);
    expect(percentFunded(5000, 5000)).toBe(100);
    expect(percentFunded(920, 800)).toBe(115);
  });
  it('never divides by zero', () => expect(percentFunded(10, 0)).toBe(0));
});

describe('deadlines', () => {
  it('counts whole days left, rounding up', () => {
    expect(daysLeft(inDays(12), now)).toBe(12);
    expect(daysLeft(inDays(0.2), now)).toBe(1);
    expect(daysLeft(inDays(-1), now)).toBe(0);
  });
  it('labels time left', () => {
    expect(timeLeftLabel(inDays(12), now)).toBe('12 days left');
    expect(timeLeftLabel(inDays(1.5), now)).toBe('2 days left');
    expect(timeLeftLabel(inDays(1), now)).toBe('1 day left');
    expect(timeLeftLabel(inDays(0.5), now)).toBe('Last day');
    expect(timeLeftLabel(inDays(-0.1), now)).toBe('Ended');
  });
  it('knows when a campaign is open', () => {
    expect(isOpen(inDays(1), now)).toBe(true);
    expect(isOpen(now, now)).toBe(false);
  });
});

describe('small helpers', () => {
  it('pluralises with thousands separators', () => {
    expect(plural(1, 'backer')).toBe('1 backer');
    expect(plural(2, 'backer')).toBe('2 backers');
    expect(plural(1200, 'project')).toBe('1,200 projects');
  });
  it('labels categories and passes unknown values through', () => {
    expect(categoryLabel('tech')).toBe('Tech');
    expect(categoryLabel('other')).toBe('other');
  });
  it('makes initials from one or more names', () => {
    expect(initials('Priya Nair')).toBe('PN');
    expect(initials('Sal')).toBe('SA');
    expect(initials('  ')).toBe('?');
  });
  it('gives a stable hue', () => {
    expect(hueFor('Fundr')).toBe(hueFor('Fundr'));
    expect(hueFor('Fundr')).toBeGreaterThanOrEqual(0);
    expect(hueFor('Fundr')).toBeLessThan(360);
  });
  it('only allows same-origin redirects', () => {
    expect(safeRedirect('/profile')).toBe('/profile');
    expect(safeRedirect('//evil.com')).toBe('/');
    expect(safeRedirect('/\\evil.com')).toBe('/');
    expect(safeRedirect('https://evil.com', '/x')).toBe('/x');
    expect(safeRedirect(null)).toBe('/');
  });
});
