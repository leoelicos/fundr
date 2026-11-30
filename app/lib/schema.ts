import { relations, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

import type { Category } from './categories';

export { CATEGORIES, type Category } from './categories';

export const users = pgTable(
  'users',
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('users_email_lower_idx').on(sql`lower(${t.email})`)],
);

export const projects = pgTable(
  'projects',
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    tagline: text().notNull(),
    description: text().notNull(),
    category: text().$type<Category>().notNull(),
    /** Goal in whole dollars (the 2022 app called this `needed_funding`). */
    neededFunding: integer().notNull(),
    dateCreated: timestamp({ withTimezone: true }).notNull().defaultNow(),
    deadline: timestamp({ withTimezone: true }).notNull(),
    userId: integer()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => [
    index('projects_user_idx').on(t.userId),
    index('projects_category_idx').on(t.category),
    check('projects_goal_positive', sql`${t.neededFunding} > 0`),
    check(
      'projects_category_valid',
      sql`${t.category} in ('tech', 'games', 'music', 'education', 'community', 'design')`,
    ),
  ],
);

/** A simulated pledge: a promise recorded in the database. No money ever moves. */
export const pledges = pgTable(
  'pledges',
  {
    id: serial().primaryKey(),
    amount: integer().notNull(),
    message: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    projectId: integer()
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    userId: integer()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => [
    index('pledges_project_idx').on(t.projectId),
    index('pledges_user_idx').on(t.userId),
    check('pledges_amount_positive', sql`${t.amount} > 0`),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  pledges: many(pledges),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  creator: one(users, { fields: [projects.userId], references: [users.id] }),
  pledges: many(pledges),
}));

export const pledgesRelations = relations(pledges, ({ one }) => ({
  project: one(projects, { fields: [pledges.projectId], references: [projects.id] }),
  backer: one(users, { fields: [pledges.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Pledge = typeof pledges.$inferSelect;
