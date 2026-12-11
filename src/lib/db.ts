import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { sanitizeUser } from "./auth";
import {
  buildSeedAttendanceData,
  buildSeedUsers,
  buildSeedWorkspaceData,
  getIstWorkDate,
  type SeedUserRecord,
} from "./seed-data";
import type {
  AttendanceRecord,
  PortalBootstrapPayload,
  PortalFeedPost,
  PortalHelpMessage,
  PortalProject,
  PortalTask,
  PublicUser,
  WebsiteLead,
} from "./types";

const LOCAL_STORE_DIR = path.join(process.cwd(), ".data");
const LOCAL_STORE_FILE = path.join(LOCAL_STORE_DIR, "portal.json");

interface LocalPortalStore {
  users: SeedUserRecord[];
  projects: PortalProject[];
  tasks: PortalTask[];
  feed: PortalFeedPost[];
  helpMessages: PortalHelpMessage[];
  attendance?: AttendanceRecord[];
}

declare global {
  var __vacPortalPool: Pool | undefined;
  var __vacPortalReady: Promise<void> | undefined;
}

export class PortalConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PortalConfigError";
  }
}

function getDatabaseUrl(): string | undefined {
  const url = process.env.DATABASE_URL?.trim();
  return url ? url : undefined;
}

function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
}

function getPool(): Pool {
  const connectionString = getDatabaseUrl();
  if (!connectionString) {
    throw new PortalConfigError(
      "DATABASE_URL is not configured. Connect a PostgreSQL database (Neon/Supabase) in your Vercel Environment Variables."
    );
  }
  if (!globalThis.__vacPortalPool) {
    const needsSsl =
      !/localhost|127\.0\.0\.1/i.test(connectionString) &&
      !/sslmode=disable/i.test(connectionString);

    globalThis.__vacPortalPool = new Pool({
      connectionString,
      max: 6,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 8_000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
  }
  return globalThis.__vacPortalPool;
}

async function ensurePostgresReady(): Promise<void> {
  if (!globalThis.__vacPortalReady) {
    const pool = getPool();
    globalThis.__vacPortalReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_users (
          id VARCHAR(64) PRIMARY KEY,
          name VARCHAR(120) NOT NULL,
          email VARCHAR(254) UNIQUE NOT NULL,
          role VARCHAR(64) NOT NULL,
          title VARCHAR(120) NOT NULL,
          initials VARCHAR(8) NOT NULL,
          password_hash TEXT NOT NULL,
          status_note VARCHAR(180) NOT NULL DEFAULT 'Available',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_projects (
          id UUID PRIMARY KEY,
          slug VARCHAR(80) UNIQUE NOT NULL,
          title VARCHAR(140) NOT NULL,
          category VARCHAR(80) NOT NULL,
          summary TEXT NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'Active',
          progress INTEGER NOT NULL DEFAULT 0,
          tech_stack TEXT NOT NULL,
          repo_url TEXT NOT NULL DEFAULT '',
          live_url TEXT NOT NULL DEFAULT '',
          lead_id VARCHAR(64) NOT NULL,
          cover_theme VARCHAR(32) NOT NULL DEFAULT 'cobalt',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_tasks (
          id UUID PRIMARY KEY,
          project_id UUID NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,
          title VARCHAR(180) NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          status VARCHAR(32) NOT NULL DEFAULT 'Backlog',
          priority VARCHAR(16) NOT NULL DEFAULT 'Medium',
          assignee_id VARCHAR(64) NOT NULL,
          due_date VARCHAR(32) NOT NULL DEFAULT '',
          created_by VARCHAR(64) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_feed_posts (
          id UUID PRIMARY KEY,
          author_id VARCHAR(64) NOT NULL,
          tag VARCHAR(40) NOT NULL DEFAULT 'Sprint Update',
          title VARCHAR(160) NOT NULL,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_help_messages (
          id UUID PRIMARY KEY,
          sender_id VARCHAR(64) NOT NULL,
          subject VARCHAR(160) NOT NULL,
          message TEXT NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'Open',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS portal_attendance (
          id UUID PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          work_date VARCHAR(16) NOT NULL,
          login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          logout_at TIMESTAMPTZ,
          duration_minutes INTEGER NOT NULL DEFAULT 0,
          status VARCHAR(24) NOT NULL DEFAULT 'Signed In',
          sessions_count INTEGER NOT NULL DEFAULT 1,
          UNIQUE (user_id, work_date)
        );
      `);

      // Seed users if empty
      const userCount = await pool.query<{ cnt: string }>(
        "SELECT COUNT(*)::text AS cnt FROM portal_users"
      );
      if (Number(userCount.rows[0]?.cnt || "0") === 0) {
        const users = buildSeedUsers();
        for (const u of users) {
          await pool.query(
            `INSERT INTO portal_users (id, name, email, role, title, initials, password_hash, status_note)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (id) DO NOTHING`,
            [u.id, u.name, u.email, u.role, u.title, u.initials, u.passwordHash, u.statusNote]
          );
        }
      }

      // Seed projects, tasks, and feed if projects table is empty
      const projCount = await pool.query<{ cnt: string }>(
        "SELECT COUNT(*)::text AS cnt FROM portal_projects"
      );
      if (Number(projCount.rows[0]?.cnt || "0") === 0) {
        const seed = buildSeedWorkspaceData();
        for (const p of seed.projects) {
          await pool.query(
            `INSERT INTO portal_projects (id, slug, title, category, summary, status, progress, tech_stack, repo_url, live_url, lead_id, cover_theme, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
             ON CONFLICT (slug) DO NOTHING`,
            [
              p.id,
              p.slug,
              p.title,
              p.category,
              p.summary,
              p.status,
              p.progress,
              JSON.stringify(p.techStack),
              p.repoUrl,
              p.liveUrl,
              p.leadId,
              p.coverTheme,
              p.updatedAt,
            ]
          );
        }
        for (const t of seed.tasks) {
          await pool.query(
            `INSERT INTO portal_tasks (id, project_id, title, description, status, priority, assignee_id, due_date, created_by, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [
              t.id,
              t.projectId,
              t.title,
              t.description,
              t.status,
              t.priority,
              t.assigneeId,
              t.dueDate,
              t.createdBy,
              t.createdAt,
              t.updatedAt,
            ]
          );
        }
        for (const f of seed.feed) {
          await pool.query(
            `INSERT INTO portal_feed_posts (id, author_id, tag, title, body, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [f.id, f.authorId, f.tag, f.title, f.body, f.createdAt]
          );
        }
      }

      // Seed historical daily attendance records if empty
      const attCount = await pool.query<{ cnt: string }>(
        "SELECT COUNT(*)::text AS cnt FROM portal_attendance"
      );
      if (Number(attCount.rows[0]?.cnt || "0") === 0) {
        for (const a of buildSeedAttendanceData()) {
          await pool.query(
            `INSERT INTO portal_attendance (id, user_id, work_date, login_at, logout_at, duration_minutes, status, sessions_count)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (user_id, work_date) DO NOTHING`,
            [
              a.id,
              a.userId,
              a.workDate,
              a.loginAt,
              a.logoutAt,
              a.durationMinutes,
              a.status,
              a.sessionsCount,
            ]
          );
        }
      }
    })().catch((err) => {
      globalThis.__vacPortalReady = undefined;
      throw err;
    });
  }

  await globalThis.__vacPortalReady;
}

async function readLocalStore(): Promise<LocalPortalStore> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_FILE, "utf8");
    const parsed = JSON.parse(raw) as LocalPortalStore;
    let dirty = false;

    if (!Array.isArray(parsed.attendance)) {
      parsed.attendance = buildSeedAttendanceData();
      dirty = true;
    }

    const legacyCategoryMap: Record<string, string> = {
      "Mobile Application": "Transportation Projects",
      "Automation & Backend": "Enterprise & Platforms",
      "Web & Lead Engine": "Enterprise & Platforms",
      "Marketing & BDE": "Enterprise & Platforms",
    };

    parsed.projects = parsed.projects.map((p) => {
      const mapped = legacyCategoryMap[p.category];
      if (mapped) {
        dirty = true;
        return { ...p, category: mapped };
      }
      return p;
    });

    const seed = buildSeedWorkspaceData();
    const existingSlugs = new Set(parsed.projects.map((p) => p.slug));
    for (const sp of seed.projects) {
      if (
        (sp.slug === "vac-edulearn-lms" || sp.slug === "cartpulse-commerce-engine") &&
        !existingSlugs.has(sp.slug)
      ) {
        parsed.projects.push(sp);
        dirty = true;
      }
    }

    if (dirty) {
      await writeLocalStore(parsed);
    }
    return parsed;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      const seed = buildSeedWorkspaceData();
      const initial: LocalPortalStore = {
        users: buildSeedUsers(),
        projects: seed.projects,
        tasks: seed.tasks,
        feed: seed.feed,
        helpMessages: seed.helpMessages,
        attendance: seed.attendance,
      };
      await writeLocalStore(initial);
      return initial;
    }
    throw err;
  }
}

async function writeLocalStore(store: LocalPortalStore): Promise<void> {
  await fs.mkdir(LOCAL_STORE_DIR, { recursive: true });
  await fs.writeFile(LOCAL_STORE_FILE, JSON.stringify(store, null, 2), "utf8");
}

function assertStorageMode(): "postgresql" | "local-dev-file" {
  if (getDatabaseUrl()) return "postgresql";
  if (isProductionRuntime()) {
    throw new PortalConfigError(
      "DATABASE_URL is not configured in production. Connect Neon/Supabase PostgreSQL in Vercel Environment Variables."
    );
  }
  return "local-dev-file";
}

export async function findUserByEmail(email: string): Promise<SeedUserRecord | null> {
  const mode = assertStorageMode();
  const normalized = email.trim().toLowerCase();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    return store.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query<{
    id: string;
    name: string;
    email: string;
    role: string;
    title: string;
    initials: string;
    password_hash: string;
    status_note: string;
  }>(
    `SELECT id, name, email, role, title, initials, password_hash, status_note
     FROM portal_users WHERE LOWER(email) = $1 LIMIT 1`,
    [normalized]
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as SeedUserRecord["role"],
    title: row.title,
    initials: row.initials,
    passwordHash: row.password_hash,
    statusNote: row.status_note,
  };
}

export async function findPublicUserById(userId: string): Promise<PublicUser | null> {
  const mode = assertStorageMode();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const u = store.users.find((item) => item.id === userId);
    return u ? sanitizeUser(u) : null;
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query<{
    id: string;
    name: string;
    email: string;
    role: string;
    title: string;
    initials: string;
    status_note: string;
  }>(
    `SELECT id, name, email, role, title, initials, status_note
     FROM portal_users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  const row = res.rows[0];
  if (!row) return null;
  return sanitizeUser({
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    title: row.title,
    initials: row.initials,
    statusNote: row.status_note,
  });
}

export async function getPortalBootstrap(currentUser: PublicUser): Promise<PortalBootstrapPayload> {
  await ensureTodayAttendanceOnAccess(currentUser.id);
  const mode = assertStorageMode();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    return {
      user: currentUser,
      users: store.users.map(sanitizeUser),
      projects: store.projects,
      tasks: store.tasks,
      feed: store.feed,
      helpMessages: store.helpMessages,
      attendance: [...(store.attendance ?? [])].sort((a, b) =>
        b.workDate.localeCompare(a.workDate)
      ),
      leads: [],
      storage: "local-dev-file",
    };
  }

  const pool = getPool();
  await ensurePostgresReady();

  const [usersRes, projRes, tasksRes, feedRes, helpRes, attRes] = await Promise.all([
    pool.query<{
      id: string;
      name: string;
      email: string;
      role: string;
      title: string;
      initials: string;
      status_note: string;
    }>(`SELECT id, name, email, role, title, initials, status_note FROM portal_users ORDER BY id`),
    pool.query<{
      id: string;
      slug: string;
      title: string;
      category: string;
      summary: string;
      status: string;
      progress: number;
      tech_stack: string;
      repo_url: string;
      live_url: string;
      lead_id: string;
      cover_theme: string;
      updated_at: Date;
    }>(`SELECT * FROM portal_projects ORDER BY updated_at DESC`),
    pool.query<{
      id: string;
      project_id: string;
      title: string;
      description: string;
      status: string;
      priority: string;
      assignee_id: string;
      due_date: string;
      created_by: string;
      created_at: Date;
      updated_at: Date;
    }>(`SELECT * FROM portal_tasks ORDER BY created_at DESC`),
    pool.query<{
      id: string;
      author_id: string;
      tag: string;
      title: string;
      body: string;
      created_at: Date;
    }>(`SELECT * FROM portal_feed_posts ORDER BY created_at DESC LIMIT 40`),
    pool.query<{
      id: string;
      sender_id: string;
      subject: string;
      message: string;
      status: string;
      created_at: Date;
    }>(`SELECT * FROM portal_help_messages ORDER BY created_at DESC LIMIT 20`),
    pool.query<{
      id: string;
      user_id: string;
      work_date: string;
      login_at: Date;
      logout_at: Date | null;
      duration_minutes: number;
      status: string;
      sessions_count: number;
    }>(`SELECT * FROM portal_attendance ORDER BY work_date DESC, login_at DESC LIMIT 120`),
  ]);

  // Also optionally load website inquiries if both apps share the same Neon/Postgres DB
  let leads: WebsiteLead[] = [];
  try {
    const leadsRes = await pool.query<{
      id: string;
      name: string;
      email: string;
      project_type: string;
      budget_timeline: string;
      details: string;
      status: string;
      created_at: Date;
    }>(
      `SELECT id, name, email, project_type, budget_timeline, details, status, created_at
       FROM project_inquiries ORDER BY created_at DESC LIMIT 30`
    );
    leads = leadsRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      projectType: r.project_type,
      budgetTimeline: r.budget_timeline,
      details: r.details,
      status: r.status,
      createdAt: r.created_at.toISOString(),
    }));
  } catch {
    // Table may not exist if Portal uses its own DB
    leads = [];
  }

  return {
    user: currentUser,
    users: usersRes.rows.map((r) =>
      sanitizeUser({
        id: r.id,
        name: r.name,
        email: r.email,
        role: r.role,
        title: r.title,
        initials: r.initials,
        statusNote: r.status_note,
      })
    ),
    projects: projRes.rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      summary: r.summary,
      status: r.status as PortalProject["status"],
      progress: r.progress,
      techStack: (() => {
        try {
          const parsed = JSON.parse(r.tech_stack);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })(),
      repoUrl: r.repo_url,
      liveUrl: r.live_url,
      leadId: r.lead_id,
      coverTheme: r.cover_theme as PortalProject["coverTheme"],
      updatedAt: r.updated_at.toISOString(),
    })),
    tasks: tasksRes.rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      title: r.title,
      description: r.description,
      status: r.status as PortalTask["status"],
      priority: r.priority as PortalTask["priority"],
      assigneeId: r.assignee_id,
      dueDate: r.due_date,
      createdBy: r.created_by,
      createdAt: r.created_at.toISOString(),
      updatedAt: r.updated_at.toISOString(),
    })),
    feed: feedRes.rows.map((r) => ({
      id: r.id,
      authorId: r.author_id,
      tag: r.tag as PortalFeedPost["tag"],
      title: r.title,
      body: r.body,
      createdAt: r.created_at.toISOString(),
    })),
    helpMessages: helpRes.rows.map((r) => ({
      id: r.id,
      senderId: r.sender_id,
      subject: r.subject,
      message: r.message,
      status: r.status,
      createdAt: r.created_at.toISOString(),
    })),
    attendance: attRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      workDate: r.work_date,
      loginAt: r.login_at.toISOString(),
      logoutAt: r.logout_at ? r.logout_at.toISOString() : null,
      durationMinutes: r.duration_minutes,
      status: r.status as AttendanceRecord["status"],
      sessionsCount: r.sessions_count,
    })),
    leads,
    storage: "postgresql",
  };
}

export async function createPortalProject(input: Omit<PortalProject, "id" | "slug" | "updatedAt">): Promise<PortalProject> {
  const mode = assertStorageMode();
  const id = randomUUID();
  const slug =
    input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) +
    "-" +
    id.slice(0, 6);
  const updatedAt = new Date().toISOString();
  const project: PortalProject = { ...input, id, slug, updatedAt };

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    store.projects.unshift(project);
    await writeLocalStore(store);
    return project;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `INSERT INTO portal_projects (id, slug, title, category, summary, status, progress, tech_stack, repo_url, live_url, lead_id, cover_theme, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      project.id,
      project.slug,
      project.title,
      project.category,
      project.summary,
      project.status,
      project.progress,
      JSON.stringify(project.techStack),
      project.repoUrl,
      project.liveUrl,
      project.leadId,
      project.coverTheme,
      project.updatedAt,
    ]
  );
  return project;
}

export async function updatePortalProject(
  id: string,
  patch: Partial<Pick<PortalProject, "status" | "progress" | "summary">>
): Promise<PortalProject | null> {
  const mode = assertStorageMode();
  const updatedAt = new Date().toISOString();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.projects[idx] = { ...store.projects[idx], ...patch, updatedAt };
    await writeLocalStore(store);
    return store.projects[idx];
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query<{
    id: string;
    slug: string;
    title: string;
    category: string;
    summary: string;
    status: string;
    progress: number;
    tech_stack: string;
    repo_url: string;
    live_url: string;
    lead_id: string;
    cover_theme: string;
    updated_at: Date;
  }>(
    `UPDATE portal_projects
     SET status = COALESCE($2, status),
         progress = COALESCE($3, progress),
         summary = COALESCE($4, summary),
         updated_at = $5
     WHERE id = $1
     RETURNING *`,
    [id, patch.status ?? null, patch.progress ?? null, patch.summary ?? null, updatedAt]
  );
  const r = res.rows[0];
  if (!r) return null;
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    category: r.category,
    summary: r.summary,
    status: r.status as PortalProject["status"],
    progress: r.progress,
    techStack: JSON.parse(r.tech_stack || "[]"),
    repoUrl: r.repo_url,
    liveUrl: r.live_url,
    leadId: r.lead_id,
    coverTheme: r.cover_theme as PortalProject["coverTheme"],
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function createPortalTask(
  input: Omit<PortalTask, "id" | "createdAt" | "updatedAt">
): Promise<PortalTask> {
  const mode = assertStorageMode();
  const now = new Date().toISOString();
  const task: PortalTask = {
    ...input,
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
  };

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    store.tasks.unshift(task);
    await writeLocalStore(store);
    return task;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `INSERT INTO portal_tasks (id, project_id, title, description, status, priority, assignee_id, due_date, created_by, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      task.id,
      task.projectId,
      task.title,
      task.description,
      task.status,
      task.priority,
      task.assigneeId,
      task.dueDate,
      task.createdBy,
      task.createdAt,
      task.updatedAt,
    ]
  );
  return task;
}

export async function updatePortalTask(
  id: string,
  patch: Partial<Pick<PortalTask, "status" | "priority" | "assigneeId">>
): Promise<PortalTask | null> {
  const mode = assertStorageMode();
  const updatedAt = new Date().toISOString();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const idx = store.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    store.tasks[idx] = { ...store.tasks[idx], ...patch, updatedAt };
    await writeLocalStore(store);
    return store.tasks[idx];
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query<{
    id: string;
    project_id: string;
    title: string;
    description: string;
    status: string;
    priority: string;
    assignee_id: string;
    due_date: string;
    created_by: string;
    created_at: Date;
    updated_at: Date;
  }>(
    `UPDATE portal_tasks
     SET status = COALESCE($2, status),
         priority = COALESCE($3, priority),
         assignee_id = COALESCE($4, assignee_id),
         updated_at = $5
     WHERE id = $1
     RETURNING *`,
    [id, patch.status ?? null, patch.priority ?? null, patch.assigneeId ?? null, updatedAt]
  );
  const r = res.rows[0];
  if (!r) return null;
  return {
    id: r.id,
    projectId: r.project_id,
    title: r.title,
    description: r.description,
    status: r.status as PortalTask["status"],
    priority: r.priority as PortalTask["priority"],
    assigneeId: r.assignee_id,
    dueDate: r.due_date,
    createdBy: r.created_by,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function deletePortalTask(id: string): Promise<boolean> {
  const mode = assertStorageMode();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const before = store.tasks.length;
    store.tasks = store.tasks.filter((t) => t.id !== id);
    if (store.tasks.length === before) return false;
    await writeLocalStore(store);
    return true;
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query(`DELETE FROM portal_tasks WHERE id = $1`, [id]);
  return (res.rowCount || 0) > 0;
}

export async function createPortalFeedPost(
  input: Omit<PortalFeedPost, "id" | "createdAt">
): Promise<PortalFeedPost> {
  const mode = assertStorageMode();
  const post: PortalFeedPost = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    store.feed.unshift(post);
    await writeLocalStore(store);
    return post;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `INSERT INTO portal_feed_posts (id, author_id, tag, title, body, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [post.id, post.authorId, post.tag, post.title, post.body, post.createdAt]
  );
  return post;
}

export async function createPortalHelpMessage(
  input: Omit<PortalHelpMessage, "id" | "status" | "createdAt">
): Promise<PortalHelpMessage> {
  const mode = assertStorageMode();
  const msg: PortalHelpMessage = {
    ...input,
    id: randomUUID(),
    status: "Open",
    createdAt: new Date().toISOString(),
  };

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    store.helpMessages.unshift(msg);
    await writeLocalStore(store);
    return msg;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `INSERT INTO portal_help_messages (id, sender_id, subject, message, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [msg.id, msg.senderId, msg.subject, msg.message, msg.status, msg.createdAt]
  );
  return msg;
}

export async function updateUserStatusNote(
  userId: string,
  statusNote: string
): Promise<PublicUser | null> {
  const mode = assertStorageMode();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], statusNote };
    await writeLocalStore(store);
    return sanitizeUser(store.users[idx]);
  }

  const pool = getPool();
  await ensurePostgresReady();
  const res = await pool.query<{
    id: string;
    name: string;
    email: string;
    role: string;
    title: string;
    initials: string;
    status_note: string;
  }>(
    `UPDATE portal_users SET status_note = $2 WHERE id = $1
     RETURNING id, name, email, role, title, initials, status_note`,
    [userId, statusNote]
  );
  const r = res.rows[0];
  if (!r) return null;
  return sanitizeUser({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    title: r.title,
    initials: r.initials,
    statusNote: r.status_note,
  });
}

export async function checkPortalHealth(): Promise<{ storage: string }> {
  const mode = assertStorageMode();
  if (mode === "local-dev-file") {
    await readLocalStore();
    return { storage: "local-dev-file" };
  }
  const pool = getPool();
  await ensurePostgresReady();
  await pool.query("SELECT 1");
  return { storage: "postgresql" };
}

export async function recordAttendanceLogin(userId: string): Promise<AttendanceRecord> {
  const mode = assertStorageMode();
  const nowIso = new Date().toISOString();
  const workDate = getIstWorkDate();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const list = store.attendance ?? [];
    const idx = list.findIndex(
      (a) => a.userId === userId && a.workDate === workDate
    );
    if (idx === -1) {
      const rec: AttendanceRecord = {
        id: randomUUID(),
        userId,
        workDate,
        loginAt: nowIso,
        logoutAt: null,
        durationMinutes: 0,
        status: "Signed In",
        sessionsCount: 1,
      };
      list.unshift(rec);
      store.attendance = list;
      await writeLocalStore(store);
      return rec;
    }
    const existing = list[idx];
    const updated: AttendanceRecord = {
      ...existing,
      logoutAt: null,
      status: "Signed In",
      sessionsCount: existing.sessionsCount + 1,
    };
    list[idx] = updated;
    store.attendance = list;
    await writeLocalStore(store);
    return updated;
  }

  const pool = getPool();
  await ensurePostgresReady();
  const id = randomUUID();
  const res = await pool.query<{
    id: string;
    user_id: string;
    work_date: string;
    login_at: Date;
    logout_at: Date | null;
    duration_minutes: number;
    status: string;
    sessions_count: number;
  }>(
    `INSERT INTO portal_attendance (id, user_id, work_date, login_at, logout_at, duration_minutes, status, sessions_count)
     VALUES ($1, $2, $3, $4, NULL, 0, 'Signed In', 1)
     ON CONFLICT (user_id, work_date)
     DO UPDATE SET
       logout_at = NULL,
       status = 'Signed In',
       sessions_count = portal_attendance.sessions_count + 1
     RETURNING *`,
    [id, userId, workDate, nowIso]
  );
  const r = res.rows[0];
  return {
    id: r.id,
    userId: r.user_id,
    workDate: r.work_date,
    loginAt: r.login_at.toISOString(),
    logoutAt: r.logout_at ? r.logout_at.toISOString() : null,
    durationMinutes: r.duration_minutes,
    status: r.status as AttendanceRecord["status"],
    sessionsCount: r.sessions_count,
  };
}

export async function ensureTodayAttendanceOnAccess(userId: string): Promise<void> {
  const mode = assertStorageMode();
  const nowIso = new Date().toISOString();
  const workDate = getIstWorkDate();

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const list = store.attendance ?? [];
    const existing = list.find(
      (a) => a.userId === userId && a.workDate === workDate
    );
    if (!existing) {
      list.unshift({
        id: randomUUID(),
        userId,
        workDate,
        loginAt: nowIso,
        logoutAt: null,
        durationMinutes: 0,
        status: "Signed In",
        sessionsCount: 1,
      });
      store.attendance = list;
      await writeLocalStore(store);
    }
    return;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `INSERT INTO portal_attendance (id, user_id, work_date, login_at, logout_at, duration_minutes, status, sessions_count)
     VALUES ($1, $2, $3, $4, NULL, 0, 'Signed In', 1)
     ON CONFLICT (user_id, work_date) DO NOTHING`,
    [randomUUID(), userId, workDate, nowIso]
  );
}

export async function recordAttendanceLogout(userId: string): Promise<void> {
  const mode = assertStorageMode();
  const now = new Date();
  const nowIso = now.toISOString();
  const workDate = getIstWorkDate(now);

  if (mode === "local-dev-file") {
    const store = await readLocalStore();
    const list = store.attendance ?? [];
    const idx = list.findIndex(
      (a) => a.userId === userId && a.workDate === workDate
    );
    if (idx !== -1) {
      const existing = list[idx];
      const elapsedMins = Math.max(
        1,
        Math.round((now.getTime() - new Date(existing.loginAt).getTime()) / 60_000)
      );
      list[idx] = {
        ...existing,
        logoutAt: nowIso,
        durationMinutes: Math.max(existing.durationMinutes, elapsedMins),
        status: "Logged Out",
      };
      store.attendance = list;
      await writeLocalStore(store);
    }
    return;
  }

  const pool = getPool();
  await ensurePostgresReady();
  await pool.query(
    `UPDATE portal_attendance
     SET logout_at = $3,
         status = 'Logged Out',
         duration_minutes = GREATEST(duration_minutes, GREATEST(1, FLOOR(EXTRACT(EPOCH FROM ($3::timestamptz - login_at)) / 60)::int))
     WHERE user_id = $1 AND work_date = $2`,
    [userId, workDate, nowIso]
  );
}
