import { CATEGORIES, type Category } from './categories';

export const SORT_OPTIONS = [
  { value: 'trending', label: 'Trending' },
  { value: 'newest', label: 'Newest' },
  { value: 'funded', label: 'Most funded' },
  { value: 'ending', label: 'Ending soon' },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]['value'];

export const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'ended', label: 'Ended' },
] as const;
export type StatusValue = (typeof STATUS_OPTIONS)[number]['value'];

export interface ParsedFilters {
  q: string | undefined;
  category: Category | undefined;
  sort: SortValue;
  status: StatusValue;
}

/** Read filters from a URL, ignoring anything unknown so bad links never 500. */
export function parseFilters(params: URLSearchParams): ParsedFilters {
  const q = params.get('q')?.trim().slice(0, 100) || undefined;
  const rawCategory = params.get('category');
  const category = CATEGORIES.find((c) => c === rawCategory);
  const rawSort = params.get('sort');
  const sort = SORT_OPTIONS.find((o) => o.value === rawSort)?.value ?? 'trending';
  const rawStatus = params.get('status');
  const status = STATUS_OPTIONS.find((o) => o.value === rawStatus)?.value ?? 'all';
  return { q, category, sort, status };
}

/** Toggle one search param, keeping the rest. Selecting the active value clears it. */
export function withParam(params: URLSearchParams, key: string, value: string | null): string {
  const next = new URLSearchParams(params);
  if (value === null || next.get(key) === value) next.delete(key);
  else next.set(key, value);
  const query = next.toString();
  return query ? `/?${query}` : '/';
}
