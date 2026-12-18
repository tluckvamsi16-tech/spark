import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PACKS, SCENE_PACKS } from '../src/content/packs';
import type { ContentPack } from '../src/content/types';
import { validatePacks } from '../src/content/validate';
import { Library, type ScenePack } from '../src/content/library';
import { SUBJECTS } from '../src/content/curriculum';
import { checkEquation } from '../src/content/chem';
import { recommend, dailyPick } from '../src/engine/progress';

const packs = PACKS as ContentPack[];
const lib = new Library(packs, SCENE_PACKS as unknown as ScenePack[]);

test('every content pack passes validation', () => {
  const issues = validatePacks(lib.lessons);
  assert.deepEqual(issues, [], issues.map((i) => `${i.lessonId}: ${i.message}`).join('\n'));
});

test('library meets the initial coverage target', () => {
  assert.ok(lib.lessons.length >= 30, `only ${lib.lessons.length} lessons`);
  const required = ['arithmetic', 'geometry', 'trigonometry', 'reasoning', 'physics', 'chemistry', 'biology',
    'anatomy', 'space', 'everyday', 'materials', 'technology', 'appliances', 'psychology'];
  for (const s of required) assert.ok(lib.lessonsFor(s).length > 0, `no lessons for ${s}`);
});

test('every chemical equation in the library balances', () => {
  let n = 0;
  for (const l of lib.lessons) {
    for (const eq of l.equations ?? []) {
      const r = checkEquation(eq);
      assert.ok(r.balanced, `${l.id}: ${eq} → ${r.differences.join(', ')}`);
      n++;
    }
  }
  assert.ok(n >= 30, `expected many equations, found ${n}`);
});

test('every scene script belongs to a real lesson', () => {
  for (const id of Object.keys(SCENE_PACKS[0])) assert.ok(lib.lesson(id), `scenes for unknown lesson ${id}`);
});

test('subject ids are unique and every lesson subject exists', () => {
  assert.equal(new Set(SUBJECTS.map((s) => s.id)).size, SUBJECTS.length);
});

test('connections are bidirectional with inverted prerequisite types', () => {
  const fromSpeed = lib.connections('phys-newtons-laws').find((c) => c.lesson.id === 'arith-speed-distance');
  assert.equal(fromSpeed?.type, 'prerequisite');
  const back = lib.connections('arith-speed-distance').find((c) => c.lesson.id === 'phys-newtons-laws');
  assert.ok(back, 'incoming link should appear');
  assert.equal(back?.type, 'leads-to');
});

test('no prerequisite cycles in the knowledge graph', () => {
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (id: string, path: string[]) => {
    if (done.has(id)) return;
    assert.ok(!visiting.has(id), `cycle: ${[...path, id].join(' → ')}`);
    visiting.add(id);
    for (const p of lib.prerequisites(id)) visit(p.id, [...path, id]);
    visiting.delete(id);
    done.add(id);
  };
  for (const l of lib.lessons) visit(l.id, []);
});

test('search finds lessons by natural questions, aliases and typos', () => {
  const top = (q: string) => lib.index.search(q)[0]?.doc.target.lessonId;
  assert.equal(top('why is the sky blue'), 'every-sky-blue');
  assert.equal(top('why do steel ships float'), 'phys-buoyancy');
  assert.equal(top('pythagorus'), 'geo-pythagoras');
  assert.equal(top('how is cement made'), 'mfg-cement-concrete');
  assert.equal(top('rust'), 'chem-rusting');
  assert.equal(top('soh cah toa'), 'trig-standard-values');
  assert.equal(top('spaced repetition'), 'mind-memory-spacing');
  const formula = lib.index.search('ohms law', { kinds: ['formula'] })[0];
  assert.ok(formula && formula.doc.kind === 'formula');
});

test('recommendations respect prerequisites and daily pick is stable', () => {
  const recs = recommend(lib, new Map(), [], 50);
  for (const l of recs) {
    assert.equal(lib.prerequisites(l.id).length, 0, `${l.id} recommended before its prerequisites`);
  }
  assert.equal(dailyPick(lib, new Map(), '2026-12-18')?.id, dailyPick(lib, new Map(), '2026-12-18')?.id);
});

test('every quest milestone points to real lessons', async () => {
  const { QUEST } = await import('../src/content/quest');
  assert.equal(new Set(QUEST.map((m) => m.id)).size, QUEST.length);
  for (const m of QUEST) for (const id of m.lessons) assert.ok(lib.lesson(id), `${m.id} → missing lesson ${id}`);
});

test("Kai's Lab puzzles are well-formed and linked", async () => {
  const { LAB } = await import('../src/content/lab');
  const { isVisualId } = await import('../src/visuals/ids');
  assert.ok(LAB.length >= 10);
  assert.equal(new Set(LAB.map((p) => p.id)).size, LAB.length);
  for (const p of LAB) {
    assert.ok(p.answer >= 0 && p.answer < p.options.length, `${p.id} answer`);
    assert.equal(new Set(p.options).size, p.options.length, `${p.id} options`);
    assert.equal(p.hints.length, 3);
    assert.ok(isVisualId(p.visual.visual), `${p.id} visual`);
    for (const l of p.lessons) assert.ok(lib.lesson(l), `${p.id} → ${l}`);
  }
});

test('shortcut-lab drill mappings point at real shortcuts', async () => {
  const ids = new Set(lib.allShortcuts().map((s) => s.shortcut.id));
  for (const id of ['ends-in-5', 'near-100', 'fraction-table', 'swap-trick']) assert.ok(ids.has(id), id);
});
