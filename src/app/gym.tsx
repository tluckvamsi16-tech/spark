import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../state/AppContext';
import { DRILL_INFO, generateSprint, type Drill, type DrillKind } from '../engine/mentalMath';
import { parseNumber } from '../engine/quiz';
import { Button, Card, Chip, Gap, ProgressBar, Row, T } from '../components/ui';
import { READING_WIDTH, radius, spacing } from '../theme/tokens';

const ALL: DrillKind[] = ['add', 'subtract', 'times5', 'times11', 'times25', 'square5', 'near50', 'nearBase', 'percent', 'kmh'];
const COUNT = 10;

type Phase = 'setup' | 'running' | 'done';

export default function GymScreen() {
  const { repo, colors, notifyChanged } = useApp();
  const params = useLocalSearchParams<{ kind?: string }>();
  const preset = ALL.includes(params.kind as DrillKind) ? (params.kind as DrillKind) : null;
  const [phase, setPhase] = useState<Phase>('setup');
  const [kind, setKind] = useState<DrillKind | 'mixed'>(preset ?? 'mixed');
  const [drills, setDrills] = useState<Drill[]>([]);
  const [i, setI] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<null | { ok: boolean }>(null);
  const [results, setResults] = useState<{ ok: boolean; ms: number }[]>([]);
  const t0 = useRef(0);
  const qStart = useRef(0);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const start = () => {
    const kinds = kind === 'mixed' ? ALL : [kind];
    setDrills(generateSprint(kinds, COUNT, Date.now()));
    setI(0);
    setResults([]);
    setInput('');
    setFeedback(null);
    t0.current = Date.now();
    qStart.current = Date.now();
    setPhase('running');
  };

  useEffect(() => {
    if (phase === 'running' && !feedback) setTimeout(() => inputRef.current?.focus(), 50);
  }, [phase, i, feedback]);

  const finish = async (all: { ok: boolean; ms: number }[]) => {
    setPhase('done');
    try {
      await repo.recordGym(kind, all.length, all.filter((r) => r.ok).length, Date.now() - t0.current);
      notifyChanged();
    } catch {
      /* non-fatal */
    }
  };

  const advance = (all: { ok: boolean; ms: number }[]) => {
    setFeedback(null);
    setInput('');
    if (i + 1 >= drills.length) void finish(all);
    else {
      setI(i + 1);
      qStart.current = Date.now();
    }
  };

  const submit = () => {
    if (feedback) return;
    const n = parseNumber(input);
    if (n === null) return;
    const ok = Math.abs(n - drills[i].answer) < 1e-9;
    const all = [...results, { ok, ms: Date.now() - qStart.current }];
    setResults(all);
    if (ok) advance(all);
    else setFeedback({ ok });
  };

  const wrap = (children: React.ReactNode) => (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ width: '100%', maxWidth: READING_WIDTH, gap: spacing.md }}>{children}</View>
    </ScrollView>
  );

  if (phase === 'setup') {
    return wrap(
      <>
        <T variant="title" accessibilityRole="header">
          Mental-maths sprint
        </T>
        <T muted>
          {COUNT} quick problems. Correct answers advance instantly; a wrong answer shows the shortcut that solves it.
          Every problem is generated on your phone and its answer is computed, not stored.
        </T>
        <T variant="label" muted>
          CHOOSE A FOCUS
        </T>
        <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
          <Chip label="Mixed" selected={kind === 'mixed'} onPress={() => setKind('mixed')} />
          {ALL.map((k) => (
            <Chip key={k} label={DRILL_INFO[k].label} selected={kind === k} onPress={() => setKind(k)} />
          ))}
        </Row>
        {kind !== 'mixed' ? (
          <Card tone="alt">
            <T variant="label" color={colors.primary}>
              METHOD
            </T>
            <T>{DRILL_INFO[kind].tip}</T>
          </Card>
        ) : null}
        <Button label="Start" icon="play" onPress={start} />
      </>,
    );
  }

  if (phase === 'done') {
    const correct = results.filter((r) => r.ok).length;
    const avg = results.reduce((s, r) => s + r.ms, 0) / Math.max(1, results.length) / 1000;
    return wrap(
      <>
        <Card style={{ alignItems: 'center' }}>
          <T variant="label" muted>
            RESULT
          </T>
          <T variant="display">
            {correct} / {results.length}
          </T>
          <T muted>{avg.toFixed(1)} seconds per problem</T>
        </Card>
        <T>
          {correct === results.length
            ? 'Perfect run. Try a faster pace or a harder focus next time.'
            : 'Each miss showed the method. Repeat the sprint to make it automatic.'}
        </T>
        <Button label="Go again" icon="refresh" onPress={start} />
        <Button label="Change focus" kind="secondary" onPress={() => setPhase('setup')} />
      </>,
    );
  }

  const d = drills[i];
  return wrap(
    <>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="label" muted>
          {i + 1} / {drills.length}
        </T>
        <T variant="label" muted>
          {DRILL_INFO[d.kind].label}
        </T>
      </Row>
      <ProgressBar value={i / drills.length} label="Sprint progress" />
      <Gap />
      <T variant="display" center accessibilityRole="header" style={{ fontSize: 40, lineHeight: 48 }}>
        {d.prompt}
      </T>
      <TextInput
        ref={inputRef}
        value={input}
        onChangeText={setInput}
        keyboardType="numeric"
        editable={!feedback}
        onSubmitEditing={submit}
        returnKeyType="done"
        blurOnSubmit={false}
        accessibilityLabel={`Answer for ${d.prompt}`}
        placeholder="="
        placeholderTextColor={colors.textMuted}
        style={{
          minHeight: 60,
          borderWidth: 1.5,
          borderRadius: radius.md,
          borderColor: feedback ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          color: colors.text,
          fontSize: 28,
          textAlign: 'center',
        }}
      />
      {feedback ? (
        <Card style={{ backgroundColor: colors.dangerSoft, borderColor: colors.danger }} accessibilityLiveRegion="polite">
          <Row gap={spacing.sm}>
            <Ionicons name="close-circle" size={22} color={colors.danger} />
            <T variant="bodyStrong" color={colors.danger}>
              {d.prompt} = {d.answer}
            </T>
          </Row>
          <T style={{ marginTop: spacing.xs }}>{d.tip}</T>
        </Card>
      ) : null}
      {feedback ? (
        <Button label="Next" icon="arrow-forward" onPress={() => advance(results)} />
      ) : (
        <Button label="Submit" onPress={submit} disabled={parseNumber(input) === null} />
      )}
    </>,
  );
}
