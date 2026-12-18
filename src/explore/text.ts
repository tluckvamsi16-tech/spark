/**
 * Turns a Wikipedia article (plain text) into short, swipeable explainer cards,
 * memory tricks and a quick self-test. Everything here is ordinary rule-based
 * text processing that runs on the phone: no AI model is involved, and the
 * app says so.
 */

export interface WikiImage {
  url: string;
  title: string;
}

export interface WikiArticle {
  title: string;
  lang: 'simple' | 'en';
  description?: string;
  extract: string;
  thumb?: string;
  images: WikiImage[];
  related: string[];
  url: string;
  fetchedAt: number;
}

export interface Section {
  heading: string;
  text: string;
}

export type CardKind = 'intro' | 'point' | 'facts' | 'trick' | 'quiz' | 'end';

export interface QuizItem {
  prompt: string;
  options: string[];
  answer: number;
  source: string;
}

export interface ExploreCard {
  kind: CardKind;
  title: string;
  text: string;
  image?: string;
  items?: string[];
  quiz?: QuizItem;
  /** What Kai reads aloud. */
  say: string;
}

const SKIP = /^(references?|notes?|related pages|other websites|see also|external links|further reading|sources|bibliography|gallery|footnotes|citations|works cited|other pages|links|literature)$/i;

export function parseSections(extract: string): Section[] {
  const out: Section[] = [{ heading: '', text: '' }];
  for (const raw of extract.split('\n')) {
    const line = raw.trim();
    const h = /^(={2,6})\s*(.+?)\s*\1$/.exec(line);
    if (h) out.push({ heading: h[2], text: '' });
    else if (line) out[out.length - 1].text += (out[out.length - 1].text ? ' ' : '') + line;
  }
  return out.filter((s) => s.text.length > 0 && !SKIP.test(s.heading));
}

/** Removes pronunciation guides, citation marks and bracketed asides that are hard to read and to listen to. */
export function clean(text: string): string {
  let s = text.replace(/\[\d+\]|\[citation needed\]/g, '');
  for (let i = 0; i < 3; i++) s = s.replace(/\s*\([^()]*\)/g, '');
  return s
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const ABBR = ['Mr', 'Mrs', 'Ms', 'Dr', 'St', 'Mt', 'Jr', 'Sr', 'vs', 'etc', 'approx', 'ca', 'No', 'Inc', 'Ltd', 'Co', 'Fig', 'e.g', 'i.e', 'U.S', 'U.K', 'a.m', 'p.m'];

export function sentences(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  const words = text.split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    cur += (cur ? ' ' : '') + w;
    const next = words[i + 1];
    const ends = /[.!?]["')]?$/.test(w);
    if (!ends || !next) continue;
    const bare = w.replace(/[.!?"')]+$/, '');
    const isAbbr = ABBR.includes(bare) || /^[A-Z]$/.test(bare) || /^([A-Za-z]\.)+[A-Za-z]$/.test(bare);
    if (!isAbbr && /^["'(]?[A-Z0-9]/.test(next)) {
      out.push(cur);
      cur = '';
    }
  }
  if (cur) out.push(cur);
  return out.map((s) => s.trim()).filter((s) => s.length > 2);
}

const STOP = new Set(
  'about above after again also although among another because been before being below between both called could during each either every first from further have having however into itself known large later many might more most much must number often other others over people same several should since small some such than that their them then there these they thing things this those through throughout under until used using very were what when where which while whose will with within would year years made make makes part parts most usually because different important example including include includes become became'.split(
    ' ',
  ),
);

/** Words and names that come up again and again in the article: the ones worth remembering. */
export function keyTerms(title: string, text: string, limit = 6): string[] {
  const titleWords = new Set(title.toLowerCase().split(/\W+/));
  const counts = new Map<string, number>();
  const firstSeen = new Map<string, number>();
  const forms = new Map<string, Map<string, number>>();
  const words = text.split(/[^A-Za-z-]+/);
  words.forEach((raw, i) => {
    const w = raw.toLowerCase().replace(/^-+|-+$/g, '');
    if (w.length < 5 || STOP.has(w) || titleWords.has(w)) return;
    counts.set(w, (counts.get(w) ?? 0) + 1);
    const f = forms.get(w) ?? new Map<string, number>();
    const form = raw.replace(/^-+|-+$/g, '');
    f.set(form, (f.get(form) ?? 0) + 1);
    forms.set(w, f);
    if (!firstSeen.has(w)) firstSeen.set(w, i);
  });
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || firstSeen.get(a[0])! - firstSeen.get(b[0])!)
    .slice(0, limit)
    .map(([w]) => [...forms.get(w)!.entries()].sort((a, b) => b[1] - a[1])[0][0]);
}

/** Finds a list like "Mercury, Venus, Earth and Mars" and turns it into a first-letter memory trick. */
export function listTrick(all: string[]): { items: string[]; letters: string; source: string } | null {
  const item = "[A-Za-z][\\w'-]*(?: [A-Za-z][\\w'-]*){0,2}";
  const re = new RegExp(`((?:${item}, ){1,7}${item},? (?:and|or) ${item})`, 'g');
  const weak = /\b(from|to|of|in|on|at|by|with|is|are|was|were|be|has|have|had|can|could|will|that|which|who|escape|escapes|it|they|this|its|their)\b/i;
  let best: { items: string[]; letters: string; source: string; score: number } | null = null;
  for (let idx = 0; idx < all.length; idx++) {
    const s = all[idx];
    for (const m of s.matchAll(re)) {
      const items = m[1]
        .split(/,\s*(?:and |or )?|\s+(?:and|or)\s+/)
        .map((x) => x.trim().replace(/^(the|a|an) /i, ''))
        .filter(Boolean);
      if (items.length < 3 || items.length > 8) continue;
      if (items.some((x) => x.split(' ').length > 3 || weak.test(x))) continue;
      const before = s.slice(0, m.index ?? 0);
      let score = items.length;
      if (/(:|such as|include|including|types|kinds|are|called)\s*$/i.test(before.trim() + ' ')) score += 4;
      if (/:\s*$/.test(before)) score += 3;
      score -= idx * 0.01;
      if (!best || score > best.score) best = { items, letters: items.map((x) => x[0].toUpperCase()).join(' · '), source: s, score };
    }
  }
  if (!best) return null;
  const found: { items: string[]; letters: string; source: string } = best;
  return { items: found.items, letters: found.letters, source: found.source };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rotate<T>(arr: T[], seed: number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function numberDistractors(raw: string): string[] {
  const n = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(n)) return [];
  const fmt = (x: number) => (raw.includes(',') ? Math.round(x).toLocaleString('en-US') : Number.isInteger(n) ? String(Math.round(x)) : String(Number(x.toFixed(1))));
  const isYear = /^(1[0-9]{3}|20[0-9]{2})$/.test(raw);
  const cands = isYear ? [n - 40, n + 25, n - 100, n + 60] : n === 0 ? [1, 2, 10] : [n * 2, n / 2, n * 10, n + Math.max(1, Math.round(n / 3))];
  const seen = new Set([raw]);
  const out: string[] = [];
  for (const c of cands) {
    if (c <= 0 && n > 0) continue;
    const f = fmt(c);
    if (!seen.has(f)) {
      seen.add(f);
      out.push(f);
    }
    if (out.length === 3) break;
  }
  return out;
}

/** Fill-in-the-blank questions: hide a number or a key word from an important sentence. */
export function clozeQuestions(facts: string[], terms: string[], title: string, max = 3): QuizItem[] {
  const out: QuizItem[] = [];
  const seed = hash(title);
  for (const s of facts) {
    if (out.length >= max) break;
    const num = /\b\d{1,3}(?:,\d{3})+\b|\b\d+(?:\.\d+)?\b/.exec(s);
    let blank: string | null = null;
    let wrong: string[] = [];
    if (num && numberDistractors(num[0]).length === 3) {
      blank = num[0];
      wrong = numberDistractors(num[0]);
    } else {
      const at = (t: string) => new RegExp(`\\b${t}\\b`, 'i').exec(s);
      const matching = terms.filter((t) => at(t));
      // Prefer a word in the middle of the sentence, so its capital letter doesn't give it away.
      const term = matching.find((t) => at(t)!.index > 0) ?? matching[0];
      const others = terms.filter((t) => t !== term);
      if (term && others.length >= 3) {
        blank = at(term)![0];
        const capital = /^[A-Z]/.test(blank);
        wrong = rotate(others, seed + out.length)
          .slice(0, 3)
          .map((w) => (capital ? w[0].toUpperCase() + w.slice(1) : w));
      }
    }
    if (!blank) continue;
    const prompt = s.replace(blank, '_____');
    const options = rotate([blank, ...wrong], seed + 7 * out.length);
    out.push({ prompt, options, answer: options.indexOf(blank), source: s });
  }
  return out;
}

function trim(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')) + '…';
}

function scoreFact(s: string, inIntro: boolean): number {
  let score = 0;
  if (/\d/.test(s)) score += 2;
  if (/\b(is|are|was|means|called|made of|consists?)\b/.test(s)) score += 2;
  if (s.length >= 40 && s.length <= 170) score += 1;
  if (inIntro) score += 1;
  if (/^(It|They|This|These|That|He|She|Its|Their|There)\b/.test(s)) score -= 3;
  return score;
}

const MAX_POINTS = 8;
const MAX_TEXT = 230;

/** The whole explainer: intro, one card per section, key facts, a memory trick and a quick quiz. */
export function buildCards(a: WikiArticle): ExploreCard[] {
  const sections = parseSections(a.extract).map((s) => ({ ...s, sents: sentences(clean(s.text)) }));
  if (!sections.length || !sections[0].sents.length) return [];
  const intro = sections[0];
  const images = a.images.map((i) => i.url);
  let img = 0;
  const nextImage = () => (images.length ? images[img++ % images.length] : undefined);

  const cards: ExploreCard[] = [];
  const first = trim(intro.sents.slice(0, intro.sents[0].length < 90 ? 2 : 1).join(' '), 300);
  cards.push({ kind: 'intro', title: a.title, text: first, image: a.thumb ?? nextImage(), say: first });

  const points: { title: string; text: string }[] = [];
  const restIntro = intro.sents.slice(intro.sents[0].length < 90 ? 2 : 1);
  if (restIntro.length) points.push({ title: 'In simple words', text: trim(restIntro.slice(0, 2).join(' '), MAX_TEXT) });
  for (const s of sections.slice(1)) {
    if (points.length >= MAX_POINTS) break;
    if (!s.sents.length) continue;
    const take = s.sents[0].length < 80 && s.sents[1] ? 2 : 1;
    points.push({ title: s.heading, text: trim(s.sents.slice(0, take).join(' '), MAX_TEXT) });
  }
  for (const p of points) cards.push({ kind: 'point', title: p.title, text: p.text, image: nextImage(), say: `${p.title}. ${p.text}` });

  const all = sections.flatMap((s, i) => s.sents.map((t) => ({ t, intro: i === 0 })));
  const facts = all
    .filter((x) => x.t.length >= 30 && x.t.length <= 200)
    .map((x, i) => ({ ...x, i, score: scoreFact(x.t, x.intro) }))
    .sort((p, q) => q.score - p.score || p.i - q.i)
    .slice(0, 3)
    .sort((p, q) => p.i - q.i)
    .map((x) => x.t);
  if (facts.length) {
    cards.push({
      kind: 'facts',
      title: 'Remember these',
      text: '',
      items: facts,
      say: `Three things to remember. ${facts.map((f, i) => `${i + 1}. ${f}`).join(' ')}`,
    });
  }

  const terms = keyTerms(a.title, all.map((x) => x.t).join(' '));
  const trick = listTrick(all.map((x) => x.t));
  if (trick) {
    cards.push({
      kind: 'trick',
      title: 'Memory trick: first letters',
      text: trick.letters,
      items: trick.items,
      say: `Here's a memory trick. Remember the first letters: ${trick.items.map((x) => x[0].toUpperCase()).join(', ')}. That's ${trick.items.join(', ')}.`,
    });
  } else if (terms.length >= 3) {
    const chain = terms.slice(0, 4);
    cards.push({
      kind: 'trick',
      title: 'Memory trick: key-word chain',
      text: chain.join(' → '),
      items: chain,
      say: `Memory trick: link these key words into one story. ${chain.join(', then ')}.`,
    });
  }

  const quiz = clozeQuestions(
    all.filter((x) => x.t.length >= 30 && x.t.length <= 200).map((x) => x.t).sort((p, q) => scoreFact(q, false) - scoreFact(p, false)),
    terms,
    a.title,
  );
  quiz.forEach((q, i) =>
    cards.push({ kind: 'quiz', title: `Quick check ${i + 1} of ${quiz.length}`, text: q.prompt, quiz: q, say: `Fill in the blank. ${q.prompt.replace('_____', 'blank')}` }),
  );

  cards.push({ kind: 'end', title: 'Keep exploring', text: '', items: a.related, say: 'Nice work. Pick a related topic to keep exploring.' });
  return cards;
}
