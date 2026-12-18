import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useApp, useData } from '../state/AppContext';
import { makeRng } from '../engine/mentalMath';
import { makeSeries } from '../engine/generators';
import { Button, Card, ProgressBar, Row, Screen, T } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { radius, spacing } from '../theme/tokens';

const ROUNDS = 10;
const SECONDS = 20;

interface Round {
  terms: number[];
  options: number[];
  answer: number;
  rule: string;
}

function makeRound(rng: ReturnType<typeof makeRng>): Round {
  const s = makeSeries(rng);
  const d = s.terms[4] - s.terms[3];
  const wrong = [s.next + 1, s.next - 1, s.next + d, s.terms[4] + d, s.next * 2, s.next + 2].filter((x) => x !== s.next);
  const opts = [s.next, ...[...new Set(wrong)].slice(0, 3)];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { terms: s.terms, options: opts, answer: s.next, rule: s.rule };
}

/** Pattern Spotter: ten quick number-pattern puzzles against the clock. */
export default function PatternsGame() {
  const { repo, colors, notifyChanged } = useApp();
  const { data: best } = useData((r) => r.bestGym('patterns'));
  const [rounds, setRounds] = useState<Round[]>([]);
  const [i, setI] = useState(-1);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const started = useRef(0);

  useEffect(() => {
    if (i < 0 || i >= ROUNDS || picked !== null) return;
    if (left <= 0) {
      setPicked(Number.NaN);
      return;
    }
    const h = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(h);
  }, [left, i, picked]);

  const start = () => {
    const rng = makeRng(Date.now());
    setRounds(Array.from({ length: ROUNDS }, () => makeRound(rng)));
    setI(0);
    setScore(0);
    setPicked(null);
    setLeft(SECONDS);
    started.current = Date.now();
  };

  const choose = (v: number) => {
    if (picked !== null) return;
    setPicked(v);
    if (v === rounds[i].answer) setScore((s) => s + 1);
  };

  const next = async () => {
    if (i + 1 >= ROUNDS) {
      setI(ROUNDS);
      try {
        await repo.recordGym('patterns', ROUNDS, score, Date.now() - started.current);
        notifyChanged();
      } catch {
        /* non-fatal */
      }
      return;
    }
    setI(i + 1);
    setPicked(null);
    setLeft(SECONDS);
  };

  if (i < 0 || i >= ROUNDS) {
    const done = i >= ROUNDS;
    return (
      <Screen edges={[]}>
        <T variant="title" accessibilityRole="header">Pattern Spotter</T>
        <T variant="label" muted>Best {best?.best ?? 0}/{ROUNDS}</T>
        <View style={{ marginVertical: spacing.md }}>
          <KaiSays
            mood={done ? (score >= 8 ? 'proud' : 'happy') : 'think'}
            text={done ? `${score} out of ${ROUNDS}! Patterns are everywhere in science, so this skill pays off.` : `${ROUNDS} sequences, ${SECONDS} seconds each. Check differences, then ratios, then squares!`}
          />
        </View>
        <Button label={done ? 'Play again' : 'Start'} icon="play" onPress={start} />
      </Screen>
    );
  }

  const r = rounds[i];
  return (
    <Screen edges={[]}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label" muted>Round {i + 1}/{ROUNDS} · Score {score}</T>
        <T variant="bodyStrong" color={left <= 5 ? colors.danger : colors.text}>{left}s</T>
      </Row>
      <ProgressBar value={left / SECONDS} color={left <= 5 ? colors.danger : colors.primary} label="Time left" />
      <Row gap={spacing.sm} style={{ flexWrap: 'wrap', justifyContent: 'center', marginVertical: spacing.xl }}>
        {[...r.terms.map(String), '?'].map((v, k) => (
          <View key={k} style={{ minWidth: 52, paddingHorizontal: spacing.sm, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
            backgroundColor: v === '?' ? colors.warning : colors.surface, borderWidth: 1, borderColor: colors.border }}>
            <T variant="heading" color={v === '?' ? '#fff' : colors.text}>{v}</T>
          </View>
        ))}
      </Row>
      <Row gap={spacing.md} style={{ flexWrap: 'wrap' }}>
        {r.options.map((o) => {
          const show = picked !== null;
          const isAns = o === r.answer;
          const sel = picked === o;
          return (
            <Pressable key={o} onPress={() => choose(o)} disabled={show} accessibilityRole="button" accessibilityLabel={String(o)}
              style={{ width: '47%', minHeight: 56, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2,
                borderColor: show && isAns ? colors.success : sel ? colors.danger : colors.border,
                backgroundColor: show && isAns ? colors.successSoft : sel ? colors.dangerSoft : colors.surface }}>
              <T variant="title">{o}</T>
            </Pressable>
          );
        })}
      </Row>
      {picked !== null ? (
        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <Card tone="alt">
            <T variant="bodyStrong" color={picked === r.answer ? colors.success : colors.danger}>
              {picked === r.answer ? 'Correct!' : Number.isNaN(picked) ? `Time's up: it was ${r.answer}` : `It was ${r.answer}`}
            </T>
            <T variant="small">{r.rule}</T>
          </Card>
          <Button label={i + 1 >= ROUNDS ? 'See score' : 'Next'} icon="arrow-forward" onPress={() => void next()} />
        </View>
      ) : null}
    </Screen>
  );
}
