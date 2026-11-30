import { describe, expect, it } from 'vitest';
import { parseFilters, withParam } from '~/lib/filters';

describe('parseFilters', () => {
  it('defaults to trending, all statuses', () => {
    expect(parseFilters(new URLSearchParams())).toEqual({
      q: undefined,
      category: undefined,
      sort: 'trending',
      status: 'all',
    });
  });
  it('ignores unknown values instead of failing', () => {
    expect(
      parseFilters(new URLSearchParams('category=crypto&sort=random&status=maybe&q=%20%20')),
    ).toEqual({ q: undefined, category: undefined, sort: 'trending', status: 'all' });
  });
  it('reads valid values and trims search', () => {
    expect(
      parseFilters(new URLSearchParams('category=music&sort=ending&status=live&q=%20gig%20')),
    ).toEqual({ q: 'gig', category: 'music', sort: 'ending', status: 'live' });
  });
  it('caps search length', () => {
    expect(parseFilters(new URLSearchParams(`q=${'a'.repeat(300)}`)).q).toHaveLength(100);
  });
});

describe('withParam', () => {
  it('adds, replaces and toggles off', () => {
    const params = new URLSearchParams('q=gig&category=music');
    expect(withParam(params, 'category', 'tech')).toBe('/?q=gig&category=tech');
    expect(withParam(params, 'category', 'music')).toBe('/?q=gig');
    expect(withParam(new URLSearchParams('status=live'), 'status', null)).toBe('/');
  });
});
