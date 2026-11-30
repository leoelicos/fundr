import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Database } from '~/lib/db.server';
import { applyMigrations } from '~/lib/migrate';
import { migrations } from '~/lib/migrations.server';
import {
  createPledge,
  createProject,
  createUser,
  deleteProject,
  emailTaken,
  getProfile,
  getProject,
  listPledges,
  listProjects,
  platformStats,
  verifyLogin,
} from '~/lib/queries.server';
import * as schema from '~/lib/schema';
import { seedDatabase } from '~/lib/seed.server';
import { DEMO_PASSWORD, seedPledges, seedProjects } from '~/lib/seed-data';

const now = new Date('2026-12-01T00:00:00Z');
const later = (days: number) => new Date(now.getTime() + days * 86_400_000);

async function freshDb(seed = false) {
  const client = new PGlite();
  await client.waitReady;
  const db = drizzle({ client, schema, casing: 'snake_case' }) as unknown as Database;
  await applyMigrations(db, migrations);
  if (seed) await seedDatabase(db, { now, password: DEMO_PASSWORD });
  return db;
}

const project = {
  name: 'Test Project',
  tagline: 'Testing all the things.',
  description: 'A description.',
  category: 'tech' as const,
  neededFunding: 1000,
  durationDays: 10,
};

describe('accounts', () => {
  let db: Database;
  beforeEach(async () => {
    db = await freshDb();
  });

  it('creates users with case-insensitive unique emails and verifies passwords', async () => {
    const user = await createUser(db, {
      name: 'Jo',
      email: 'Jo@Example.com',
      password: 'correct horse',
    });
    expect(user).toMatchObject({ name: 'Jo', email: 'jo@example.com' });
    expect(await emailTaken(db, 'JO@example.COM')).toBe(true);
    expect(await verifyLogin(db, 'jo@EXAMPLE.com', 'correct horse')).toEqual(user);
    expect(await verifyLogin(db, 'jo@example.com', 'wrong')).toBeNull();
    expect(await verifyLogin(db, 'nobody@example.com', 'correct horse')).toBeNull();
    await expect(
      createUser(db, { name: 'Dup', email: 'JO@example.com', password: 'whatever1' }),
    ).rejects.toThrow(/users/);
  });
});

describe('projects and pledges', () => {
  let db: Database;
  let creatorId: number;
  let backerId: number;
  beforeEach(async () => {
    db = await freshDb();
    creatorId = (
      await createUser(db, { name: 'Creator', email: 'c@example.com', password: 'password1' })
    ).id;
    backerId = (
      await createUser(db, { name: 'Backer', email: 'b@example.com', password: 'password1' })
    ).id;
  });

  it('creates a project with a deadline and zero totals', async () => {
    const { id } = await createProject(db, creatorId, project, now);
    const row = await getProject(db, id, now);
    expect(row).toMatchObject({
      name: 'Test Project',
      creatorName: 'Creator',
      raised: 0,
      backers: 0,
      neededFunding: 1000,
    });
    expect(row?.deadline.toISOString()).toBe(later(10).toISOString());
  });

  it('records pledges and aggregates raised + distinct backers', async () => {
    const { id } = await createProject(db, creatorId, project, now);
    expect(
      await createPledge(db, { projectId: id, userId: backerId, amount: 300, message: 'Go!' }, now),
    ).toMatchObject({ ok: true });
    expect(
      await createPledge(db, { projectId: id, userId: backerId, amount: 200 }, later(1)),
    ).toMatchObject({ ok: true });
    const row = await getProject(db, id, now);
    expect(row).toMatchObject({ raised: 500, backers: 1 });
    const pledges = await listPledges(db, id);
    expect(pledges.map((p) => [p.amount, p.backerName, p.message])).toEqual([
      [200, 'Backer', null],
      [300, 'Backer', 'Go!'],
    ]);
  });

  it('refuses pledges to your own, ended or missing projects', async () => {
    const { id } = await createProject(db, creatorId, project, now);
    expect(await createPledge(db, { projectId: id, userId: creatorId, amount: 5 }, now)).toEqual({
      ok: false,
      reason: 'own-project',
    });
    expect(
      await createPledge(db, { projectId: id, userId: backerId, amount: 5 }, later(11)),
    ).toEqual({
      ok: false,
      reason: 'closed',
    });
    expect(await createPledge(db, { projectId: 9999, userId: backerId, amount: 5 }, now)).toEqual({
      ok: false,
      reason: 'not-found',
    });
  });

  it('only lets the creator delete, and deleting removes pledges', async () => {
    const { id } = await createProject(db, creatorId, project, now);
    await createPledge(db, { projectId: id, userId: backerId, amount: 50 }, now);
    expect(await deleteProject(db, id, backerId)).toBe(false);
    expect(await getProject(db, id, now)).not.toBeNull();
    expect(await deleteProject(db, id, creatorId)).toBe(true);
    expect(await getProject(db, id, now)).toBeNull();
    expect(await listPledges(db, id)).toEqual([]);
  });

  it('builds a profile for creators and backers', async () => {
    const { id } = await createProject(db, creatorId, project, now);
    await createPledge(db, { projectId: id, userId: backerId, amount: 120 }, now);
    const creator = await getProfile(db, creatorId, now);
    expect(creator.stats).toEqual({
      launched: 1,
      raisedForYou: 120,
      backedTotal: 0,
      backedCount: 0,
    });
    const backer = await getProfile(db, backerId, now);
    expect(backer.stats).toEqual({
      launched: 0,
      raisedForYou: 0,
      backedTotal: 120,
      backedCount: 1,
    });
    expect(backer.backed[0]).toMatchObject({ projectName: 'Test Project', amount: 120 });
  });
});

describe('discovery over seed data', () => {
  let db: Database;
  beforeEach(async () => {
    db = await freshDb(true);
  });

  it('lists every seeded project with totals that match the seed pledges', async () => {
    const rows = await listProjects(db, {}, now);
    expect(rows).toHaveLength(seedProjects.length);
    const total = rows.reduce((sum, p) => sum + p.raised, 0);
    expect(total).toBe(seedPledges.reduce((sum, p) => sum + p.amount, 0));
    const stats = await platformStats(db, now);
    expect(stats).toMatchObject({
      projects: seedProjects.length,
      raised: total,
      pledges: seedPledges.length,
    });
    expect(stats.live).toBe(seedProjects.filter((p) => p.closesInDays > 0).length);
  });

  it('keeps the 2022 originals with their original goals', async () => {
    const rows = await listProjects(db, { sort: 'newest' }, now);
    const goals = Object.fromEntries(rows.map((p) => [p.name, p.neededFunding]));
    expect(goals).toMatchObject({
      'Music Near Me': 5000,
      'The Ultimate Tech Quiz': 10000,
      "Roll 'Em Up": 800,
    });
  });

  it('searches names, descriptions and creators, case-insensitively, escaping wildcards', async () => {
    expect((await listProjects(db, { q: 'MAZES' }, now)).map((p) => p.name)).toEqual([
      "Roll 'Em Up",
    ]);
    expect((await listProjects(db, { q: 'priya' }, now)).map((p) => p.name).toSorted()).toEqual([
      'Code Club Kits',
      'Seedbank Library',
    ]);
    expect(await listProjects(db, { q: '%' }, now)).toEqual([]);
  });

  it('filters by category and status', async () => {
    const education = await listProjects(db, { category: 'education' }, now);
    expect(education.map((p) => p.name).toSorted()).toEqual([
      'Code Club Kits',
      'The Ultimate Tech Quiz',
    ]);
    const ended = await listProjects(db, { status: 'ended' }, now);
    expect(ended.map((p) => p.name)).toEqual(['Code Club Kits']);
    const live = await listProjects(db, { status: 'live' }, now);
    expect(live).toHaveLength(seedProjects.length - 1);
  });

  it('sorts ending-soon with open campaigns first', async () => {
    const rows = await listProjects(db, { sort: 'ending' }, now);
    expect(rows[0]?.name).toBe('Type Specimen Zine');
    expect(rows.at(-1)?.name).toBe('Code Club Kits');
  });

  it('sorts most funded by percentage', async () => {
    const rows = await listProjects(db, { sort: 'funded' }, now);
    const pct = rows.map((p) => p.raised / p.neededFunding);
    expect(pct).toEqual(pct.toSorted((a, b) => b - a));
    expect(rows[0]?.name).toBe("Roll 'Em Up");
  });

  it('puts ended campaigns last when trending', async () => {
    const rows = await listProjects(db, {}, now);
    expect(rows.at(-1)?.name).toBe('Code Club Kits');
  });
});
