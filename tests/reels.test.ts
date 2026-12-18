import { test } from 'node:test';
import assert from 'node:assert/strict';
import { library } from '../src/content/index';
import { speakable, voiceKey } from '../src/voice/speakable';
import { estimateMs, reelFor, voiceLines, FEEDBACK } from '../src/voice/script';
import { buildFeed, FEED_TABS } from '../src/engine/feed';
import type { LessonProgress } from '../src/engine/progress';

test('speakable spells out symbols for the voice', () => {
  assert.equal(speakable('₹1,200 in the ratio 3 : 5'), '1200 rupees in the ratio 3 to 5');
  assert.equal(speakable('a × b ÷ c = 12'), 'a times b divided by c equals 12');
  assert.equal(speakable('25% of 80'), '25 percent of 80');
  assert.equal(speakable('CO₂ and H₂O'), 'C O 2 and H 2 O');
  assert.equal(speakable('a² + b² = c²'), 'a squared plus b squared equals c squared');
  assert.equal(speakable('sin 30° = ½'), 'sin 30 degrees equals a half');
  assert.equal(speakable('√2 ≈ 1.41'), 'root 2 about 1.41');
});

test('every spoken line is free of symbols a voice would stumble on', () => {
  const lines = voiceLines(library.lessons);
  const odd = /[₹×÷=²³√π°≈→⇒−⁺⁻₀-₉½¼¾%]/;
  for (const l of lines) {
    assert.ok(!odd.test(l.say), `${l.key}: "${l.say}"`);
    assert.ok(l.say.length > 3 && l.say.length < 400, l.key);
    assert.match(l.key, /^[a-zA-Z0-9_-]+$/);
  }
  assert.equal(new Set(lines.map((l) => l.key)).size, lines.length, 'voice keys are unique');
  assert.equal(lines.filter((l) => l.key.startsWith('fb-')).length, FEEDBACK.ok.length + FEEDBACK.no.length);
});

test('every lesson makes a playable reel that ends with a question', () => {
  for (const lesson of library.lessons) {
    const reel = reelFor(lesson);
    assert.ok(reel.segments.length >= 4, `${lesson.id} has scenes`);
    assert.ok(reel.questions.length >= 1, `${lesson.id} has a tappable question`);
    for (const q of reel.questions) assert.notEqual(q.question.type, 'numeric');
    for (const s of reel.segments) assert.ok(s.captionShare > 0 && s.captionShare <= 1);
    const secs = reel.segments.reduce((a, s) => a + estimateMs(s.caption + (s.kai ?? '')), 0) / 1000;
    assert.ok(secs > 15 && secs < 120, `${lesson.id} reel length ${secs}s`);
  }
  assert.equal(voiceKey('arith-ratio:q1'), 'arith-ratio_q1');
});

const groupOf = (s: string) => library.subject(s)?.group;

test('subject tabs play their lessons from easiest to hardest', () => {
  for (const tab of FEED_TABS.filter((t) => t.id !== 'foryou')) {
    const ids = buildFeed({ lessons: library.lessons, tab: tab.id, groupOf, progress: new Map(), reviewLessons: [], seed: 1 });
    assert.ok(ids.length > 0, `${tab.label} has reels`);
    const levels = ids.map((id) => ['foundation', 'intermediate', 'advanced'].indexOf(library.lesson(id)!.level));
    assert.deepEqual(levels, [...levels].sort((a, b) => a - b));
    for (const id of ids) assert.equal(groupOf(library.lesson(id)!.subjectId), tab.id);
  }
});

test('For You mixes subjects, includes every reel once, and slips in reviews', () => {
  const all = library.lessons.map((l) => l.id);
  const progress = new Map<string, LessonProgress>();
  const done = all.slice(0, 5);
  for (const id of done) progress.set(id, { lessonId: id, status: 'completed', openedAt: 0, completedAt: 1, bestScore: null, attempts: 0, updatedAt: 1 });
  const reviews = [all[10], all[20]];
  const ids = buildFeed({ lessons: library.lessons, tab: 'foryou', groupOf, progress, reviewLessons: reviews, seed: 42 });
  assert.equal(ids.length, all.length);
  assert.equal(new Set(ids).size, all.length);
  assert.equal(ids.indexOf(reviews[0]), 1, 'first review comes right after the first new reel');
  for (const id of done) assert.ok(ids.indexOf(id) >= all.length - done.length, 'finished reels go last');
  const fresh = ids.slice(0, 12).map((id) => library.lesson(id)!.subjectId);
  let repeats = 0;
  for (let i = 1; i < fresh.length; i++) if (fresh[i] === fresh[i - 1]) repeats++;
  assert.ok(repeats <= 2, `consecutive reels mostly change subject (${repeats} repeats)`);
  const again = buildFeed({ lessons: library.lessons, tab: 'foryou', groupOf, progress, reviewLessons: reviews, seed: 42 });
  assert.deepEqual(again, ids, 'same seed, same order');
});
