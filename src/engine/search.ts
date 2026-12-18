/**
 * Offline full-text search.
 *
 * A weighted inverted index built in memory at start-up from the bundled
 * content. Supports prefix matching (search-as-you-type), synonyms and topic
 * aliases, and typo tolerance through bounded edit distance. No network.
 */

export type DocKind = 'lesson' | 'formula' | 'shortcut' | 'subject' | 'question';

export interface SearchDoc {
  id: string; // unique across kinds, e.g. "formula:ohms-law"
  kind: DocKind;
  title: string;
  subtitle: string;
  /** Route target: lesson id or subject id. */
  target: { lessonId?: string; subjectId?: string };
  fields: { text: string; weight: number }[];
}

export interface SearchHit {
  doc: SearchDoc;
  score: number;
}

/** Groups of interchangeable terms. All terms are matched after normalisation and stemming. */
export const SYNONYM_GROUPS: string[][] = [
  ['trig', 'trigonometry', 'sin', 'cos', 'tan'],
  ['maths', 'math', 'mathematics'],
  ['percentage', 'percent'],
  ['rust', 'corrosion', 'oxidation'],
  ['electricity', 'current', 'voltage'],
  ['heart', 'cardiac', 'cardiovascular'],
  ['bone', 'skeleton', 'skeletal'],
  ['eye', 'vision', 'sight'],
  ['float', 'buoyancy', 'archimedes'],
  ['ship', 'boat'],
  ['plane', 'airplane', 'aeroplane', 'aircraft'],
  ['satellite', 'orbit'],
  ['star', 'sun', 'fusion'],
  ['chip', 'semiconductor', 'transistor', 'microprocessor'],
  ['cement', 'concrete'],
  ['steel', 'iron'],
  ['ph', 'acid', 'base', 'alkali'],
  ['memory', 'remember', 'revision'],
  ['binary', 'bit', 'byte'],
  ['interest', 'compound'],
  ['speed', 'velocity'],
  ['motor', 'engine'],
  ['water', 'h2o'],
  ['salt', 'nacl'],
  ['soap', 'detergent'],
  ['pythagoras', 'pythagorean', 'hypotenuse'],
  ['syllogism', 'venn'],
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'of', 'to', 'in', 'on', 'and', 'or', 'for', 'how', 'why', 'what', 'does', 'do',
  'it', 'its', 'by', 'with', 'be', 'as', 'at', 'from', 'that', 'this', 'can', 'which', 'when',
]);

export function normalise(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[₀-₉]/g, (c) => String(c.charCodeAt(0) - 0x2080));
}

export function stem(token: string): string {
  let t = token;
  if (t.length > 4 && t.endsWith('ies')) t = t.slice(0, -3) + 'y';
  else if (t.length > 4 && /(ches|shes|xes|sses)$/.test(t)) t = t.slice(0, -2);
  else if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss') && !t.endsWith('us') && !t.endsWith('is')) t = t.slice(0, -1);
  if (t.length > 5 && t.endsWith('ing')) t = t.slice(0, -3);
  return t;
}

export function tokenize(text: string, keepStopWords = false): string[] {
  return normalise(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 0 && (keepStopWords || !STOP_WORDS.has(t)))
    .map(stem);
}

/**
 * Optimal-string-alignment distance (Levenshtein plus adjacent transposition,
 * so "teh" → "the" costs 1). Exits early once `max` is exceeded.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = cur;
  }
  return prev[b.length];
}

function maxTypos(len: number): number {
  if (len >= 8) return 2;
  if (len >= 4) return 1;
  return 0;
}

export class SearchIndex {
  private postings = new Map<string, Map<string, number>>();
  private docs = new Map<string, SearchDoc>();
  private synonyms = new Map<string, string[]>();
  private vocab: string[] = [];

  constructor(docs: SearchDoc[], synonymGroups: string[][] = SYNONYM_GROUPS) {
    for (const group of synonymGroups) {
      const stems = group.map((g) => stem(normalise(g)));
      for (const s of stems) this.synonyms.set(s, stems.filter((x) => x !== s));
    }
    for (const doc of docs) this.add(doc);
    this.vocab = [...this.postings.keys()];
  }

  private add(doc: SearchDoc) {
    this.docs.set(doc.id, doc);
    for (const field of doc.fields) {
      for (const tok of tokenize(field.text)) {
        let m = this.postings.get(tok);
        if (!m) this.postings.set(tok, (m = new Map()));
        m.set(doc.id, (m.get(doc.id) ?? 0) + field.weight);
      }
    }
  }

  get size() {
    return this.docs.size;
  }

  /** Returns candidate vocabulary terms for a query token with a match-quality multiplier. */
  private expand(token: string, isLast: boolean): Map<string, number> {
    const out = new Map<string, number>();
    const put = (t: string, w: number) => out.set(t, Math.max(out.get(t) ?? 0, w));
    if (this.postings.has(token)) put(token, 1);
    for (const syn of this.synonyms.get(token) ?? []) if (this.postings.has(syn)) put(syn, 0.6);
    if (isLast && token.length >= 2) {
      for (const v of this.vocab) if (v !== token && v.startsWith(token)) put(v, 0.8);
    }
    const typos = maxTypos(token.length);
    if (typos > 0 && out.size === 0) {
      for (const v of this.vocab) {
        const d = editDistance(token, v, typos);
        if (d <= typos) put(v, d === 1 ? 0.7 : 0.5);
      }
    }
    return out;
  }

  search(query: string, opts: { kinds?: DocKind[]; limit?: number } = {}): SearchHit[] {
    const tokens = tokenize(query);
    if (tokens.length === 0) return [];
    const perToken: Map<string, number>[] = tokens.map((tok, i) => {
      const scores = new Map<string, number>();
      for (const [term, mult] of this.expand(tok, i === tokens.length - 1)) {
        for (const [docId, w] of this.postings.get(term) ?? []) {
          scores.set(docId, Math.max(scores.get(docId) ?? 0, w * mult));
        }
      }
      return scores;
    });

    const combine = (requireAll: boolean) => {
      const total = new Map<string, number>();
      perToken.forEach((scores) => {
        for (const [docId, s] of scores) total.set(docId, (total.get(docId) ?? 0) + s);
      });
      const hits: SearchHit[] = [];
      for (const [docId, score] of total) {
        if (requireAll && !perToken.every((m) => m.has(docId))) continue;
        const doc = this.docs.get(docId)!;
        if (opts.kinds && !opts.kinds.includes(doc.kind)) continue;
        // Lessons and subjects are better landing pages than individual items.
        const kindBoost = doc.kind === 'lesson' ? 1.2 : doc.kind === 'subject' ? 1.1 : 1;
        hits.push({ doc, score: score * kindBoost });
      }
      return hits;
    };

    let hits = combine(true);
    if (hits.length === 0 && tokens.length > 1) hits = combine(false);
    hits.sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title));
    return hits.slice(0, opts.limit ?? 50);
  }
}
