import type { Lesson, SubjectGroup } from '../content/types';
import type { LessonProgress } from './progress';
import { shuffle } from './quiz';

export interface FeedTab {
  id: 'foryou' | SubjectGroup;
  label: string;
}

export const FEED_TABS: FeedTab[] = [
  { id: 'foryou', label: 'For You' },
  { id: 'Mathematics & Reasoning', label: 'Maths' },
  { id: 'Physical Sciences', label: 'Physics & Chem' },
  { id: 'Life Sciences & the Human Body', label: 'Body & Life' },
  { id: 'Earth & Space', label: 'Space' },
  { id: 'Technology & Civilization', label: 'Tech' },
  { id: 'Mind, Method & Society', label: 'Mind' },
];

const LEVEL = { foundation: 0, intermediate: 1, advanced: 2 } as const;

export interface FeedInput {
  lessons: Lesson[];
  tab: FeedTab['id'];
  groupOf: (subjectId: string) => SubjectGroup | undefined;
  progress: Map<string, LessonProgress>;
  /** Lessons with questions due for review or recently answered wrong, most urgent first. */
  reviewLessons: string[];
  seed: number;
}

/**
 * Orders reels. A subject tab plays its lessons from easiest to hardest.
 * "For You" mixes subjects so consecutive reels differ, slips a review reel in
 * after every three new ones, and puts already-finished reels last.
 */
export function buildFeed({ lessons, tab, groupOf, progress, reviewLessons, seed }: FeedInput): string[] {
  const playable = lessons.filter((l) => (l.scenes?.length ?? 0) > 0);
  const byLevel = (a: Lesson, b: Lesson) => LEVEL[a.level] - LEVEL[b.level];

  if (tab !== 'foryou') {
    return playable
      .filter((l) => groupOf(l.subjectId) === tab)
      .map((l, i) => ({ l, i }))
      .sort((a, b) => byLevel(a.l, b.l) || a.i - b.i)
      .map(({ l }) => l.id);
  }

  const done = (l: Lesson) => progress.get(l.id)?.status === 'completed';
  const ids = new Set(playable.map((l) => l.id));
  const reviews = [...new Set(reviewLessons)].filter((id) => ids.has(id));
  const reviewSet = new Set(reviews);

  // Round-robin over subjects so the feed keeps changing topic.
  const fresh = playable.filter((l) => !done(l) && !reviewSet.has(l.id));
  const queues = new Map<string, Lesson[]>();
  for (const l of shuffle(fresh, seed).sort(byLevel)) {
    const q = queues.get(l.subjectId) ?? [];
    q.push(l);
    queues.set(l.subjectId, q);
  }
  const subjectOrder = shuffle([...queues.keys()], seed + 1);
  const mixed: string[] = [];
  while (mixed.length < fresh.length) {
    for (const s of subjectOrder) {
      const next = queues.get(s)?.shift();
      if (next) mixed.push(next.id);
    }
  }

  const out: string[] = [];
  let r = 0;
  mixed.forEach((id, i) => {
    out.push(id);
    if (i % 3 === 0 && r < reviews.length) out.push(reviews[r++]);
  });
  out.push(...reviews.slice(r));
  out.push(...shuffle(playable.filter((l) => done(l) && !reviewSet.has(l.id)).map((l) => l.id), seed + 2));
  return out;
}
