import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nodeDriver } from './helpers/nodeDriver';
import { migrate, SCHEMA_VERSION } from '../src/db/migrations';
import { Repository, DEFAULT_SETTINGS, parseBackup } from '../src/db/repository';
import { DAY_MS } from '../src/engine/srs';
import { dayKey } from '../src/engine/progress';

async function setup(start = new Date(2026, 11, 18, 9).getTime()) {
  const db = nodeDriver();
  let now = start;
  const clock = { now: () => now, advance: (ms: number) => (now += ms) };
  assert.equal(await migrate(db), SCHEMA_VERSION);
  return { db, repo: new Repository(db, clock.now), clock };
}

test('migrations are idempotent', async () => {
  const { db } = await setup();
  assert.equal(await migrate(db), SCHEMA_VERSION);
});

test('settings persist with defaults for missing keys', async () => {
  const { repo } = await setup();
  assert.deepEqual(await repo.getSettings(), DEFAULT_SETTINGS);
  await repo.setSetting('themeMode', 'dark');
  await repo.setSetting('textScale', 1.15);
  const s = await repo.getSettings();
  assert.equal(s.themeMode, 'dark');
  assert.equal(s.textScale, 1.15);
  assert.equal(s.dailyQuestionGoal, DEFAULT_SETTINGS.dailyQuestionGoal);
});

test('lesson progress: open, complete once, best quiz score kept', async () => {
  const { repo } = await setup();
  await repo.markOpened('l1');
  assert.equal((await repo.getProgress('l1'))?.status, 'opened');
  assert.equal(await repo.markCompleted('l1'), true);
  assert.equal(await repo.markCompleted('l1'), false);
  await repo.markOpened('l1'); // re-opening must not downgrade
  assert.equal((await repo.getProgress('l1'))?.status, 'completed');
  await repo.recordQuizSession('lesson', 'l1', 4, 3, 10000);
  await repo.recordQuizSession('lesson', 'l1', 4, 2, 10000);
  const p = await repo.getProgress('l1');
  assert.equal(p?.bestScore, 0.75);
  assert.equal(p?.attempts, 2);
  const today = dayKey(new Date(2026, 11, 18, 9).getTime());
  assert.equal((await repo.activityFor(today)).lesson, 1);
});

test('answers drive spaced repetition, due lists and mistakes', async () => {
  const { repo, clock } = await setup();
  const base = { lessonId: 'l1', subjectId: 'physics', response: 'x', ms: 4000 };
  await repo.recordAnswer({ ...base, questionId: 'l1:q1', correct: true });
  await repo.recordAnswer({ ...base, questionId: 'l1:q2', correct: false });
  assert.equal(await repo.dueCount(), 0);
  assert.deepEqual((await repo.mistakes()).map((m) => m.questionId), ['l1:q2']);

  clock.advance(11 * 60 * 1000); // relearn window passes
  assert.deepEqual((await repo.dueCards()).map((c) => c.questionId), ['l1:q2']);

  await repo.recordAnswer({ ...base, questionId: 'l1:q2', correct: true });
  assert.equal((await repo.mistakes()).length, 0);
  clock.advance(DAY_MS);
  assert.equal(await repo.dueCount(), 2);

  const stats = await repo.subjectStats();
  assert.deepEqual(stats, [{ subjectId: 'physics', answered: 3, correct: 2 }]);
  const totals = await repo.totals();
  assert.equal(totals.answered, 3);
  assert.equal(totals.avgMs, 4000);
});

test('bookmarks toggle', async () => {
  const { repo } = await setup();
  assert.equal(await repo.toggleBookmark('a'), true);
  assert.equal(await repo.toggleBookmark('b'), true);
  assert.equal(await repo.toggleBookmark('a'), false);
  assert.deepEqual(await repo.bookmarks(), ['b']);
});

test('backup round-trips all learner data into a fresh database', async () => {
  const { repo } = await setup();
  await repo.setSetting('themeMode', 'light');
  await repo.markCompleted('l1');
  await repo.recordAnswer({ questionId: 'l1:q1', lessonId: 'l1', subjectId: 'physics', correct: false, response: '3', ms: 2000 });
  await repo.recordQuizSession('lesson', 'l1', 3, 2, 9000);
  await repo.toggleBookmark('l1');
  await repo.recordGym('mixed', 10, 9, 60000);
  const backup = JSON.parse(JSON.stringify(await repo.exportBackup()));

  const fresh = await setup();
  await fresh.repo.toggleBookmark('other'); // should be replaced
  const { rows } = await fresh.repo.importBackup(backup);
  assert.ok(rows > 0);
  assert.equal((await fresh.repo.getSettings()).themeMode, 'light');
  assert.deepEqual(await fresh.repo.bookmarks(), ['l1']);
  assert.equal((await fresh.repo.getProgress('l1'))?.bestScore, 2 / 3);
  assert.equal((await fresh.repo.mistakes()).length, 1);
  assert.equal((await fresh.repo.gymHistory()).length, 1);
  const again = JSON.parse(JSON.stringify((await fresh.repo.exportBackup()).tables));
  assert.deepEqual(again, backup.tables);
});

test('invalid backups are rejected without touching data', async () => {
  const { repo } = await setup();
  await repo.toggleBookmark('keep');
  assert.throws(() => parseBackup({ hello: 1 }), /not a Spark backup/);
  assert.throws(() => parseBackup({ app: 'spark', kind: 'backup', schemaVersion: 999, tables: {} }), /newer version/);
  await assert.rejects(
    repo.importBackup({ app: 'spark', kind: 'backup', schemaVersion: 1, tables: { bookmarks: [{ lesson_id: { x: 1 } }] } }),
    /invalid value/,
  );
  // Failing mid-restore rolls back.
  await assert.rejects(
    repo.importBackup({ app: 'spark', kind: 'backup', schemaVersion: 1, tables: { bookmarks: [{ lesson_id: null, created_at: 1 }] } }),
  );
  assert.deepEqual(await repo.bookmarks(), ['keep']);
});

test('reset clears progress but keeps settings', async () => {
  const { repo } = await setup();
  await repo.setSetting('textScale', 1.3);
  await repo.markCompleted('l1');
  await repo.resetAll();
  assert.equal((await repo.allProgress()).size, 0);
  assert.equal((await repo.getSettings()).textScale, 1.3);
});

test('v1 databases migrate to v2 without losing data', async () => {
  const db = nodeDriver();
  const { MIGRATIONS } = await import('../src/db/migrations');
  await db.exec(MIGRATIONS[0]);
  await db.exec('PRAGMA user_version = 1');
  await db.run("INSERT INTO bookmarks (lesson_id, created_at) VALUES ('kept', 1)");
  assert.equal(await migrate(db), SCHEMA_VERSION);
  const repo = new Repository(db);
  assert.deepEqual(await repo.bookmarks(), ['kept']);
  assert.equal((await repo.labProgress()).size, 0);
});

test('lab progress: solved sticks, hints only grow, attempts count', async () => {
  const { repo } = await setup();
  await repo.recordLabAttempt('p1', false, 1);
  await repo.recordLabAttempt('p1', true, 2);
  await repo.recordLabAttempt('p1', false, 0);
  const p = (await repo.labProgress()).get('p1')!;
  assert.equal(p.solved, true);
  assert.equal(p.hintsUsed, 2);
  assert.equal(p.attempts, 3);
  assert.ok(p.solvedAt);
});

test('generated questions do not create revision cards', async () => {
  const { repo } = await setup();
  await repo.recordAnswer({ questionId: 'gen:x:1:0', lessonId: 'l', subjectId: 'arithmetic', correct: false, response: '1', ms: 1000, trackCard: false });
  assert.equal((await repo.mistakes()).length, 0);
  assert.equal((await repo.totals()).answered, 1);
});

test('best brain gym score per game', async () => {
  const { repo } = await setup();
  await repo.recordGym('memory', 7, 7, 1000);
  await repo.recordGym('memory', 5, 5, 1000);
  assert.deepEqual(await repo.bestGym('memory'), { best: 7, plays: 2 });
});

test('explore articles: cached for offline, saved ones kept, others pruned to 30', async () => {
  const { repo, clock } = await setup();
  await repo.cacheArticle('Black hole', '{"a":1}');
  await repo.setArticleSaved('Black hole', true);
  for (let i = 0; i < 35; i++) {
    clock.advance(1000);
    await repo.cacheArticle(`Topic ${i}`, '{}');
  }
  const hist = await repo.exploreHistory(100);
  assert.equal(hist.length, 31);
  assert.equal(hist[0].title, 'Black hole');
  assert.equal(hist[0].saved, true);
  assert.deepEqual(await repo.cachedArticle('Black hole'), { json: '{"a":1}', saved: true });
  assert.equal(await repo.cachedArticle('Topic 0'), null);
});
