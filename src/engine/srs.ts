/**
 * Spaced repetition based on the SuperMemo-2 (SM-2) algorithm, published by
 * Piotr Woźniak in 1987. Each question the learner answers becomes a card.
 *
 * Changes from textbook SM-2, kept deliberately small:
 *  - A wrong answer returns the card after RELEARN_MINUTES, rather than the
 *    next day, so mistakes are revisited in the same study session.
 *  - Quality is derived from correctness and response time, because learners
 *    are not asked to grade themselves.
 */

export interface Card {
  questionId: string;
  lessonId: string;
  ease: number; // easiness factor, >= 1.3
  intervalDays: number;
  repetitions: number;
  dueAt: number; // epoch ms
  lastCorrect: boolean;
  lapses: number;
}

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_EASE = 1.3;
export const START_EASE = 2.5;
export const RELEARN_MINUTES = 10;
export const FAST_ANSWER_MS = 15_000;

/** Maps an answer to SM-2 quality (0–5). */
export function qualityFor(correct: boolean, ms: number): number {
  if (!correct) return 1;
  return ms > 0 && ms <= FAST_ANSWER_MS ? 5 : 4;
}

export function newCard(questionId: string, lessonId: string, now: number): Card {
  return {
    questionId,
    lessonId,
    ease: START_EASE,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    lastCorrect: false,
    lapses: 0,
  };
}

export function nextEase(ease: number, quality: number): number {
  const q = Math.max(0, Math.min(5, quality));
  const e = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  return Math.max(MIN_EASE, Math.round(e * 1000) / 1000);
}

export function review(card: Card, quality: number, now: number): Card {
  const ease = nextEase(card.ease, quality);
  if (quality < 3) {
    return {
      ...card,
      ease,
      repetitions: 0,
      intervalDays: 0,
      dueAt: now + RELEARN_MINUTES * 60 * 1000,
      lastCorrect: false,
      lapses: card.lapses + 1,
    };
  }
  const repetitions = card.repetitions + 1;
  let intervalDays: number;
  if (repetitions === 1) intervalDays = 1;
  else if (repetitions === 2) intervalDays = 6;
  else intervalDays = Math.round(card.intervalDays * ease * 10) / 10;
  return {
    ...card,
    ease,
    repetitions,
    intervalDays,
    dueAt: now + intervalDays * DAY_MS,
    lastCorrect: true,
  };
}

export function isDue(card: Card, now: number): boolean {
  return card.dueAt <= now;
}
