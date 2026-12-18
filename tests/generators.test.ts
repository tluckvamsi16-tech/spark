import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENERATOR_KINDS, generateOne, generateTest, shiftWord } from '../src/engine/generators';
import { isCorrect } from '../src/engine/quiz';
import type { Question } from '../src/content/types';
import { PACKS, SCENE_PACKS } from '../src/content/packs';
import { Library, type ScenePack } from '../src/content/library';
import type { ContentPack } from '../src/content/types';

const nums = (s: string) => (s.replace(/,/g, '').match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const SEEDS = 400;

/** Independent re-derivation of answers from the prompt text. */
const CHECK: Record<string, (q: Question) => number | undefined> = {
  percentOf: (q) => { const [p, n] = nums(q.prompt); return (p * n) / 100; },
  percentChange: (q) => { const [a, b] = nums(q.prompt); return (Math.abs(b - a) / a) * 100; },
  profitSP: (q) => { const [cp, p] = nums(q.prompt); return cp * (1 + (q.prompt.includes('loss') ? -p : p) / 100); },
  discountCP: (q) => { const [mp, d, p] = nums(q.prompt); return (mp * (1 - d / 100)) / (1 + p / 100); },
  simpleInterest: (q) => { const [P, r, t] = nums(q.prompt); return (P * r * t) / 100; },
  compoundAmount: (q) => { const [P, r] = nums(q.prompt); return Math.round(P * (1 + r / 100) ** 2 * 100) / 100; },
  ciMinusSi: (q) => { const [P, r] = nums(q.prompt); return P * (r / 100) ** 2; },
  trainPlatform: (q) => { const [L, v, P] = nums(q.prompt); return (L + P) / ((v * 5) / 18); },
  relativeSpeed: (q) => { const [L1, L2, v1, v2] = nums(q.prompt); const rel = q.prompt.includes('towards') ? v1 + v2 : Math.abs(v1 - v2); return (L1 + L2) / ((rel * 5) / 18); },
  timeWork: (q) => { const [a, b] = nums(q.prompt); return 1 / (1 / a + 1 / b); },
  pipes: (q) => { const [a, b] = nums(q.prompt); return 1 / (1 / a - 1 / b); },
  ratioShare: (q) => { const [N, a, b] = nums(q.prompt); return (N * Math.max(a, b)) / (a + b); },
  averageReplace: (q) => { const [n, avg, out] = nums(q.prompt); return (n * avg - out) / (n - 1); },
  squares: (q) => { const [n] = nums(q.prompt); return n * n; },
  pythagoras: (q) => { const [x, y] = nums(q.prompt); return q.prompt.includes('hypotenuse ') && q.prompt.includes('leg') && q.prompt.indexOf('hypotenuse') < q.prompt.indexOf('leg') ? Math.sqrt(x * x - y * y) : Math.hypot(x, y); },
  circleArea: (q) => { const [r] = nums(q.prompt); return (22 / 7) * r * r; },
  cylinderVolume: (q) => { const [r, h] = nums(q.prompt); return (22 / 7) * r * r * h; },
  inscribedAngle: (q) => nums(q.prompt)[0] / 2,
  direction: (q) => { const [a, b] = nums(q.prompt); return Math.hypot(a, b); },
};

test('every generator produces valid, self-consistent questions', () => {
  for (const g of GENERATOR_KINDS) {
    for (let s = 1; s <= SEEDS; s++) {
      const { question: q } = generateOne(g.kind, s);
      assert.ok(q.prompt.length > 10 && q.explanation.length > 10, `${g.kind}#${s} text`);
      if (q.type === 'mcq') {
        assert.equal(q.options.length, 4, `${g.kind}#${s} options`);
        assert.equal(new Set(q.options).size, 4, `${g.kind}#${s} duplicate options: ${q.options}`);
        assert.ok(q.options.every((o) => !/\(\d\)$/.test(o)), `${g.kind}#${s} fallback option used`);
        assert.ok(q.answer >= 0 && q.answer < 4);
      } else if (q.type === 'numeric') {
        assert.ok(Number.isFinite(q.answer), `${g.kind}#${s} answer`);
        const expect = CHECK[g.kind]?.(q);
        if (expect !== undefined) {
          assert.ok(Math.abs(expect - q.answer) <= (q.tolerance ?? 0) + 1e-6, `${g.kind}#${s}: "${q.prompt}" gave ${q.answer}, expected ${expect}`);
        }
        // Must be answerable exactly with what the user can type.
        assert.ok(isCorrect(q, { type: 'numeric', value: String(q.answer) }));
      }
    }
  }
});

test('coding questions use a consistent letter shift', () => {
  assert.equal(shiftWord('STONE', 1), 'TUPOF');
  assert.equal(shiftWord('ZEBRA', 2), 'BGDTC');
  assert.equal(shiftWord('APPLE', -1), 'ZOOKD');
  for (let s = 1; s <= 200; s++) {
    const { question: q } = generateOne('coding', s);
    if (q.type !== 'mcq') continue;
    const m = q.prompt.match(/In a code, (\w+) is written as (\w+)\. How is (\w+) written/);
    assert.ok(m);
    const k = (m![2].charCodeAt(0) - m![1].charCodeAt(0) + 26) % 26;
    assert.equal(q.options[q.answer], shiftWord(m![3], k));
  }
});

test('number series answers follow their stated rule', () => {
  for (let s = 1; s <= 300; s++) {
    const { question: q } = generateOne('series', s);
    if (q.type !== 'numeric') continue;
    const t = q.prompt.replace('Find the next term: ', '').replace(', ?', '').split(', ').map(Number);
    const d = t.slice(1).map((v, i) => v - t[i]);
    const d2 = d.slice(1).map((v, i) => v - d[i]);
    const candidates = [
      t[4] + d[3], // arithmetic
      t[4] + d[3] + d2[2], // quadratic
      t[4] * (t[4] / t[3]), // geometric
      t[4] + t[3], // fibonacci-like
      t[4] * 2 + (t[4] - 2 * t[3]), // ×2 + c
    ];
    assert.ok(candidates.some((x) => Math.abs(x - q.answer) < 1e-9), `series #${s}: ${q.prompt} → ${q.answer}`);
  }
});

test('practice tests spread topics and respect section and difficulty', () => {
  const t = generateTest({ section: 'quant', count: 20, seed: 9 });
  assert.equal(t.length, 20);
  assert.ok(t.every((q) => GENERATOR_KINDS.find((g) => g.kind === q.kind)?.section === 'quant'));
  for (let i = 1; i < t.length; i++) assert.notEqual(t[i].kind, t[i - 1].kind);
  assert.ok(new Set(t.map((q) => q.topic)).size >= 5);
  assert.equal(new Set(t.map((q) => q.question.id)).size, 20);
  const r = generateTest({ section: 'reasoning', count: 10, seed: 3 });
  assert.ok(r.every((q) => GENERATOR_KINDS.find((g) => g.kind === q.kind)?.section === 'reasoning'));
  assert.deepEqual(generateTest({ section: 'mixed', count: 15, seed: 5 }).map((q) => q.question.prompt), generateTest({ section: 'mixed', count: 15, seed: 5 }).map((q) => q.question.prompt));
});

test('every generator links to a real lesson', () => {
  const lib = new Library(PACKS as ContentPack[], SCENE_PACKS as unknown as ScenePack[]);
  for (const g of GENERATOR_KINDS) assert.ok(lib.lesson(g.lessonId), `${g.kind} → missing lesson ${g.lessonId}`);
});
