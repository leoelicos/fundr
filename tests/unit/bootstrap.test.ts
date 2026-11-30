import { PGlite } from '@electric-sql/pglite';
import { count, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { describe, expect, it } from 'vitest';
import { bootstrapDatabase, type Database } from '~/lib/db.server';
import { migrations } from '~/lib/migrations.server';
import * as schema from '~/lib/schema';
import { pledges, projects, users } from '~/lib/schema';
import { seedPledges, seedProjects, seedUsers } from '~/lib/seed-data';

async function emptyDatabase() {
  const client = new PGlite();
  await client.waitReady;
  return drizzle({ client, schema, casing: 'snake_case' }) as unknown as Database;
}

describe('bootstrapDatabase (production first boot)', () => {
  it('migrates and seeds an empty database', async () => {
    const db = await emptyDatabase();
    const result = await bootstrapDatabase(db);
    expect(result.migrated).toEqual(migrations.map((m) => m.name).toSorted());
    expect(result.seeded).toBe(true);
    const [userCount] = await db.select({ value: count() }).from(users);
    const [projectCount] = await db.select({ value: count() }).from(projects);
    const [pledgeCount] = await db.select({ value: count() }).from(pledges);
    expect(userCount?.value).toBe(seedUsers.length);
    expect(projectCount?.value).toBe(seedProjects.length);
    expect(pledgeCount?.value).toBe(seedPledges.length);
  });

  it('is idempotent: a second boot changes nothing', async () => {
    const db = await emptyDatabase();
    await bootstrapDatabase(db);
    const again = await bootstrapDatabase(db);
    expect(again).toEqual({ migrated: [], seeded: false });
    const [userCount] = await db.select({ value: count() }).from(users);
    expect(userCount?.value).toBe(seedUsers.length);
  });

  it('survives concurrent cold starts without double-seeding', async () => {
    const db = await emptyDatabase();
    const results = await Promise.all([bootstrapDatabase(db), bootstrapDatabase(db)]);
    expect(results.filter((r) => r.seeded)).toHaveLength(1);
    const [userCount] = await db.select({ value: count() }).from(users);
    expect(userCount?.value).toBe(seedUsers.length);
    const applied = (await db.execute(
      sql`select count(*)::int as n from __fundr_migrations`,
    )) as unknown as {
      rows: { n: number }[];
    };
    expect(applied.rows[0]?.n).toBe(migrations.length);
  });
});
