/**
 * Content schema for Spark.
 *
 * Every piece of learning content is plain data with a stable string id.
 * Content lives in JSON "packs" (src/content/packs/*.json) so new lessons can
 * be added without touching application code. `validate.ts` enforces the
 * rules below at test time.
 */

export type Level = 'foundation' | 'intermediate' | 'advanced';

export type SubjectGroup =
  | 'Mathematics & Reasoning'
  | 'Physical Sciences'
  | 'Life Sciences & the Human Body'
  | 'Earth & Space'
  | 'Technology & Civilization'
  | 'Mind, Method & Society';

export interface Subject {
  id: string;
  title: string;
  group: SubjectGroup;
  description: string;
  /** Ionicons glyph name. */
  icon: string;
  /** Key into theme.subjectAccents. */
  accent: AccentKey;
  /** Syllabus outline: topics the subject will cover as packs grow. */
  plannedTopics: string[];
  /** Roadmap phase in which the bulk of this subject is scheduled. */
  phase: number;
}

export type AccentKey = 'teal' | 'indigo' | 'amber' | 'rose' | 'green' | 'violet' | 'slate' | 'copper';

export interface Variable {
  symbol: string;
  meaning: string;
  unit?: string;
}

export interface Formula {
  id: string;
  name: string;
  /** Plain-text expression, e.g. "F = m × a". */
  expression: string;
  variables: Variable[];
  notes?: string;
  example?: string;
}

export interface Example {
  title: string;
  body: string;
}

export interface Shortcut {
  id: string;
  name: string;
  normal: string;
  shortcut: string;
  why: string;
  validWhen: string;
  notWhen: string;
  examples: string[];
}

export interface Misconception {
  myth: string;
  fact: string;
}

interface QuestionBase {
  id: string;
  prompt: string;
  explanation: string;
  difficulty: 1 | 2 | 3;
}

export interface McqQuestion extends QuestionBase {
  type: 'mcq';
  options: string[];
  /** Index into options. */
  answer: number;
}

export interface NumericQuestion extends QuestionBase {
  type: 'numeric';
  answer: number;
  /** Absolute tolerance accepted when checking. Defaults to 0 (exact). */
  tolerance?: number;
  unit?: string;
}

export interface TrueFalseQuestion extends QuestionBase {
  type: 'truefalse';
  answer: boolean;
}

export type Question = McqQuestion | NumericQuestion | TrueFalseQuestion;

export type RelationType = 'prerequisite' | 'leads-to' | 'related' | 'applies-in';

export interface Relation {
  id: string;
  type: RelationType;
  note?: string;
}

export interface Source {
  title: string;
  url?: string;
  license?: string;
}

/** One animated step of a lesson: a visual plus a short caption. */
export interface Scene {
  /** Id from src/visuals/ids.ts. */
  visual: string;
  step?: number;
  params?: Record<string, string | number | boolean>;
  /** One or two short sentences shown under the animation. */
  caption: string;
  /** Optional line spoken by Kai, the guide. */
  kai?: string;
}

export interface Lesson {
  id: string;
  subjectId: string;
  title: string;
  summary: string;
  level: Level;
  minutes: number;
  tags: string[];
  /** Alternative names and common misspellings, used by search. */
  aliases?: string[];

  // The 12-step universal lesson format
  whatIsIt: string; // 1
  imagine: string; // 2
  howItWorks: string[]; // 3
  whyItWorks: string; // 4
  formulas: Formula[]; // 5
  examples: Example[]; // 6
  shortcuts: Shortcut[]; // 7
  misconceptions: Misconception[]; // 8
  questions: Question[]; // 9
  related: Relation[]; // 10
  advanced: string; // 11
  revision: string[]; // 12

  /** Animated walkthrough shown in Watch mode (merged from scene packs). */
  scenes?: Scene[];
  /** Chemical equations shown in the lesson; each is checked for balance in tests. */
  equations?: string[];
  safety?: string;
  sources: Source[];
}

export interface ContentPack {
  packId: string;
  version: number;
  title: string;
  license: string;
  lessons: Lesson[];
}

export const LESSON_STEPS = [
  { key: 'whatIsIt', title: 'What is it?', core: true },
  { key: 'imagine', title: 'Imagine this', core: true },
  { key: 'howItWorks', title: 'How does it work?', core: true },
  { key: 'whyItWorks', title: 'Why does it work?', core: true },
  { key: 'formulas', title: 'Laws and formulas', core: true },
  { key: 'examples', title: 'Real-world examples', core: true },
  { key: 'shortcuts', title: 'Shortcuts and memory tricks', core: false },
  { key: 'misconceptions', title: 'Common misconceptions', core: true },
  { key: 'questions', title: 'Test your understanding', core: true },
  { key: 'related', title: 'Explore related topics', core: false },
  { key: 'advanced', title: 'Advanced explanation', core: false },
  { key: 'revision', title: 'Quick revision', core: true },
] as const;

export type LessonStepKey = (typeof LESSON_STEPS)[number]['key'];
