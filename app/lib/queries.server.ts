import { and, asc, count, countDistinct, desc, eq, ilike, or, sql, sum } from 'drizzle-orm';
import type { Category } from './categories';
import type { Database } from './db-types';
import { hashPassword, verifyPassword } from './password.server';
import { pledges, projects, users } from './schema';

const DAY_MS = 24 * 60 * 60 * 1000;
export const TRENDING_WINDOW_DAYS = 7;

export const SORTS = ['trending', 'newest', 'funded', 'ending'] as const;
export type Sort = (typeof SORTS)[number];
export const STATUSES = ['all', 'live', 'ended'] as const;
export type Status = (typeof STATUSES)[number];

export interface SessionUserRow {
  id: number;
  name: string;
  email: string;
}

// --- Users ------------------------------------------------------------------

export async function findUserById(db: Database, id: number): Promise<SessionUserRow | null> {
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, id));
  return row ?? null;
}

export async function emailTaken(db: Database, email: string): Promise<boolean> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`lower(${users.email}) = ${email.toLowerCase()}`);
  return Boolean(row);
}

export async function createUser(
  db: Database,
  input: { name: string; email: string; password: string },
): Promise<SessionUserRow> {
  const [row] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
    })
    .returning({ id: users.id, name: users.name, email: users.email });
  if (!row) throw new Error('Failed to create user');
  return row;
}

export async function verifyLogin(
  db: Database,
  email: string,
  password: string,
): Promise<SessionUserRow | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${email.toLowerCase()}`);
  if (!row) {
    // Spend the same time as a real check so response timing can't reveal which emails exist.
    await hashPassword(password);
    return null;
  }
  if (!(await verifyPassword(password, row.passwordHash))) return null;
  return { id: row.id, name: row.name, email: row.email };
}

// --- Projects ---------------------------------------------------------------

function totalsSubquery(db: Database, now: Date) {
  const since = new Date(now.getTime() - TRENDING_WINDOW_DAYS * DAY_MS).toISOString();
  return db
    .select({
      projectId: pledges.projectId,
      raised: sum(pledges.amount).as('raised'),
      backers: countDistinct(pledges.userId).as('backers'),
      recent: sql<number>`count(*) filter (where ${pledges.createdAt} > ${since}::timestamptz)`.as(
        'recent',
      ),
    })
    .from(pledges)
    .groupBy(pledges.projectId)
    .as('totals');
}

export interface ProjectSummary {
  id: number;
  name: string;
  tagline: string;
  category: Category;
  neededFunding: number;
  dateCreated: Date;
  deadline: Date;
  creatorId: number;
  creatorName: string;
  raised: number;
  backers: number;
}

function summaryColumns(totals: ReturnType<typeof totalsSubquery>) {
  return {
    id: projects.id,
    name: projects.name,
    tagline: projects.tagline,
    category: projects.category,
    neededFunding: projects.neededFunding,
    dateCreated: projects.dateCreated,
    deadline: projects.deadline,
    creatorId: users.id,
    creatorName: users.name,
    raised: sql<number>`coalesce(${totals.raised}, 0)`.mapWith(Number),
    backers: sql<number>`coalesce(${totals.backers}, 0)`.mapWith(Number),
  };
}

export interface ProjectFilters {
  q?: string | undefined;
  category?: Category | undefined;
  sort?: Sort | undefined;
  status?: Status | undefined;
}

export async function listProjects(
  db: Database,
  filters: ProjectFilters = {},
  now: Date = new Date(),
): Promise<ProjectSummary[]> {
  const totals = totalsSubquery(db, now);
  const nowIso = now.toISOString();
  const open = sql`${projects.deadline} > ${nowIso}::timestamptz`;
  const conditions = [];
  const q = filters.q?.trim();
  if (q) {
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    conditions.push(
      or(
        ilike(projects.name, pattern),
        ilike(projects.tagline, pattern),
        ilike(projects.description, pattern),
        ilike(users.name, pattern),
      ),
    );
  }
  if (filters.category) conditions.push(eq(projects.category, filters.category));
  if (filters.status === 'live') conditions.push(open);
  if (filters.status === 'ended') conditions.push(sql`not (${open})`);

  const openFirst = sql`case when ${open} then 0 else 1 end`;
  const fundedRatio = sql`coalesce(${totals.raised}, 0)::float / ${projects.neededFunding}`;
  const order = {
    trending: [
      openFirst,
      desc(sql`coalesce(${totals.recent}, 0)`),
      desc(fundedRatio),
      desc(projects.id),
    ],
    newest: [desc(projects.dateCreated), desc(projects.id)],
    funded: [desc(fundedRatio), desc(projects.id)],
    ending: [openFirst, asc(projects.deadline), asc(projects.id)],
  }[filters.sort ?? 'trending'];

  return db
    .select(summaryColumns(totals))
    .from(projects)
    .innerJoin(users, eq(users.id, projects.userId))
    .leftJoin(totals, eq(totals.projectId, projects.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(...order);
}

export interface ProjectDetail extends ProjectSummary {
  description: string;
}

export async function getProject(
  db: Database,
  id: number,
  now: Date = new Date(),
): Promise<ProjectDetail | null> {
  const totals = totalsSubquery(db, now);
  const [row] = await db
    .select({ ...summaryColumns(totals), description: projects.description })
    .from(projects)
    .innerJoin(users, eq(users.id, projects.userId))
    .leftJoin(totals, eq(totals.projectId, projects.id))
    .where(eq(projects.id, id));
  return row ?? null;
}

export interface PledgeRow {
  id: number;
  amount: number;
  message: string | null;
  createdAt: Date;
  backerName: string;
}

export async function listPledges(
  db: Database,
  projectId: number,
  limit = 50,
): Promise<PledgeRow[]> {
  return db
    .select({
      id: pledges.id,
      amount: pledges.amount,
      message: pledges.message,
      createdAt: pledges.createdAt,
      backerName: users.name,
    })
    .from(pledges)
    .innerJoin(users, eq(users.id, pledges.userId))
    .where(eq(pledges.projectId, projectId))
    .orderBy(desc(pledges.createdAt), desc(pledges.id))
    .limit(limit);
}

export async function createProject(
  db: Database,
  userId: number,
  input: {
    name: string;
    tagline: string;
    description: string;
    category: Category;
    neededFunding: number;
    durationDays: number;
  },
  now: Date = new Date(),
): Promise<{ id: number }> {
  const [row] = await db
    .insert(projects)
    .values({
      name: input.name,
      tagline: input.tagline,
      description: input.description,
      category: input.category,
      neededFunding: input.neededFunding,
      dateCreated: now,
      deadline: new Date(now.getTime() + input.durationDays * DAY_MS),
      userId,
    })
    .returning({ id: projects.id });
  if (!row) throw new Error('Failed to create project');
  return row;
}

/** Only the creator can delete; returns false when nothing matched. */
export async function deleteProject(db: Database, id: number, userId: number): Promise<boolean> {
  const rows = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, userId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}

// --- Pledges ----------------------------------------------------------------

export type PledgeResult =
  | { ok: true; id: number }
  | { ok: false; reason: 'not-found' | 'closed' | 'own-project' };

/** Records a simulated pledge. No payment is taken: it's a promise in the database. */
export async function createPledge(
  db: Database,
  input: { projectId: number; userId: number; amount: number; message?: string | undefined },
  now: Date = new Date(),
): Promise<PledgeResult> {
  const [project] = await db
    .select({ userId: projects.userId, deadline: projects.deadline })
    .from(projects)
    .where(eq(projects.id, input.projectId));
  if (!project) return { ok: false, reason: 'not-found' };
  if (project.userId === input.userId) return { ok: false, reason: 'own-project' };
  if (project.deadline.getTime() <= now.getTime()) return { ok: false, reason: 'closed' };
  const [row] = await db
    .insert(pledges)
    .values({
      projectId: input.projectId,
      userId: input.userId,
      amount: input.amount,
      message: input.message ?? null,
      createdAt: now,
    })
    .returning({ id: pledges.id });
  if (!row) throw new Error('Failed to record pledge');
  return { ok: true, id: row.id };
}

// --- Stats + profile -------------------------------------------------------

export async function platformStats(db: Database, now: Date = new Date()) {
  const [projectCounts] = await db
    .select({
      total: count(),
      live: sql<number>`count(*) filter (where ${projects.deadline} > ${now.toISOString()}::timestamptz)`.mapWith(
        Number,
      ),
    })
    .from(projects);
  const [pledgeTotals] = await db
    .select({
      raised: sql<number>`coalesce(sum(${pledges.amount}), 0)`.mapWith(Number),
      pledges: count(),
      backers: countDistinct(pledges.userId),
    })
    .from(pledges);
  return {
    projects: projectCounts?.total ?? 0,
    live: projectCounts?.live ?? 0,
    raised: pledgeTotals?.raised ?? 0,
    pledges: pledgeTotals?.pledges ?? 0,
    backers: pledgeTotals?.backers ?? 0,
  };
}

export interface BackedRow {
  id: number;
  amount: number;
  createdAt: Date;
  projectId: number;
  projectName: string;
}

export async function getProfile(db: Database, userId: number, now: Date = new Date()) {
  const totals = totalsSubquery(db, now);
  const mine = await db
    .select(summaryColumns(totals))
    .from(projects)
    .innerJoin(users, eq(users.id, projects.userId))
    .leftJoin(totals, eq(totals.projectId, projects.id))
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.dateCreated), desc(projects.id));

  const backed: BackedRow[] = await db
    .select({
      id: pledges.id,
      amount: pledges.amount,
      createdAt: pledges.createdAt,
      projectId: projects.id,
      projectName: projects.name,
    })
    .from(pledges)
    .innerJoin(projects, eq(projects.id, pledges.projectId))
    .where(eq(pledges.userId, userId))
    .orderBy(desc(pledges.createdAt), desc(pledges.id));

  return {
    projects: mine,
    backed,
    stats: {
      launched: mine.length,
      raisedForYou: mine.reduce((total, p) => total + p.raised, 0),
      backedTotal: backed.reduce((total, p) => total + p.amount, 0),
      backedCount: new Set(backed.map((p) => p.projectId)).size,
    },
  };
}
