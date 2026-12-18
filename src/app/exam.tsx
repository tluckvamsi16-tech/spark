import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../state/AppContext';
import { generateTest, type GenQuestion, type Section } from '../engine/generators';
import { describeAnswer, describeResponse, isCorrect, parseNumber, type Response } from '../engine/quiz';
import { Button, Card, Chip, Gap, ProgressBar, Row, T } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { READING_WIDTH, radius, spacing } from '../theme/tokens';

type Phase = 'setup' | 'running' | 'done';
const NEGATIVE = 0.25;

function mmss(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function ExamScreen() {
  const { repo, colors, notifyChanged } = useApp();
  const [phase, setPhase] = useState<Phase>('setup');
  const [section, setSection] = useState<Section | 'mixed'>('mixed');
  const [count, setCount] = useState(20);
  const [perQ, setPerQ] = useState(45); // seconds; 0 = untimed
  const [difficulty, setDifficulty] = useState<1 | 2 | 3 | 'mixed'>('mixed');
  const [negative, setNegative] = useState(false);

  const [items, setItems] = useState<GenQuestion[]>([]);
  const [answers, setAnswers] = useState<(Response | null)[]>([]);
  const [spent, setSpent] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const [numeric, setNumeric] = useState('');
  const [now, setNow] = useState(Date.now());
  const startRef = useRef(0);
  const viewStart = useRef(0);
  const finishedRef = useRef(false);

  const limitMs = perQ * count * 1000;
  const remaining = perQ ? limitMs - (now - startRef.current) : Infinity;

  useEffect(() => {
    if (phase !== 'running') return;
    const h = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(h);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && perQ && remaining <= 0) void finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, phase]);

  const start = () => {
    const test = generateTest({ section, count, difficulty, seed: Date.now() % 2147483647 });
    setItems(test);
    setAnswers(test.map(() => null));
    setSpent(test.map(() => 0));
    setI(0);
    setNumeric('');
    startRef.current = Date.now();
    viewStart.current = Date.now();
    finishedRef.current = false;
    setNow(Date.now());
    setPhase('running');
  };

  /** Saves the typed numeric answer and the time spent on the current question. */
  const commit = (): { next: (Response | null)[]; times: number[] } => {
    const next = answers.slice();
    const q = items[i]?.question;
    if (q?.type === 'numeric') next[i] = parseNumber(numeric) === null ? null : { type: 'numeric', value: numeric };
    setAnswers(next);
    const t = Date.now() - viewStart.current;
    const times = spent.map((v, j) => (j === i ? v + t : v));
    setSpent(times);
    viewStart.current = Date.now();
    return { next, times };
  };

  const goTo = (j: number) => {
    const { next } = commit();
    setI(j);
    const r = next[j];
    setNumeric(r?.type === 'numeric' ? r.value : '');
  };

  async function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const { next: final, times } = commit();
    setPhase('done');
    const total = Date.now() - startRef.current;
    let correct = 0;
    try {
      for (let j = 0; j < items.length; j++) {
        const r = final[j];
        if (!r) continue;
        const ok = isCorrect(items[j].question, r);
        if (ok) correct++;
        await repo.recordAnswer({
          questionId: items[j].question.id, lessonId: items[j].lessonId, subjectId: items[j].subjectId,
          correct: ok, response: describeResponse(items[j].question, r), ms: times[j] || 1, trackCard: false,
        });
      }
      await repo.recordQuizSession('exam', section, items.length, correct, total);
      notifyChanged();
    } catch {
      /* results still shown */
    }
  }

  const wrap = (children: React.ReactNode, title = 'Exam Hall') => (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title, gestureEnabled: phase !== 'running' }} />
      <View style={{ width: '100%', maxWidth: READING_WIDTH, gap: spacing.md }}>{children}</View>
    </ScrollView>
  );

  // ───────────────────────── Setup ─────────────────────────
  if (phase === 'setup') {
    const choice = <V,>(label: string, value: V, current: V, set: (v: V) => void) => (
      <Chip key={label} label={label} selected={value === current} onPress={() => set(value)} />
    );
    return wrap(
      <>
        <T variant="title" accessibilityRole="header">Timed practice test</T>
        <KaiSays mood="think" text="Fresh questions every time, with answers the app calculates itself. These are original practice questions, not an official exam pattern." />
        <T variant="label" muted>SECTION</T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          {choice('Mixed', 'mixed' as const, section, setSection)}
          {choice('Quantitative aptitude', 'quant' as const, section, setSection)}
          {choice('Reasoning', 'reasoning' as const, section, setSection)}
        </Row>
        <T variant="label" muted>QUESTIONS</T>
        <Row gap={spacing.sm}>{[10, 20, 30, 50].map((n) => choice(String(n), n, count, setCount))}</Row>
        <T variant="label" muted>TIME PER QUESTION</T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          {[30, 45, 60].map((s) => choice(`${s} s`, s, perQ, setPerQ))}
          {choice('Untimed', 0, perQ, setPerQ)}
        </Row>
        <T variant="label" muted>DIFFICULTY</T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          {choice('Mixed', 'mixed' as const, difficulty, setDifficulty)}
          {choice('Easy', 1 as const, difficulty, setDifficulty)}
          {choice('Medium', 2 as const, difficulty, setDifficulty)}
          {choice('Hard', 3 as const, difficulty, setDifficulty)}
        </Row>
        <Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
          <T style={{ flex: 1 }}>Negative marking (−{NEGATIVE} per wrong answer)</T>
          <Switch value={negative} onValueChange={setNegative} accessibilityLabel="Negative marking" trackColor={{ true: colors.primary, false: colors.border }} />
        </Row>
        <Card tone="alt">
          <T variant="small">
            {count} questions{perQ ? ` · ${mmss(limitMs)} total` : ' · no time limit'}. No feedback until you submit, like a real
            exam. You can skip and come back using the question strip.
          </T>
        </Card>
        <Button label="Start test" icon="play" onPress={start} />
      </>,
    );
  }

  // ───────────────────────── Results ─────────────────────────
  if (phase === 'done') {
    return wrap(<Results items={items} answers={answers} spent={spent} negative={negative} onAgain={() => setPhase('setup')} />, 'Results');
  }

  // ───────────────────────── Running ─────────────────────────
  const item = items[i];
  const q = item.question;
  const current: Response | null = q.type === 'numeric' ? (parseNumber(numeric) === null ? null : { type: 'numeric', value: numeric }) : answers[i];
  const setChoice = (r: Response) => setAnswers((a) => a.map((v, j) => (j === i ? r : v)));
  const low = perQ && remaining < 60_000;
  const answeredCount = answers.filter((a, j) => (j === i ? current : a)).length;

  return wrap(
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label" muted>Question {i + 1} of {items.length} · {item.topic}</T>
        {perQ ? (
          <Row gap={4} accessibilityLabel={`Time left ${mmss(remaining)}`}>
            <Ionicons name="timer-outline" size={18} color={low ? colors.danger : colors.text} />
            <T variant="bodyStrong" color={low ? colors.danger : colors.text} style={{ fontVariant: ['tabular-nums'] }}>{mmss(remaining)}</T>
          </Row>
        ) : null}
      </Row>
      <ProgressBar value={answeredCount / items.length} label="Answered" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {items.map((_, j) => {
          const a = j === i ? current : answers[j];
          return (
            <Pressable key={j} onPress={() => goTo(j)} accessibilityRole="button" accessibilityLabel={`Question ${j + 1}${a ? ', answered' : ''}`}
              style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: j === i ? 2 : 1,
                borderColor: j === i ? colors.primary : colors.border, backgroundColor: a ? colors.primarySoft : colors.surface }}>
              <T variant="label" color={a ? colors.onPrimarySoft : colors.textMuted}>{j + 1}</T>
            </Pressable>
          );
        })}
      </ScrollView>
      <T variant="heading" accessibilityRole="header">{q.prompt}</T>
      {q.type === 'mcq' &&
        q.options.map((o, oi) => {
          const sel = current?.type === 'mcq' && current.choice === oi;
          return (
            <Pressable key={oi} onPress={() => setChoice({ type: 'mcq', choice: oi })} accessibilityRole="radio" accessibilityState={{ selected: sel }}
              style={{ minHeight: 50, borderRadius: radius.md, borderWidth: sel ? 2 : 1, borderColor: sel ? colors.primary : colors.border,
                backgroundColor: sel ? colors.primarySoft : colors.surface, padding: spacing.md, flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
              <T variant="bodyStrong" color={colors.textMuted}>{String.fromCharCode(65 + oi)}</T>
              <T style={{ flex: 1 }}>{o}</T>
            </Pressable>
          );
        })}
      {q.type === 'numeric' && (
        <View>
          <TextInput value={numeric} onChangeText={setNumeric} keyboardType="numeric" placeholder="Your answer" placeholderTextColor={colors.textMuted}
            accessibilityLabel="Answer" style={{ minHeight: 52, borderWidth: 1.5, borderRadius: radius.md, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 20, paddingHorizontal: spacing.md }} />
          {q.unit ? <T variant="small" muted style={{ marginTop: spacing.xs }}>Unit: {q.unit}</T> : null}
        </View>
      )}
      <Row gap={spacing.md}>
        <Button label="Back" kind="secondary" icon="chevron-back" disabled={i === 0} onPress={() => goTo(i - 1)} style={{ flex: 1 }} />
        {i + 1 < items.length ? (
          <Button label={current ? 'Next' : 'Skip'} icon="chevron-forward" onPress={() => goTo(i + 1)} style={{ flex: 2 }} />
        ) : (
          <Button label="Submit test" icon="checkmark-done" onPress={() => void finish()} style={{ flex: 2 }} />
        )}
      </Row>
      {i + 1 < items.length ? <Button label="Submit now" kind="ghost" onPress={() => void finish()} /> : null}
    </>,
    'Exam in progress',
  );
}

function Results({ items, answers, spent, negative, onAgain }: { items: GenQuestion[]; answers: (Response | null)[]; spent: number[]; negative: boolean; onAgain: () => void }) {
  const { colors } = useApp();
  const rows = items.map((it, j) => ({ it, r: answers[j], ok: answers[j] ? isCorrect(it.question, answers[j]!) : false, ms: spent[j] }));
  const attempted = rows.filter((x) => x.r).length;
  const correct = rows.filter((x) => x.ok).length;
  const wrong = attempted - correct;
  const marks = negative ? correct - wrong * NEGATIVE : correct;
  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;
  const timeUsed = spent.reduce((a, b) => a + b, 0);
  const topics = useMemo(() => {
    const m = new Map<string, { c: number; n: number; lesson: string }>();
    for (const x of rows) {
      const e = m.get(x.it.topic) ?? { c: 0, n: 0, lesson: x.it.lessonId };
      e.n++;
      if (x.ok) e.c++;
      m.set(x.it.topic, e);
    }
    return [...m.entries()].sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const slowest = rows.filter((x) => x.r).sort((a, b) => b.ms - a.ms).slice(0, 3);
  const mood = accuracy >= 80 ? 'proud' : accuracy >= 50 ? 'happy' : 'think';
  const weakest = topics[0];
  return (
    <>
      <Card style={{ alignItems: 'center' }}>
        <T variant="label" muted>SCORE</T>
        <T variant="display">{Math.round(marks * 100) / 100} / {items.length}</T>
        <T muted center>
          {correct} correct · {wrong} wrong · {items.length - attempted} skipped{negative ? ` · −${NEGATIVE} per wrong` : ''}
        </T>
        <Gap size="sm" />
        <Row gap={spacing.xl}>
          <View style={{ alignItems: 'center' }}><T variant="title">{accuracy}%</T><T variant="small" muted>accuracy</T></View>
          <View style={{ alignItems: 'center' }}><T variant="title">{mmss(timeUsed)}</T><T variant="small" muted>time used</T></View>
          <View style={{ alignItems: 'center' }}><T variant="title">{attempted ? Math.round(timeUsed / attempted / 1000) : 0}s</T><T variant="small" muted>per answer</T></View>
        </Row>
      </Card>
      <KaiSays
        mood={mood}
        text={
          weakest && weakest[1].c < weakest[1].n
            ? `Your biggest opportunity is ${weakest[0]} (${weakest[1].c}/${weakest[1].n}). Watch that lesson, then try again!`
            : 'Clean sweep on every topic. Try a harder level or a shorter time limit!'
        }
      />
      <T variant="heading">By topic</T>
      <Card>
        {topics.map(([topic, e]) => (
          <Pressable key={topic} onPress={() => router.push(`/lesson/${e.lesson}`)} accessibilityRole="link" style={{ marginBottom: spacing.md }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T variant="small">{topic}</T>
              <T variant="label" color={e.c / e.n >= 0.7 ? colors.success : colors.danger}>{e.c}/{e.n}</T>
            </Row>
            <ProgressBar value={e.c / e.n} color={e.c / e.n >= 0.7 ? colors.success : colors.danger} label={`${topic} score`} />
          </Pressable>
        ))}
        <T variant="small" muted>Tap a topic to open its lesson.</T>
      </Card>
      {slowest.length ? (
        <>
          <T variant="heading">Where your time went</T>
          {slowest.map((x) => (
            <Card key={x.it.question.id}>
              <T variant="label" color={colors.warning}>{Math.round(x.ms / 1000)} s · {x.it.topic}</T>
              <T variant="small" numberOfLines={2}>{x.it.question.prompt}</T>
            </Card>
          ))}
        </>
      ) : null}
      <T variant="heading">Review every answer</T>
      {rows.map(({ it, r, ok }, j) => (
        <Card key={it.question.id}>
          <Row gap={spacing.sm} style={{ alignItems: 'flex-start' }}>
            <Ionicons name={!r ? 'remove-circle-outline' : ok ? 'checkmark-circle' : 'close-circle'} size={20} color={!r ? colors.textMuted : ok ? colors.success : colors.danger} />
            <T variant="bodyStrong" style={{ flex: 1 }}>{j + 1}. {it.question.prompt}</T>
          </Row>
          {r && !ok ? <T variant="small" color={colors.danger}>Your answer: {describeResponse(it.question, r)}</T> : null}
          <T variant="small" color={colors.success}>Answer: {describeAnswer(it.question)}</T>
          <T variant="small" style={{ marginTop: spacing.xs }}>{it.question.explanation}</T>
        </Card>
      ))}
      <Button label="New test" icon="refresh" onPress={onAgain} />
      <Button label="Done" kind="secondary" onPress={() => router.back()} />
    </>
  );
}
