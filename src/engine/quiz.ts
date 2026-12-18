import type { Question } from '../content/types';

export type Response =
  | { type: 'mcq'; choice: number }
  | { type: 'numeric'; value: string }
  | { type: 'truefalse'; value: boolean };

/**
 * Parses a user-typed number. Accepts commas as thousands separators,
 * a leading minus or unicode minus, and simple fractions like "3/4".
 * Returns null when the input is not a number.
 */
export function parseNumber(input: string): number | null {
  const s = input.trim().replace(/−/g, '-').replace(/,/g, '').replace(/\s+/g, '');
  if (s === '') return null;
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (frac) {
    const d = parseFloat(frac[2]);
    if (d === 0) return null;
    return parseFloat(frac[1]) / d;
  }
  if (!/^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function isCorrect(question: Question, response: Response): boolean {
  switch (question.type) {
    case 'mcq':
      return response.type === 'mcq' && response.choice === question.answer;
    case 'truefalse':
      return response.type === 'truefalse' && response.value === question.answer;
    case 'numeric': {
      if (response.type !== 'numeric') return false;
      const n = parseNumber(response.value);
      if (n === null) return false;
      const tol = question.tolerance ?? 0;
      // Small epsilon absorbs floating-point noise for exact answers.
      return Math.abs(n - question.answer) <= tol + 1e-9;
    }
  }
}

export function describeAnswer(question: Question): string {
  switch (question.type) {
    case 'mcq':
      return question.options[question.answer];
    case 'truefalse':
      return question.answer ? 'True' : 'False';
    case 'numeric':
      return `${question.answer}${question.unit ? ' ' + question.unit : ''}`;
  }
}

export function describeResponse(question: Question, response: Response): string {
  if (response.type === 'mcq' && question.type === 'mcq') return question.options[response.choice] ?? '—';
  if (response.type === 'truefalse') return response.value ? 'True' : 'False';
  if (response.type === 'numeric') return response.value;
  return '—';
}

export interface AnswerRecord {
  questionId: string;
  correct: boolean;
  ms: number;
}

export interface SessionScore {
  total: number;
  correct: number;
  /** 0..1 */
  accuracy: number;
  /** Percentage rounded to a whole number. */
  percent: number;
  totalMs: number;
  avgMs: number;
}

export function scoreSession(answers: AnswerRecord[]): SessionScore {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const totalMs = answers.reduce((s, a) => s + Math.max(0, a.ms), 0);
  const accuracy = total === 0 ? 0 : correct / total;
  return {
    total,
    correct,
    accuracy,
    percent: Math.round(accuracy * 100),
    totalMs,
    avgMs: total === 0 ? 0 : Math.round(totalMs / total),
  };
}

/** Deterministic Fisher–Yates shuffle with a seed, so sessions are reproducible in tests. */
export function shuffle<T>(items: T[], seed = Date.now()): T[] {
  const a = items.slice();
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
