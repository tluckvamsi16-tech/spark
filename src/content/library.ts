import type { ContentPack, Formula, Lesson, Question, RelationType, Scene, Shortcut, Subject } from './types';

export type ScenePack = Record<string, Scene[]>;
import { SUBJECTS, getSubject } from './curriculum';
import { SearchIndex, type SearchDoc } from '../engine/search';

/**
 * In-memory content library built from content packs. Pure TypeScript, no
 * React Native imports, so it runs in tests as well as on device.
 */
export class Library {
  readonly lessons: Lesson[];
  readonly packs: ContentPack[];
  private lessonMap = new Map<string, Lesson>();
  private questionMap = new Map<string, { question: Question; lesson: Lesson }>();
  private incoming = new Map<string, { from: string; type: RelationType; note?: string }[]>();
  private _index: SearchIndex | null = null;

  constructor(packs: ContentPack[], scenePacks: ScenePack[] = []) {
    this.packs = packs;
    const scenes: ScenePack = Object.assign({}, ...scenePacks);
    this.lessons = packs.flatMap((p) => p.lessons).map((l) => (scenes[l.id] ? { ...l, scenes: scenes[l.id] } : l));
    for (const l of this.lessons) {
      this.lessonMap.set(l.id, l);
      for (const q of l.questions) this.questionMap.set(q.id, { question: q, lesson: l });
    }
    for (const l of this.lessons) {
      for (const r of l.related) {
        const list = this.incoming.get(r.id) ?? [];
        list.push({ from: l.id, type: r.type, note: r.note });
        this.incoming.set(r.id, list);
      }
    }
  }

  get subjects(): Subject[] {
    return SUBJECTS;
  }

  subject(id: string) {
    return getSubject(id);
  }

  lesson(id: string): Lesson | undefined {
    return this.lessonMap.get(id);
  }

  question(id: string) {
    return this.questionMap.get(id);
  }

  lessonsFor(subjectId: string): Lesson[] {
    return this.lessons.filter((l) => l.subjectId === subjectId);
  }

  /**
   * All connections for a lesson in both directions. An outgoing
   * "prerequisite" (A needs B) appears on B as "leads-to" A, and vice versa.
   */
  connections(lessonId: string): { lesson: Lesson; type: RelationType; note?: string }[] {
    const out: { lesson: Lesson; type: RelationType; note?: string }[] = [];
    const seen = new Set<string>();
    const me = this.lessonMap.get(lessonId);
    for (const r of me?.related ?? []) {
      const l = this.lessonMap.get(r.id);
      if (l && !seen.has(l.id)) {
        out.push({ lesson: l, type: r.type, note: r.note });
        seen.add(l.id);
      }
    }
    for (const r of this.incoming.get(lessonId) ?? []) {
      const l = this.lessonMap.get(r.from);
      if (!l || seen.has(l.id)) continue;
      const inverse: RelationType =
        r.type === 'prerequisite' ? 'leads-to' : r.type === 'leads-to' ? 'prerequisite' : r.type;
      out.push({ lesson: l, type: inverse, note: r.note });
      seen.add(l.id);
    }
    return out;
  }

  prerequisites(lessonId: string): Lesson[] {
    return this.connections(lessonId)
      .filter((c) => c.type === 'prerequisite')
      .map((c) => c.lesson);
  }

  allFormulas(): { formula: Formula; lesson: Lesson }[] {
    return this.lessons.flatMap((lesson) => lesson.formulas.map((formula) => ({ formula, lesson })));
  }

  allShortcuts(): { shortcut: Shortcut; lesson: Lesson }[] {
    return this.lessons.flatMap((lesson) => lesson.shortcuts.map((shortcut) => ({ shortcut, lesson })));
  }

  get index(): SearchIndex {
    if (!this._index) this._index = new SearchIndex(buildSearchDocs(this));
    return this._index;
  }
}

export function buildSearchDocs(lib: Library): SearchDoc[] {
  const docs: SearchDoc[] = [];
  for (const s of lib.subjects) {
    docs.push({
      id: `subject:${s.id}`,
      kind: 'subject',
      title: s.title,
      subtitle: s.group,
      target: { subjectId: s.id },
      fields: [
        { text: s.title, weight: 6 },
        { text: s.description, weight: 2 },
        { text: s.plannedTopics.join(' '), weight: 1 },
      ],
    });
  }
  for (const l of lib.lessons) {
    const subject = lib.subject(l.subjectId);
    docs.push({
      id: `lesson:${l.id}`,
      kind: 'lesson',
      title: l.title,
      subtitle: subject?.title ?? '',
      target: { lessonId: l.id },
      fields: [
        { text: l.title, weight: 8 },
        { text: [...l.tags, ...(l.aliases ?? [])].join(' '), weight: 5 },
        { text: l.summary, weight: 3 },
        { text: [l.whatIsIt, l.whyItWorks].join(' '), weight: 1.5 },
        { text: [l.imagine, ...l.howItWorks, ...l.examples.map((e) => e.title + ' ' + e.body)].join(' '), weight: 0.6 },
        { text: [...l.misconceptions.map((m) => m.myth), ...l.revision].join(' '), weight: 0.6 },
      ],
    });
    for (const f of l.formulas) {
      docs.push({
        id: `formula:${l.id}:${f.id}`,
        kind: 'formula',
        title: f.name,
        subtitle: `${f.expression} · ${l.title}`,
        target: { lessonId: l.id },
        fields: [
          { text: f.name, weight: 7 },
          { text: f.expression, weight: 3 },
          { text: f.variables.map((v) => `${v.symbol} ${v.meaning} ${v.unit ?? ''}`).join(' '), weight: 1.5 },
          { text: f.notes ?? '', weight: 0.5 },
        ],
      });
    }
    for (const sc of l.shortcuts) {
      docs.push({
        id: `shortcut:${l.id}:${sc.id}`,
        kind: 'shortcut',
        title: sc.name,
        subtitle: `Shortcut · ${l.title}`,
        target: { lessonId: l.id },
        fields: [
          { text: sc.name, weight: 7 },
          { text: sc.shortcut, weight: 2 },
          { text: sc.examples.join(' '), weight: 0.6 },
        ],
      });
    }
    for (const q of l.questions) {
      docs.push({
        id: `question:${q.id}`,
        kind: 'question',
        title: q.prompt.length > 90 ? q.prompt.slice(0, 87) + '…' : q.prompt,
        subtitle: `Practice · ${l.title}`,
        target: { lessonId: l.id },
        fields: [{ text: q.prompt, weight: 2 }],
      });
    }
  }
  return docs;
}
