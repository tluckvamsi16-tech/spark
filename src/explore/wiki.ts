/**
 * Wikipedia access for Explore. Free, no account, no API key. Uses Simple
 * English Wikipedia first (written for learners) and falls back to English
 * Wikipedia. Text is CC BY-SA 4.0 and is always shown with credit and a link.
 */
import type { WikiArticle, WikiImage } from './text';

export type Lang = 'simple' | 'en';
const HOST: Record<Lang, string> = { simple: 'https://simple.wikipedia.org', en: 'https://en.wikipedia.org' };
const HEADERS = { Accept: 'application/json', 'Api-User-Agent': 'Spark-learning-app/1.4 (offline-first science learning app)' };

export interface WikiHit {
  title: string;
  description?: string;
  thumb?: string;
  lang?: Lang;
}

export class OfflineError extends Error {}

async function getJson(url: string, ms = 12000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: HEADERS, signal: ctrl.signal });
    if (!r.ok) throw new Error(`Wikipedia answered ${r.status}`);
    return await r.json();
  } catch (e) {
    if (e instanceof Error && /answered/.test(e.message)) throw e;
    throw new OfflineError('No internet connection');
  } finally {
    clearTimeout(timer);
  }
}

const fixUrl = (u?: string) => (u ? (u.startsWith('//') ? `https:${u}` : u) : undefined);

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' ? (v as Obj) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

export function parseSearchResponse(json: unknown): WikiHit[] {
  return arr(obj(json).pages).map((p) => {
    const o = obj(p);
    const hit: WikiHit = { title: str(o.title) ?? '' };
    const d = str(o.description);
    if (d) hit.description = d;
    const t = fixUrl(str(obj(o.thumbnail).url));
    if (t) hit.thumb = t;
    return hit;
  }).filter((h) => h.title);
}

export function parseArticleResponse(json: unknown): { title: string; description?: string; extract: string; thumb?: string } | null {
  const page = obj(arr(obj(obj(json).query).pages)[0]);
  if (page.missing || !str(page.extract)) return null;
  const out: { title: string; description?: string; extract: string; thumb?: string } = { title: str(page.title)!, extract: str(page.extract)! };
  const d = str(page.description);
  if (d) out.description = d;
  const t = fixUrl(str(obj(page.thumbnail).source));
  if (t) out.thumb = t;
  return out;
}

const BORING_IMAGE = /icon|logo|flag|symbol|commons-|wiki|edit|question_book|padlock|disambig|stub|ambox|crystal_clear|nuvola|portal|audio|speaker|sound|map_marker|signature/i;

export function parseImagesResponse(json: unknown, limit = 8): WikiImage[] {
  const out: WikiImage[] = [];
  for (const p of arr(obj(obj(json).query).pages)) {
    const o = obj(p);
    const title = str(o.title) ?? '';
    const info = obj(arr(o.imageinfo)[0]);
    const mime = str(info.mime) ?? '';
    const url = fixUrl(str(info.thumburl) ?? str(info.url));
    if (!url || !/image\/(jpeg|png)/.test(mime) || BORING_IMAGE.test(title)) continue;
    out.push({ url, title: title.replace(/^File:/, '').replace(/\.\w+$/, '') });
    if (out.length >= limit) break;
  }
  return out;
}

export async function searchWiki(q: string, lang: Lang = 'simple', limit = 8): Promise<WikiHit[]> {
  const json = await getJson(`${HOST[lang]}/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=${limit}`);
  return parseSearchResponse(json).map((h) => ({ ...h, lang }));
}

/** Search Simple English first; top up from English Wikipedia when Simple has few matches. */
export async function searchBoth(q: string): Promise<WikiHit[]> {
  const simple = await searchWiki(q, 'simple', 8);
  if (simple.length >= 5) return simple;
  const en = await searchWiki(q, 'en', 8 - simple.length).catch(() => []);
  const have = new Set(simple.map((h) => h.title.toLowerCase()));
  return [...simple, ...en.filter((h) => !have.has(h.title.toLowerCase()))];
}

async function articleFrom(lang: Lang, title: string) {
  const t = encodeURIComponent(title);
  const base = `${HOST[lang]}/w/api.php?format=json&formatversion=2&origin=*`;
  const page = parseArticleResponse(
    await getJson(`${base}&action=query&redirects=1&prop=extracts|pageimages|description&explaintext=1&exsectionformat=wiki&piprop=thumbnail&pithumbsize=800&titles=${t}`),
  );
  return page;
}

export async function fetchArticle(title: string, prefer: Lang = 'simple'): Promise<WikiArticle> {
  let lang: Lang = prefer;
  let page = await articleFrom(lang, title);
  if (lang === 'simple' && (!page || page.extract.length < 400)) {
    const en = await articleFrom('en', title).catch(() => null);
    if (en && (!page || en.extract.length > page.extract.length)) {
      page = en;
      lang = 'en';
    }
  }
  if (!page) throw new Error('No article found');
  const t = encodeURIComponent(page.title);
  const base = `${HOST[lang]}/w/api.php?format=json&formatversion=2&origin=*`;
  const [images, related] = await Promise.all([
    getJson(`${base}&action=query&generator=images&gimlimit=30&titles=${t}&prop=imageinfo&iiprop=url|mime&iiurlwidth=640`)
      .then((j) => parseImagesResponse(j))
      .catch(() => []),
    getJson(`${base}&action=query&list=search&srsearch=${encodeURIComponent(`morelike:${page.title}`)}&srlimit=6&srnamespace=0&srprop=`)
      .then((j) => arr(obj(obj(j).query).search).map((s) => str(obj(s).title)).filter((s): s is string => !!s))
      .catch(() => [] as string[]),
  ]);
  return {
    title: page.title,
    lang,
    description: page.description,
    extract: page.extract,
    thumb: page.thumb,
    images,
    related,
    url: `${HOST[lang]}/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    fetchedAt: Date.now(),
  };
}
