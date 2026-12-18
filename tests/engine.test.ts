import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isCorrect, parseNumber, scoreSession, shuffle } from '../src/engine/quiz';
import { DAY_MS, newCard, nextEase, qualityFor, review, RELEARN_MINUTES, MIN_EASE } from '../src/engine/srs';
import { SearchIndex, editDistance, tokenize, type SearchDoc } from '../src/engine/search';
import {
  averageSpeedEqualDistances, digitalRoot, divisibleBy11, divisibleBy3, divisibleBy4, divisibleBy7, divisibleBy8,
  divisibleBy9, generateSprint, kmhToMs, squareEndingIn5, squareNearBase, successivePercent, times11TwoDigit,
  times5, times25, squareNear50,
  type DrillKind,
} from '../src/engine/mentalMath';
import { currentStreak, dayKey, lessonMastery, isMastered, weakSubjects } from '../src/engine/progress';
import { checkEquation, parseSpecies } from '../src/content/chem';
import type { Question } from '../src/content/types';

// ───────── Quiz scoring ─────────
test('parseNumber handles plain, negative, comma, fraction and junk input', () => {
  assert.equal(parseNumber('42'), 42);
  assert.equal(parseNumber(' -3.5 '), -3.5);
  assert.equal(parseNumber('−7'), -7);
  assert.equal(parseNumber('12,100'), 12100);
  assert.equal(parseNumber('3/4'), 0.75);
  assert.equal(parseNumber('1/0'), null);
  assert.equal(parseNumber('abc'), null);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('1.2.3'), null);
});

test('isCorrect checks each question type', () => {
  const mcq: Question = { id: 'x:1', type: 'mcq', prompt: 'p', options: ['a', 'b'], answer: 1, explanation: 'because', difficulty: 1 };
  assert.equal(isCorrect(mcq, { type: 'mcq', choice: 1 }), true);
  assert.equal(isCorrect(mcq, { type: 'mcq', choice: 0 }), false);
  const num: Question = { id: 'x:2', type: 'numeric', prompt: 'p', answer: 17.32, tolerance: 0.05, explanation: 'because', difficulty: 1 };
  assert.equal(isCorrect(num, { type: 'numeric', value: '17.3' }), true);
  assert.equal(isCorrect(num, { type: 'numeric', value: '17.4' }), false);
  const exact: Question = { id: 'x:3', type: 'numeric', prompt: 'p', answer: 0.3, explanation: 'because', difficulty: 1 };
  assert.equal(isCorrect(exact, { type: 'numeric', value: String(0.1 + 0.2) }), true);
  const tf: Question = { id: 'x:4', type: 'truefalse', prompt: 'p', answer: false, explanation: 'because', difficulty: 1 };
  assert.equal(isCorrect(tf, { type: 'truefalse', value: false }), true);
  assert.equal(isCorrect(tf, { type: 'mcq', choice: 0 }), false);
});

test('scoreSession computes accuracy, percent and timing', () => {
  const s = scoreSession([
    { questionId: 'a', correct: true, ms: 1000 },
    { questionId: 'b', correct: false, ms: 3000 },
    { questionId: 'c', correct: true, ms: 2000 },
  ]);
  assert.equal(s.correct, 2);
  assert.equal(s.total, 3);
  assert.equal(s.percent, 67);
  assert.equal(s.avgMs, 2000);
  assert.deepEqual(scoreSession([]), { total: 0, correct: 0, accuracy: 0, percent: 0, totalMs: 0, avgMs: 0 });
});

test('shuffle is a deterministic permutation', () => {
  const a = shuffle([1, 2, 3, 4, 5, 6], 42);
  assert.deepEqual([...a].sort(), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(a, shuffle([1, 2, 3, 4, 5, 6], 42));
});

// ───────── Spaced repetition ─────────
test('SM-2 intervals grow 1 → 6 → 6×EF and reset on a lapse', () => {
  const t0 = 1_000_000;
  let c = newCard('q', 'l', t0);
  c = review(c, 5, t0);
  assert.equal(c.intervalDays, 1);
  assert.equal(c.dueAt, t0 + DAY_MS);
  c = review(c, 5, t0);
  assert.equal(c.intervalDays, 6);
  const ease = c.ease;
  c = review(c, 4, t0);
  assert.equal(c.intervalDays, Math.round(6 * nextEase(ease, 4) * 10) / 10);
  c = review(c, 1, t0);
  assert.equal(c.repetitions, 0);
  assert.equal(c.lapses, 1);
  assert.equal(c.lastCorrect, false);
  assert.equal(c.dueAt, t0 + RELEARN_MINUTES * 60_000);
});

test('SM-2 ease never drops below 1.3 and rises on perfect answers', () => {
  let e = 2.5;
  for (let i = 0; i < 20; i++) e = nextEase(e, 0);
  assert.equal(e, MIN_EASE);
  assert.ok(nextEase(2.5, 5) > 2.5);
  assert.equal(nextEase(2.5, 4), 2.5);
});

test('qualityFor maps correctness and speed', () => {
  assert.equal(qualityFor(false, 1000), 1);
  assert.equal(qualityFor(true, 5000), 5);
  assert.equal(qualityFor(true, 60000), 4);
});

// ───────── Search ─────────
const docs: SearchDoc[] = [
  { id: 'lesson:a', kind: 'lesson', title: 'Why ships float', subtitle: '', target: { lessonId: 'a' }, fields: [{ text: 'Why ships float buoyancy Archimedes', weight: 5 }] },
  { id: 'lesson:b', kind: 'lesson', title: "Ohm's law", subtitle: '', target: { lessonId: 'b' }, fields: [{ text: "Ohm's law voltage current resistance", weight: 5 }] },
  { id: 'lesson:c', kind: 'lesson', title: 'Trigonometric values', subtitle: '', target: { lessonId: 'c' }, fields: [{ text: 'trigonometry standard values sine cosine', weight: 5 }] },
  { id: 'formula:d', kind: 'formula', title: 'Buoyant force', subtitle: '', target: { lessonId: 'a' }, fields: [{ text: 'buoyant force density volume', weight: 5 }] },
];
const idx = new SearchIndex(docs);

test('search finds exact, prefix, synonym and misspelled queries', () => {
  assert.equal(idx.search('ships')[0].doc.id, 'lesson:a');
  assert.equal(idx.search('resist')[0].doc.id, 'lesson:b'); // prefix
  assert.equal(idx.search('boat')[0].doc.id, 'lesson:a'); // synonym ship/boat
  assert.equal(idx.search('trig')[0].doc.id, 'lesson:c'); // synonym + prefix
  assert.equal(idx.search('buoyncy')[0].doc.id, 'lesson:a'); // typo
  assert.equal(idx.search('archimdes')[0].doc.id, 'lesson:a'); // typo
  assert.deepEqual(idx.search('the of and'), []);
  assert.ok(idx.search('buoyant', { kinds: ['formula'] }).every((h) => h.doc.kind === 'formula'));
});

test('editDistance counts transpositions as one edit', () => {
  assert.equal(editDistance('teh', 'the', 2), 1);
  assert.equal(editDistance('kitten', 'sitting', 3), 3);
  assert.equal(editDistance('abc', 'xyz12345', 2), 3);
  assert.deepEqual(tokenize('Why do Ships float?'), ['ship', 'float']);
});

// ───────── Mental maths shortcuts vs plain arithmetic ─────────
test('squares ending in 5 match n²', () => {
  for (let n = 5; n <= 9995; n += 10) assert.equal(squareEndingIn5(n), n * n);
  assert.throws(() => squareEndingIn5(12));
});

test('squares near a base match n²', () => {
  for (let n = 80; n <= 120; n++) assert.equal(squareNearBase(n, 100), n * n);
  for (let n = 980; n <= 1020; n++) assert.equal(squareNearBase(n, 1000), n * n);
});

test('×5, ×25 and near-50 tricks match plain arithmetic', () => {
  for (let n = 0; n <= 5000; n++) {
    assert.equal(times5(n), n * 5);
    assert.equal(times25(n), n * 25);
  }
  for (let n = 30; n <= 70; n++) assert.equal(squareNear50(n), n * n);
});

test('×11 trick matches for every two-digit number', () => {
  for (let n = 10; n <= 99; n++) assert.equal(times11TwoDigit(n), n * 11);
});

test('divisibility rules agree with the modulo operator', () => {
  for (let n = 0; n <= 20000; n++) {
    assert.equal(divisibleBy3(n), n % 3 === 0, `3 | ${n}`);
    assert.equal(divisibleBy9(n), n % 9 === 0, `9 | ${n}`);
    assert.equal(divisibleBy4(n), n % 4 === 0, `4 | ${n}`);
    assert.equal(divisibleBy8(n), n % 8 === 0, `8 | ${n}`);
    assert.equal(divisibleBy11(n), n % 11 === 0, `11 | ${n}`);
    assert.equal(divisibleBy7(n), n % 7 === 0, `7 | ${n}`);
  }
  assert.equal(digitalRoot(987654), 3);
});

test('percentage and speed shortcuts', () => {
  assert.equal(successivePercent(20, -20), -4);
  assert.ok(Math.abs(successivePercent(10, 10) - 21) < 1e-12);
  assert.equal(averageSpeedEqualDistances(40, 60), 48);
  assert.equal(kmhToMs(72), 20);
});

test('generated sprint answers are correct and reproducible', () => {
  const kinds: DrillKind[] = ['add', 'subtract', 'times11', 'square5', 'nearBase', 'percent', 'kmh', 'times5', 'times25', 'near50'];
  const a = generateSprint(kinds, 200, 7);
  assert.deepEqual(a, generateSprint(kinds, 200, 7));
  for (const d of a) {
    assert.ok(Number.isInteger(d.answer), `${d.prompt} should have a whole-number answer`);
    const p = d.prompt.replace('−', '-');
    let expected: number;
    if (/^\d+ \+ \d+$/.test(p)) expected = p.split(' + ').map(Number).reduce((x, y) => x + y);
    else if (/^\d+ - \d+$/.test(p)) { const [x, y] = p.split(' - ').map(Number); expected = x - y; }
    else if (/× 11$/.test(p)) expected = parseInt(p) * 11;
    else if (/× 5$/.test(p)) expected = parseInt(p) * 5;
    else if (/× 25$/.test(p)) expected = parseInt(p) * 25;
    else if (/²$/.test(p)) expected = parseInt(p) ** 2;
    else if (/% of/.test(p)) { const [pc, base] = p.split('% of ').map(Number); expected = (pc * base) / 100; }
    else expected = (parseInt(p) * 1000) / 3600;
    assert.ok(Math.abs(d.answer - expected) < 1e-9, `${d.prompt} = ${d.answer}, expected ${expected}`);
  }
});

// ───────── Progress ─────────
test('streaks count consecutive days and survive until end of next day', () => {
  assert.equal(currentStreak(['2026-12-16', '2026-12-17', '2026-12-18'], '2026-12-18'), 3);
  assert.equal(currentStreak(['2026-12-16', '2026-12-17'], '2026-12-18'), 2);
  assert.equal(currentStreak(['2026-12-15', '2026-12-17'], '2026-12-18'), 1);
  assert.equal(currentStreak([], '2026-12-18'), 0);
  assert.equal(currentStreak(['2026-02-28', '2026-03-01'], '2026-03-01'), 2);
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59).getTime()), '2026-01-05');
});

test('mastery and weak subjects', () => {
  const base = { lessonId: 'l', openedAt: 0, completedAt: null, attempts: 0, updatedAt: 0 };
  assert.equal(lessonMastery(undefined), 0);
  assert.equal(lessonMastery({ ...base, status: 'opened', bestScore: null }), 0.1);
  assert.equal(lessonMastery({ ...base, status: 'completed', bestScore: null }), 0.5);
  assert.equal(lessonMastery({ ...base, status: 'completed', bestScore: 1 }), 1);
  assert.equal(isMastered({ ...base, status: 'completed', bestScore: 0.8 }), true);
  assert.equal(isMastered({ ...base, status: 'opened', bestScore: 1 }), false);
  const weak = weakSubjects([
    { subjectId: 'a', answered: 10, correct: 5 },
    { subjectId: 'b', answered: 10, correct: 9 },
    { subjectId: 'c', answered: 3, correct: 0 },
    { subjectId: 'd', answered: 10, correct: 2 },
  ]);
  assert.deepEqual(weak.map((w) => w.subjectId), ['d', 'a']);
});

// ───────── Chemistry ─────────
test('equation checker parses species and detects imbalance', () => {
  assert.deepEqual(parseSpecies('Ca(OH)₂'), { Ca: 1, O: 2, H: 2 });
  assert.deepEqual(parseSpecies('CuSO4·5H2O'), { Cu: 1, S: 1, O: 9, H: 10 });
  assert.deepEqual(parseSpecies('Fe³⁺'), { Fe: 1, '+': 3 });
  assert.equal(checkEquation('CH₄ + 2O₂ → CO₂ + 2H₂O').balanced, true);
  assert.equal(checkEquation('CH4 + O2 -> CO2 + H2O').balanced, false);
  assert.equal(checkEquation('Fe³⁺ + 3OH⁻ → Fe(OH)₃').balanced, true);
  assert.equal(checkEquation('Fe²⁺ → Fe³⁺ + e⁻').balanced, true);
  assert.equal(checkEquation('Fe²⁺ → Fe³⁺').balanced, false);
  assert.equal(checkEquation('CaCO₃ → CaO + CO₂ [heat, ~900 °C]').balanced, true);
});
