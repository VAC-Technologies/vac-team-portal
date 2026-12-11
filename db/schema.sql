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

CREATE TABLE IF NOT EXISTS portal_projects (
  id UUID PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  title VARCHAR(140) NOT NULL,
  category VARCHAR(80) NOT NULL,
  summary TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Active',
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  tech_stack TEXT NOT NULL,
  repo_url TEXT NOT NULL DEFAULT '',
  live_url TEXT NOT NULL DEFAULT '',
  lead_id VARCHAR(64) NOT NULL,
  cover_theme VARCHAR(32) NOT NULL DEFAULT 'cobalt',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE TABLE IF NOT EXISTS portal_feed_posts (
  id UUID PRIMARY KEY,
  author_id VARCHAR(64) NOT NULL,
  tag VARCHAR(40) NOT NULL DEFAULT 'Sprint Update',
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_help_messages (
  id UUID PRIMARY KEY,
  sender_id VARCHAR(64) NOT NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
