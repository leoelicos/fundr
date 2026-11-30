/** The six project categories. Stored as text, validated by zod and a CHECK constraint. */
export const CATEGORIES = ['tech', 'games', 'music', 'education', 'community', 'design'] as const;
export type Category = (typeof CATEGORIES)[number];
