import { randomUUID } from 'node:crypto';
import { count } from 'drizzle-orm';
import type { Database } from './db-types';
import { hashPassword } from './password.server';
import { pledges, projects, users } from './schema';
import { DEMO_PASSWORD, seedPledges, seedProjects, seedUsers } from './seed-data';

const DAY_MS = 24 * 60 * 60 * 1000;

function pick<T>(list: readonly T[], oneBasedIndex: number): T {
  const item = list[oneBasedIndex - 1];
  if (item === undefined) throw new Error(`Seed reference ${oneBasedIndex} is out of range`);
  return item;
}

/**
 * Seeds the 2022 originals plus a few extra campaigns and simulated pledges.
 * Dates are relative to seeding time so a fresh database always has live
 * campaigns. Safe to call repeatedly: no-ops if any user exists.
 *
 * Seeded accounts get the public demo password only on the throwaway demo
 * database. Against real Postgres they get a random, never-stored password, so
 * nobody can sign in as a seeded creator and delete their projects.
 */
export async function seedDatabase(
  db: Database,
  options: { now?: Date; password?: string } = {},
): Promise<boolean> {
  const now = options.now ?? new Date();
  const password = options.password ?? (process.env.DATABASE_URL ? randomUUID() : DEMO_PASSWORD);
  const [existing] = await db.select({ value: count() }).from(users);
  if ((existing?.value ?? 0) > 0) return false;

  const at = (days: number) => new Date(now.getTime() + days * DAY_MS);
  const hashes = await Promise.all(seedUsers.map(() => hashPassword(password)));

  await db.transaction(async (tx) => {
    const userRows = await tx
      .insert(users)
      .values(seedUsers.map((user, i) => ({ ...user, passwordHash: hashes[i] ?? '' })))
      .returning({ id: users.id });

    const projectRows = await tx
      .insert(projects)
      .values(
        seedProjects.map((project) => ({
          name: project.name,
          tagline: project.tagline,
          description: project.description,
          category: project.category,
          neededFunding: project.neededFunding,
          dateCreated: at(-project.createdDaysAgo),
          deadline: at(project.closesInDays),
          userId: pick(userRows, project.creator).id,
        })),
      )
      .returning({ id: projects.id });

    await tx.insert(pledges).values(
      seedPledges.map((pledge) => ({
        amount: pledge.amount,
        message: pledge.message ?? null,
        createdAt: at(-pledge.daysAgo),
        projectId: pick(projectRows, pledge.project).id,
        userId: pick(userRows, pledge.backer).id,
      })),
    );
  });
  return true;
}
