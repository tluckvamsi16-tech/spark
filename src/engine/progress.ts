import type { Lesson } from '../content/types';
import type { Library } from '../content/library';

export type LessonStatus = 'opened' | 'completed';

export interface LessonProgress {
  lessonId: string;
  status: LessonStatus;
  openedAt: number;
  completedAt: number | null;
  /** Best quiz score for this lesson, 0..1, or null if never quizzed. */
  bestScore: number | null;
  attempts: number;
  updatedAt: number;
}

export interface SubjectStats {
  subjectId: string;
  answered: number;
  correct: number;
}

export const MASTERY_THRESHOLD = 0.8;
export const WEAK_ACCURACY = 0.7;
export const WEAK_MIN_ANSWERS = 5;

/**
 * Mastery of a single lesson, 0..1:
 *  - not opened: 0      - opened only: 0.1
 *  - completed reading: 0.5, rising to 1.0 with the best quiz score
 *  - quizzed without finishing the reading: half the quiz score
 */
export function lessonMastery(p: LessonProgress | undefined): number {
  if (!p) return 0;
  const best = p.bestScore ?? 0;
  if (p.status === 'completed') return 0.5 + 0.5 * best;
  if (p.bestScore !== null) return Math.max(0.1, 0.5 * best);
  return 0.1;
}

export function isMastered(p: LessonProgress | undefined): boolean {
  return !!p && p.status === 'completed' && (p.bestScore ?? 0) >= MASTERY_THRESHOLD;
}

export function subjectMastery(lessons: Lesson[], progress: Map<string, LessonProgress>): number {
  if (lessons.length === 0) return 0;
  return lessons.reduce((s, l) => s + lessonMastery(progress.get(l.id)), 0) / lessons.length;
}

export function weakSubjects(stats: SubjectStats[]): SubjectStats[] {
  return stats
    .filter((s) => s.answered >= WEAK_MIN_ANSWERS && s.correct / s.answered < WEAK_ACCURACY)
    .sort((a, b) => a.correct / a.answered - b.correct / b.answered);
}

const LEVEL_ORDER = { foundation: 0, intermediate: 1, advanced: 2 } as const;

/**
 * Recommends what to learn next:
 *  1. lessons already started but not finished (most recent first);
 *  2. unstarted lessons whose prerequisites are complete, preferring weak
 *     subjects, then easier levels.
 */
export function recommend(
  lib: Library,
  progress: Map<string, LessonProgress>,
  weakSubjectIds: string[],
  limit = 5,
): Lesson[] {
  const inProgress = lib.lessons
    .filter((l) => progress.get(l.id)?.status === 'opened')
    .sort((a, b) => progress.get(b.id)!.updatedAt - progress.get(a.id)!.updatedAt);

  const weak = new Set(weakSubjectIds);
  const ready = lib.lessons
    .filter((l) => !progress.has(l.id))
    .filter((l) => lib.prerequisites(l.id).every((p) => progress.get(p.id)?.status === 'completed'))
    .map((l, i) => ({ l, i }))
    .sort(
      (a, b) =>
        Number(weak.has(b.l.subjectId)) - Number(weak.has(a.l.subjectId)) ||
        LEVEL_ORDER[a.l.level] - LEVEL_ORDER[b.l.level] ||
        a.i - b.i,
    )
    .map((x) => x.l);

  return [...inProgress, ...ready].slice(0, limit);
}

/** Simple 32-bit string hash (FNV-1a). */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * "Learn something fascinating today": a stable pick for the day, preferring
 * lessons the learner has not completed. Changes at local midnight.
 */
export function dailyPick(lib: Library, progress: Map<string, LessonProgress>, dayKey: string): Lesson | undefined {
  const pool = lib.lessons.filter((l) => progress.get(l.id)?.status !== 'completed');
  const list = pool.length > 0 ? pool : lib.lessons;
  if (list.length === 0) return undefined;
  return list[hash(dayKey) % list.length];
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  // Noon avoids daylight-saving edge cases.
  return dayKey(new Date(y, m - 1, d, 12).getTime() - 24 * 60 * 60 * 1000);
}

/**
 * Consecutive active days ending today. If today has no activity yet, a
 * streak that ended yesterday is still alive.
 */
export function currentStreak(activeDays: Iterable<string>, today: string): number {
  const set = new Set(activeDays);
  let cursor = set.has(today) ? today : previousDay(today);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = previousDay(cursor);
  }
  return n;
}
