import type { Lesson, Question, Scene } from '../content/types';
import { speakable, voiceKey } from './speakable';

/** One spoken line of Kai's, turned into one audio clip at build time. */
export interface VoiceLine {
  key: string;
  /** Text as sent to the voice (symbols spelled out). */
  say: string;
}

export interface ReelSegment {
  key: string;
  scene: Scene;
  caption: string;
  kai?: string;
  /** Fraction of the clip spent on the caption before Kai's extra line starts. */
  captionShare: number;
}

export interface Reel {
  lesson: Lesson;
  segments: ReelSegment[];
  questions: { question: Question; key: string }[];
}

export const REEL_QUESTIONS = 3;

export const FEEDBACK = {
  ok: [
    'Yes! Exactly right.',
    "Nailed it. You're thinking like a scientist.",
    'Correct! Swipe up for the next one.',
    "Spot on. That's exactly how it works.",
  ],
  no: [
    "Not quite. Here's the trick.",
    'Close, but not this one. Check the answer.',
    "Oops! Let's fix that. I'll bring this one back later.",
    "Not this time. Read why, and you'll get it next time.",
  ],
} as const;

export function narration(scene: Scene): string {
  return scene.kai ? `${scene.caption} ${scene.kai}` : scene.caption;
}

export function questionSpeech(q: Question): string {
  if (q.type === 'truefalse') return `Quick question. True or false? ${q.prompt}`;
  return `Quick question. ${q.prompt}`;
}

export function reelFor(lesson: Lesson): Reel {
  const segments = (lesson.scenes ?? []).map((scene, i) => {
    const full = narration(scene);
    return {
      key: voiceKey(lesson.id, i),
      scene,
      caption: scene.caption,
      kai: scene.kai,
      captionShare: scene.kai ? scene.caption.length / full.length : 1,
    };
  });
  const questions = lesson.questions
    .filter((q) => q.type !== 'numeric')
    .slice(0, REEL_QUESTIONS)
    .map((question) => ({ question, key: voiceKey('q', question.id) }));
  return { lesson, segments, questions };
}

/** Every line Kai needs to say across the app. */
export function voiceLines(lessons: Lesson[]): VoiceLine[] {
  const out: VoiceLine[] = [];
  for (const lesson of lessons) {
    const reel = reelFor(lesson);
    reel.segments.forEach((s) => out.push({ key: s.key, say: speakable(narration(s.scene)) }));
    reel.questions.forEach((q) => out.push({ key: q.key, say: speakable(questionSpeech(q.question)) }));
  }
  FEEDBACK.ok.forEach((t, i) => out.push({ key: voiceKey('fb-ok', i), say: t }));
  FEEDBACK.no.forEach((t, i) => out.push({ key: voiceKey('fb-no', i), say: t }));
  return out;
}

/** Rough speaking time when no clip is available (muted, or voice not generated). */
export function estimateMs(text: string): number {
  const words = text.trim().split(/\s+/).length;
  return Math.round(900 + words * 380);
}
