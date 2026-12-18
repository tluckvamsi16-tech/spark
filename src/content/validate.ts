import type { ContentPack, Lesson } from './types';
import { getSubject } from './curriculum';
import { checkEquation } from './chem';
import { isVisualId } from '../visuals/ids';

export interface ValidationIssue {
  lessonId: string;
  message: string;
}

const MIN_QUESTIONS = 3;

/**
 * Structural and scientific checks applied to every content pack.
 * Run by `npm test`; a pack with any issue fails the build.
 */
export const MIN_SCENES = 4;
export const MAX_CAPTION = 170;

export function validatePacks(packs: ContentPack[] | Lesson[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const lessonIds = new Set<string>();
  const questionIds = new Set<string>();
  const all: Lesson[] = (packs as unknown[]).flatMap((p) =>
    (p as ContentPack).lessons ? (p as ContentPack).lessons : [p as Lesson],
  );

  for (const l of all) {
    const fail = (message: string) => issues.push({ lessonId: l.id, message });
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.id)) fail('id must be kebab-case');
    if (lessonIds.has(l.id)) fail('duplicate lesson id');
    lessonIds.add(l.id);
    if (!getSubject(l.subjectId)) fail(`unknown subject "${l.subjectId}"`);

    if (typeof l.title !== 'string' || l.title.trim().length < 3) fail('"title" is missing');
    const required: (keyof Lesson)[] = ['summary', 'whatIsIt', 'imagine', 'whyItWorks', 'advanced'];
    for (const k of required) {
      const v = l[k];
      if (typeof v !== 'string' || v.trim().length < 20) fail(`"${k}" is missing or too short`);
    }
    if (l.howItWorks.length < 2) fail('howItWorks needs at least 2 steps');
    if (l.examples.length < 1) fail('needs at least one real-world example');
    if (l.misconceptions.length < 1) fail('needs at least one misconception');
    if (l.revision.length < 3) fail('quick revision needs at least 3 points');
    if (l.related.length < 1) fail('needs at least one related topic');
    if (l.sources.length < 1) fail('needs at least one source');
    if (l.minutes < 1 || l.minutes > 60) fail('minutes out of range');

    // Questions
    if (l.questions.length < MIN_QUESTIONS) fail(`needs at least ${MIN_QUESTIONS} questions`);
    for (const q of l.questions) {
      if (questionIds.has(q.id)) fail(`duplicate question id ${q.id}`);
      questionIds.add(q.id);
      if (!q.id.startsWith(l.id + ':')) fail(`question id ${q.id} must start with "${l.id}:"`);
      if (q.explanation.trim().length < 10) fail(`question ${q.id} needs an explanation`);
      if (q.type === 'mcq') {
        if (q.options.length < 2) fail(`question ${q.id} needs 2+ options`);
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length)
          fail(`question ${q.id} answer index out of range`);
        if (new Set(q.options).size !== q.options.length) fail(`question ${q.id} has duplicate options`);
      }
      if (q.type === 'numeric' && !Number.isFinite(q.answer)) fail(`question ${q.id} numeric answer invalid`);
    }

    // Shortcuts must carry their full teaching contract.
    for (const s of l.shortcuts) {
      for (const k of ['normal', 'shortcut', 'why', 'validWhen', 'notWhen'] as const) {
        if (!s[k] || s[k].trim().length < 10) fail(`shortcut ${s.id} missing "${k}"`);
      }
      if (s.examples.length < 1) fail(`shortcut ${s.id} needs worked examples`);
    }

    // Animated scenes: the lesson's primary, visual-first presentation.
    const scenes = l.scenes ?? [];
    if (scenes.length < MIN_SCENES) fail(`needs at least ${MIN_SCENES} animated scenes (has ${scenes.length})`);
    scenes.forEach((s, i) => {
      if (!isVisualId(s.visual)) fail(`scene ${i + 1}: unknown visual "${s.visual}"`);
      if (!s.caption || s.caption.length > MAX_CAPTION) fail(`scene ${i + 1}: caption missing or longer than ${MAX_CAPTION} characters`);
      if (s.kai && s.kai.length > 120) fail(`scene ${i + 1}: Kai line too long`);
      if (s.step !== undefined && (!Number.isInteger(s.step) || s.step < 0)) fail(`scene ${i + 1}: step must be a whole number`);
    });

    for (const f of l.formulas) {
      if (f.variables.length < 1) fail(`formula ${f.id} must define its variables`);
    }

    // Every equation must balance.
    for (const eq of l.equations ?? []) {
      try {
        const r = checkEquation(eq);
        if (!r.balanced) fail(`unbalanced equation "${eq}": ${r.differences.join(', ')}`);
      } catch (e) {
        fail(`unparseable equation "${eq}": ${(e as Error).message}`);
      }
    }
  }

  // Relations must point at real lessons and not at themselves.
  for (const l of all) {
    for (const r of l.related) {
      if (r.id === l.id) issues.push({ lessonId: l.id, message: 'relates to itself' });
      else if (!lessonIds.has(r.id)) issues.push({ lessonId: l.id, message: `related id "${r.id}" does not exist` });
    }
  }
  return issues;
}
