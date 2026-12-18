import type { SqlDriver } from './driver';

/**
 * Ordered schema migrations. Never edit a shipped migration: append a new one.
 * The applied version is stored in SQLite's PRAGMA user_version.
 */
export const MIGRATIONS: string[] = [
  // v1 — initial schema
  `
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS lesson_progress (
    lesson_id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('opened','completed')),
    opened_at INTEGER NOT NULL,
    completed_at INTEGER,
    best_score REAL,
    attempts INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS question_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    correct INTEGER NOT NULL,
    response TEXT,
    ms INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_attempts_question ON question_attempts(question_id);
  CREATE INDEX IF NOT EXISTS idx_attempts_subject ON question_attempts(subject_id);
  CREATE TABLE IF NOT EXISTS srs_cards (
    question_id TEXT PRIMARY KEY NOT NULL,
    lesson_id TEXT NOT NULL,
    ease REAL NOT NULL,
    interval_days REAL NOT NULL,
    repetitions INTEGER NOT NULL,
    due_at INTEGER NOT NULL,
    last_correct INTEGER NOT NULL,
    lapses INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_cards_due ON srs_cards(due_at);
  CREATE TABLE IF NOT EXISTS quiz_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mode TEXT NOT NULL,
    ref_id TEXT,
    total INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bookmarks (
    lesson_id TEXT PRIMARY KEY NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS activity (
    day TEXT NOT NULL,
    kind TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (day, kind)
  );
  CREATE TABLE IF NOT EXISTS gym_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT NOT NULL,
    total INTEGER NOT NULL,
    correct INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  `,
  // v2: Kai's Lab puzzle progress
  `
  CREATE TABLE IF NOT EXISTS lab_progress (
    puzzle_id TEXT PRIMARY KEY NOT NULL,
    solved INTEGER NOT NULL DEFAULT 0,
    hints_used INTEGER NOT NULL DEFAULT 0,
    attempts INTEGER NOT NULL DEFAULT 0,
    solved_at INTEGER
  );
  `,
  // v3: Explore articles (Wikipedia) cached for offline reading
  `
  CREATE TABLE IF NOT EXISTS explore_articles (
    title TEXT PRIMARY KEY NOT NULL,
    json TEXT NOT NULL,
    saved INTEGER NOT NULL DEFAULT 0,
    viewed_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_explore_viewed ON explore_articles(viewed_at);
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Tables included in backups, in restore order. */
export const USER_TABLES = [
  'settings',
  'lesson_progress',
  'question_attempts',
  'srs_cards',
  'quiz_sessions',
  'bookmarks',
  'activity',
  'gym_sessions',
  'lab_progress',
  'explore_articles',
] as const;

export async function migrate(db: SqlDriver): Promise<number> {
  await db.exec('PRAGMA journal_mode = WAL;').catch(() => undefined);
  const row = await db.first<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  if (version > SCHEMA_VERSION) {
    throw new Error(
      `Database schema v${version} is newer than this app (v${SCHEMA_VERSION}). Please update the app.`,
    );
  }
  while (version < SCHEMA_VERSION) {
    const sql = MIGRATIONS[version];
    await db.transaction(async () => {
      await db.exec(sql);
      await db.exec(`PRAGMA user_version = ${version + 1}`);
    });
    version++;
  }
  return version;
}
