import type { SqlDriver, SqlValue } from './driver';
import { USER_TABLES, SCHEMA_VERSION } from './migrations';
import type { LessonProgress, SubjectStats } from '../engine/progress';
import { dayKey } from '../engine/progress';
import { type Card, newCard, qualityFor, review } from '../engine/srs';

export interface Settings {
  themeMode: 'system' | 'light' | 'dark';
  textScale: number; // 0.9 – 1.4
  showStreak: boolean;
  dailyLessonGoal: number;
  dailyQuestionGoal: number;
  reduceMotion: boolean;
  /** Kai's voice in reels. */
  voiceOn: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  themeMode: 'system',
  textScale: 1,
  showStreak: true,
  dailyLessonGoal: 1,
  dailyQuestionGoal: 10,
  reduceMotion: false,
  voiceOn: true,
};

export type ActivityKind = 'lesson' | 'question' | 'gym';

export interface AnswerInput {
  questionId: string;
  lessonId: string;
  subjectId: string;
  correct: boolean;
  response: string;
  ms: number;
  /** Generated questions are not scheduled for spaced repetition (they can't be looked up again). */
  trackCard?: boolean;
}

export interface LabProgress {
  puzzleId: string;
  solved: boolean;
  hintsUsed: number;
  attempts: number;
  solvedAt: number | null;
}

export interface QuizSessionRow {
  id: number;
  mode: string;
  refId: string | null;
  total: number;
  correct: number;
  ms: number;
  createdAt: number;
}

export interface MistakeRow {
  questionId: string;
  lessonId: string;
  lapses: number;
  updatedAt: number;
}

export interface BackupFile {
  app: 'spark';
  kind: 'backup';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, Record<string, SqlValue>[]>;
}

/**
 * All reads and writes of learner data. Everything stays on the device.
 */
export class Repository {
  constructor(private db: SqlDriver, private clock: () => number = Date.now) {}

  // ───────── Settings ─────────
  async getSettings(): Promise<Settings> {
    const rows = await this.db.all<{ key: string; value: string }>('SELECT key, value FROM settings');
    const out: Settings = { ...DEFAULT_SETTINGS };
    for (const r of rows) {
      if (r.key in out) {
        try {
          (out as unknown as Record<string, unknown>)[r.key] = JSON.parse(r.value);
        } catch {
          /* ignore malformed value; keep default */
        }
      }
    }
    return out;
  }

  async setSetting<K extends keyof Settings>(key: K, value: Settings[K]): Promise<void> {
    await this.db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, JSON.stringify(value)],
    );
  }

  // ───────── Activity / streaks ─────────
  async bumpActivity(kind: ActivityKind, by = 1): Promise<void> {
    await this.db.run(
      `INSERT INTO activity (day, kind, count) VALUES (?, ?, ?)
       ON CONFLICT(day, kind) DO UPDATE SET count = count + excluded.count`,
      [dayKey(this.clock()), kind, by],
    );
  }

  async activityFor(day: string): Promise<Record<ActivityKind, number>> {
    const rows = await this.db.all<{ kind: ActivityKind; count: number }>(
      'SELECT kind, count FROM activity WHERE day = ?',
      [day],
    );
    const out: Record<ActivityKind, number> = { lesson: 0, question: 0, gym: 0 };
    for (const r of rows) out[r.kind] = r.count;
    return out;
  }

  async activeDays(): Promise<string[]> {
    const rows = await this.db.all<{ day: string }>(
      'SELECT day FROM activity WHERE count > 0 GROUP BY day ORDER BY day',
    );
    return rows.map((r) => r.day);
  }

  // ───────── Lesson progress ─────────
  async markOpened(lessonId: string): Promise<void> {
    const now = this.clock();
    await this.db.run(
      `INSERT INTO lesson_progress (lesson_id, status, opened_at, attempts, updated_at)
       VALUES (?, 'opened', ?, 0, ?)
       ON CONFLICT(lesson_id) DO UPDATE SET updated_at = excluded.updated_at`,
      [lessonId, now, now],
    );
  }

  /** Returns true if the lesson was newly completed by this call. */
  async markCompleted(lessonId: string): Promise<boolean> {
    const now = this.clock();
    const existing = await this.getProgress(lessonId);
    if (existing?.status === 'completed') return false;
    await this.db.run(
      `INSERT INTO lesson_progress (lesson_id, status, opened_at, completed_at, attempts, updated_at)
       VALUES (?, 'completed', ?, ?, 0, ?)
       ON CONFLICT(lesson_id) DO UPDATE SET status = 'completed', completed_at = excluded.completed_at,
         updated_at = excluded.updated_at`,
      [lessonId, now, now, now],
    );
    await this.bumpActivity('lesson');
    return true;
  }

  async getProgress(lessonId: string): Promise<LessonProgress | null> {
    const r = await this.db.first<ProgressRow>('SELECT * FROM lesson_progress WHERE lesson_id = ?', [lessonId]);
    return r ? toProgress(r) : null;
  }

  async allProgress(): Promise<Map<string, LessonProgress>> {
    const rows = await this.db.all<ProgressRow>('SELECT * FROM lesson_progress');
    return new Map(rows.map((r) => [r.lesson_id, toProgress(r)]));
  }

  async recentlyCompleted(limit = 5): Promise<LessonProgress[]> {
    const rows = await this.db.all<ProgressRow>(
      `SELECT * FROM lesson_progress WHERE status = 'completed' ORDER BY completed_at DESC LIMIT ?`,
      [limit],
    );
    return rows.map(toProgress);
  }

  // ───────── Answers, quizzes and spaced repetition ─────────
  /** Records one answer, updates the question's spaced-repetition card and today's activity. */
  async recordAnswer(a: AnswerInput): Promise<Card> {
    const now = this.clock();
    let card: Card = newCard(a.questionId, a.lessonId, now);
    await this.db.transaction(async () => {
      await this.db.run(
        `INSERT INTO question_attempts (question_id, lesson_id, subject_id, correct, response, ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [a.questionId, a.lessonId, a.subjectId, a.correct ? 1 : 0, a.response, Math.round(a.ms), now],
      );
      if (a.trackCard === false) {
        await this.bumpActivity('question');
        return;
      }
      const existing = await this.getCard(a.questionId);
      card = review(existing ?? newCard(a.questionId, a.lessonId, now), qualityFor(a.correct, a.ms), now);
      await this.db.run(
        `INSERT INTO srs_cards (question_id, lesson_id, ease, interval_days, repetitions, due_at, last_correct, lapses, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(question_id) DO UPDATE SET ease = excluded.ease, interval_days = excluded.interval_days,
           repetitions = excluded.repetitions, due_at = excluded.due_at, last_correct = excluded.last_correct,
           lapses = excluded.lapses, updated_at = excluded.updated_at`,
        [card.questionId, card.lessonId, card.ease, card.intervalDays, card.repetitions, card.dueAt,
          card.lastCorrect ? 1 : 0, card.lapses, now],
      );
      await this.bumpActivity('question');
    });
    return card;
  }

  async getCard(questionId: string): Promise<Card | null> {
    const r = await this.db.first<CardRow>('SELECT * FROM srs_cards WHERE question_id = ?', [questionId]);
    return r ? toCard(r) : null;
  }

  async dueCards(limit = 50): Promise<Card[]> {
    const rows = await this.db.all<CardRow>('SELECT * FROM srs_cards WHERE due_at <= ? ORDER BY due_at LIMIT ?', [
      this.clock(),
      limit,
    ]);
    return rows.map(toCard);
  }

  async dueCount(): Promise<number> {
    const r = await this.db.first<{ n: number }>('SELECT COUNT(*) AS n FROM srs_cards WHERE due_at <= ?', [
      this.clock(),
    ]);
    return r?.n ?? 0;
  }

  async nextDueAt(): Promise<number | null> {
    const r = await this.db.first<{ t: number | null }>('SELECT MIN(due_at) AS t FROM srs_cards');
    return r?.t ?? null;
  }

  /** Lessons to bring back in the reels feed: due reviews first, then recent mistakes. */
  async reviewLessons(): Promise<string[]> {
    const due = await this.dueCards(30);
    const wrong = await this.mistakes(30);
    return [...new Set([...due.map((c) => c.lessonId), ...wrong.map((m) => m.lessonId)])];
  }

  /** Questions whose most recent answer was wrong. */
  async mistakes(limit = 100): Promise<MistakeRow[]> {
    const rows = await this.db.all<{ question_id: string; lesson_id: string; lapses: number; updated_at: number }>(
      'SELECT question_id, lesson_id, lapses, updated_at FROM srs_cards WHERE last_correct = 0 ORDER BY updated_at DESC LIMIT ?',
      [limit],
    );
    return rows.map((r) => ({ questionId: r.question_id, lessonId: r.lesson_id, lapses: r.lapses, updatedAt: r.updated_at }));
  }

  async recordQuizSession(mode: string, refId: string | null, total: number, correct: number, ms: number) {
    await this.db.run(
      'INSERT INTO quiz_sessions (mode, ref_id, total, correct, ms, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [mode, refId, total, correct, Math.round(ms), this.clock()],
    );
    if (mode === 'lesson' && refId && total > 0) {
      const score = correct / total;
      const now = this.clock();
      await this.db.run(
        `INSERT INTO lesson_progress (lesson_id, status, opened_at, best_score, attempts, updated_at)
         VALUES (?, 'opened', ?, ?, 1, ?)
         ON CONFLICT(lesson_id) DO UPDATE SET
           best_score = MAX(COALESCE(best_score, 0), excluded.best_score),
           attempts = attempts + 1,
           updated_at = excluded.updated_at`,
        [refId, now, score, now],
      );
    }
  }

  async recentSessions(limit = 10): Promise<QuizSessionRow[]> {
    const rows = await this.db.all<{
      id: number; mode: string; ref_id: string | null; total: number; correct: number; ms: number; created_at: number;
    }>('SELECT * FROM quiz_sessions ORDER BY created_at DESC, id DESC LIMIT ?', [limit]);
    return rows.map((r) => ({
      id: r.id, mode: r.mode, refId: r.ref_id, total: r.total, correct: r.correct, ms: r.ms, createdAt: r.created_at,
    }));
  }

  async subjectStats(): Promise<SubjectStats[]> {
    const rows = await this.db.all<{ subject_id: string; answered: number; correct: number }>(
      'SELECT subject_id, COUNT(*) AS answered, SUM(correct) AS correct FROM question_attempts GROUP BY subject_id',
    );
    return rows.map((r) => ({ subjectId: r.subject_id, answered: r.answered, correct: r.correct ?? 0 }));
  }

  async totals(): Promise<{ answered: number; correct: number; avgMs: number }> {
    const r = await this.db.first<{ answered: number; correct: number | null; avg_ms: number | null }>(
      'SELECT COUNT(*) AS answered, SUM(correct) AS correct, AVG(ms) AS avg_ms FROM question_attempts',
    );
    return { answered: r?.answered ?? 0, correct: r?.correct ?? 0, avgMs: Math.round(r?.avg_ms ?? 0) };
  }

  // ───────── Brain Gym ─────────
  async recordGym(kind: string, total: number, correct: number, ms: number) {
    await this.db.run('INSERT INTO gym_sessions (kind, total, correct, ms, created_at) VALUES (?, ?, ?, ?, ?)', [
      kind, total, correct, Math.round(ms), this.clock(),
    ]);
    await this.bumpActivity('gym');
  }

  async gymHistory(limit = 10) {
    return this.db.all<{ id: number; kind: string; total: number; correct: number; ms: number; created_at: number }>(
      'SELECT * FROM gym_sessions ORDER BY created_at DESC, id DESC LIMIT ?',
      [limit],
    );
  }

  // ───────── Kai's Lab ─────────
  async labProgress(): Promise<Map<string, LabProgress>> {
    const rows = await this.db.all<{ puzzle_id: string; solved: number; hints_used: number; attempts: number; solved_at: number | null }>(
      'SELECT * FROM lab_progress',
    );
    return new Map(rows.map((r) => [r.puzzle_id, { puzzleId: r.puzzle_id, solved: r.solved === 1, hintsUsed: r.hints_used, attempts: r.attempts, solvedAt: r.solved_at }]));
  }

  /** Records an attempt. Hints used only ever increase; a solved puzzle stays solved. */
  async recordLabAttempt(puzzleId: string, correct: boolean, hintsUsed: number): Promise<void> {
    const now = this.clock();
    await this.db.run(
      `INSERT INTO lab_progress (puzzle_id, solved, hints_used, attempts, solved_at) VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(puzzle_id) DO UPDATE SET
         solved = MAX(solved, excluded.solved),
         hints_used = MAX(hints_used, excluded.hints_used),
         attempts = attempts + 1,
         solved_at = COALESCE(solved_at, excluded.solved_at)`,
      [puzzleId, correct ? 1 : 0, hintsUsed, correct ? now : null],
    );
    if (correct) await this.bumpActivity('gym');
  }

  async bestGym(kind: string): Promise<{ best: number; plays: number }> {
    const r = await this.db.first<{ best: number | null; plays: number }>(
      'SELECT MAX(correct) AS best, COUNT(*) AS plays FROM gym_sessions WHERE kind = ?',
      [kind],
    );
    return { best: r?.best ?? 0, plays: r?.plays ?? 0 };
  }

  // ───────── Bookmarks ─────────
  async isBookmarked(lessonId: string): Promise<boolean> {
    return !!(await this.db.first('SELECT 1 AS x FROM bookmarks WHERE lesson_id = ?', [lessonId]));
  }

  /** Returns the new bookmarked state. */
  async toggleBookmark(lessonId: string): Promise<boolean> {
    if (await this.isBookmarked(lessonId)) {
      await this.db.run('DELETE FROM bookmarks WHERE lesson_id = ?', [lessonId]);
      return false;
    }
    await this.db.run('INSERT INTO bookmarks (lesson_id, created_at) VALUES (?, ?)', [lessonId, this.clock()]);
    return true;
  }

  async bookmarks(): Promise<string[]> {
    const rows = await this.db.all<{ lesson_id: string }>('SELECT lesson_id FROM bookmarks ORDER BY created_at DESC');
    return rows.map((r) => r.lesson_id);
  }

  // ───────── Explore (Wikipedia articles kept for offline reading) ─────────
  /** Remembers an article you opened. Keeps every saved one plus the 30 most recent others. */
  async cacheArticle(title: string, json: string): Promise<void> {
    const now = this.clock();
    await this.db.run(
      `INSERT INTO explore_articles (title, json, saved, viewed_at) VALUES (?, ?, 0, ?)
       ON CONFLICT(title) DO UPDATE SET json = excluded.json, viewed_at = excluded.viewed_at`,
      [title, json, now],
    );
    await this.db.run(
      `DELETE FROM explore_articles WHERE saved = 0 AND title NOT IN
        (SELECT title FROM explore_articles WHERE saved = 0 ORDER BY viewed_at DESC LIMIT 30)`,
    );
  }

  async cachedArticle(title: string): Promise<{ json: string; saved: boolean } | null> {
    const r = await this.db.first<{ json: string; saved: number }>('SELECT json, saved FROM explore_articles WHERE title = ?', [title]);
    return r ? { json: r.json, saved: r.saved === 1 } : null;
  }

  async setArticleSaved(title: string, saved: boolean): Promise<void> {
    await this.db.run('UPDATE explore_articles SET saved = ? WHERE title = ?', [saved ? 1 : 0, title]);
  }

  async exploreHistory(limit = 30): Promise<{ title: string; saved: boolean; viewedAt: number }[]> {
    const rows = await this.db.all<{ title: string; saved: number; viewed_at: number }>(
      'SELECT title, saved, viewed_at FROM explore_articles ORDER BY saved DESC, viewed_at DESC LIMIT ?',
      [limit],
    );
    return rows.map((r) => ({ title: r.title, saved: r.saved === 1, viewedAt: r.viewed_at }));
  }

  // ───────── Backup, restore and reset ─────────
  async exportBackup(): Promise<BackupFile> {
    const tables: BackupFile['tables'] = {};
    for (const t of USER_TABLES) tables[t] = await this.db.all<Record<string, SqlValue>>(`SELECT * FROM ${t}`);
    return {
      app: 'spark',
      kind: 'backup',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date(this.clock()).toISOString(),
      tables,
    };
  }

  /** Replaces all learner data with the backup's contents, atomically. */
  async importBackup(data: unknown): Promise<{ rows: number }> {
    const backup = parseBackup(data);
    let rows = 0;
    await this.db.transaction(async () => {
      for (const t of USER_TABLES) await this.db.run(`DELETE FROM ${t}`);
      for (const t of USER_TABLES) {
        const columns = await this.columnsOf(t);
        for (const row of backup.tables[t] ?? []) {
          const keys = Object.keys(row).filter((k) => columns.has(k));
          if (keys.length === 0) continue;
          await this.db.run(
            `INSERT INTO ${t} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
            keys.map((k) => row[k] as SqlValue),
          );
          rows++;
        }
      }
    });
    return { rows };
  }

  async resetAll(): Promise<void> {
    await this.db.transaction(async () => {
      for (const t of USER_TABLES) if (t !== 'settings') await this.db.run(`DELETE FROM ${t}`);
    });
  }

  private async columnsOf(table: string): Promise<Set<string>> {
    const cols = await this.db.all<{ name: string }>(`PRAGMA table_info(${table})`);
    return new Set(cols.map((c) => c.name));
  }
}

export function parseBackup(data: unknown): BackupFile {
  if (!data || typeof data !== 'object') throw new Error('This file is not a Spark backup.');
  const b = data as Partial<BackupFile>;
  if (b.app !== 'spark' || b.kind !== 'backup' || typeof b.tables !== 'object' || !b.tables) {
    throw new Error('This file is not a Spark backup.');
  }
  if (typeof b.schemaVersion !== 'number' || b.schemaVersion > SCHEMA_VERSION) {
    throw new Error('This backup was made by a newer version of the app. Please update first.');
  }
  for (const [t, rows] of Object.entries(b.tables)) {
    if (!(USER_TABLES as readonly string[]).includes(t)) continue;
    if (!Array.isArray(rows)) throw new Error(`Backup table "${t}" is malformed.`);
    for (const r of rows) {
      if (!r || typeof r !== 'object') throw new Error(`Backup table "${t}" contains an invalid row.`);
      for (const v of Object.values(r)) {
        if (v !== null && typeof v !== 'string' && typeof v !== 'number') {
          throw new Error(`Backup table "${t}" contains an invalid value.`);
        }
      }
    }
  }
  return b as BackupFile;
}

interface ProgressRow {
  lesson_id: string;
  status: 'opened' | 'completed';
  opened_at: number;
  completed_at: number | null;
  best_score: number | null;
  attempts: number;
  updated_at: number;
}

function toProgress(r: ProgressRow): LessonProgress {
  return {
    lessonId: r.lesson_id,
    status: r.status,
    openedAt: r.opened_at,
    completedAt: r.completed_at,
    bestScore: r.best_score,
    attempts: r.attempts,
    updatedAt: r.updated_at,
  };
}

interface CardRow {
  question_id: string;
  lesson_id: string;
  ease: number;
  interval_days: number;
  repetitions: number;
  due_at: number;
  last_correct: number;
  lapses: number;
}

function toCard(r: CardRow): Card {
  return {
    questionId: r.question_id,
    lessonId: r.lesson_id,
    ease: r.ease,
    intervalDays: r.interval_days,
    repetitions: r.repetitions,
    dueAt: r.due_at,
    lastCorrect: r.last_correct === 1,
    lapses: r.lapses,
  };
}
