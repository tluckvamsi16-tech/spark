import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCards, clean, clozeQuestions, keyTerms, listTrick, parseSections, sentences, type WikiArticle } from '../src/explore/text';
import { parseArticleResponse, parseSearchResponse } from '../src/explore/wiki';

const extract = readFileSync(new URL('./fixtures/solar-system.txt', import.meta.url), 'utf8');
const article: WikiArticle = {
  title: 'Solar System', lang: 'simple', extract, images: [{ url: 'https://upload.example/a.jpg', title: 'a' }],
  related: ['Planet', 'Sun'], url: 'https://simple.wikipedia.org/wiki/Solar_System', fetchedAt: 0,
};

test('sections: keeps the article body, drops reference sections', () => {
  const s = parseSections(extract);
  assert.deepEqual(s.map((x) => x.heading), ['', 'Planets', 'The Sun', 'Moons']);
});

test('clean and sentences handle brackets and abbreviations', () => {
  assert.equal(clean('The Sun is a star (a huge ball of hot gas). Hi[1].'), 'The Sun is a star. Hi.');
  assert.deepEqual(sentences('Dr. Galileo saw it in 1610. It was 4.6 km away. Done.'), ['Dr. Galileo saw it in 1610.', 'It was 4.6 km away.', 'Done.']);
  assert.deepEqual(sentences('The U.S. is big. Yes.'), ['The U.S. is big.', 'Yes.']);
});

test('finds a list and makes a first-letter memory trick', () => {
  const t = listTrick(sentences(clean(extract)));
  assert.ok(t);
  assert.deepEqual(t.items, ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']);
  assert.equal(t.letters, 'M · V · E · M · J · S · U · N');
});

test('key terms are repeated content words, not filler or the title', () => {
  const terms = keyTerms('Solar System', clean(extract));
  assert.ok(terms.includes('planets'));
  assert.ok(!terms.some((t) => t === 'saturn'), 'proper nouns keep their capital');
  assert.ok(!terms.includes('solar') && !terms.includes('about'));
});

test('fill-in-the-blank questions hide a real number or term and include the right answer once', () => {
  const qs = clozeQuestions(['Light from the Sun takes about 8 minutes to reach Earth.', 'Saturn has more than 140 known moons.'], ['planets', 'moons', 'gravity', 'orbits'], 'Solar System');
  assert.equal(qs.length, 2);
  for (const q of qs) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.prompt.includes('_____'));
    assert.equal(q.source.replace(q.options[q.answer], '_____'), q.prompt);
  }
});

test('builds a full explainer: intro, points, facts, trick, quiz, end', () => {
  const cards = buildCards(article);
  const kinds = cards.map((c) => c.kind);
  assert.equal(kinds[0], 'intro');
  assert.equal(kinds[kinds.length - 1], 'end');
  for (const k of ['point', 'facts', 'trick', 'quiz'] as const) assert.ok(kinds.includes(k), k);
  for (const c of cards) {
    assert.ok(c.say.length > 0);
    assert.ok(c.text.length <= 310, c.title);
    assert.ok(!c.text.includes('('), 'brackets removed');
  }
  assert.ok(cards.every((c) => !/Related pages|Other websites/.test(c.title)));
});

test('parses Wikipedia API responses', () => {
  const s = parseSearchResponse({ pages: [{ key: 'Black_hole', title: 'Black hole', description: 'region of spacetime', excerpt: 'A <span class="searchmatch">black</span> hole', thumbnail: { url: '//upload.wikimedia.org/x.jpg' } }] });
  assert.deepEqual(s[0], { title: 'Black hole', description: 'region of spacetime', thumb: 'https://upload.wikimedia.org/x.jpg' });
  const a = parseArticleResponse({ query: { pages: [{ title: 'Black hole', description: 'd', extract: 'Text.', thumbnail: { source: 'https://u/t.jpg' } }] } });
  assert.deepEqual(a, { title: 'Black hole', description: 'd', extract: 'Text.', thumb: 'https://u/t.jpg' });
  assert.equal(parseArticleResponse({ query: { pages: [{ title: 'Nope', missing: true }] } }), null);
});

test('memory trick prefers a real list over a phrase that only looks like one', () => {
  const t = listTrick([
    'A volcano is an opening where hot melted rock, ash and gases escape from below.',
    'There are three main types: shield volcanoes, cinder cones and stratovolcanoes.',
  ]);
  assert.deepEqual(t?.items, ['shield volcanoes', 'cinder cones', 'stratovolcanoes']);
});
