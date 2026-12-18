import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../state/AppContext';
import { LAB } from '../../content/lab';
import { Stage } from '../../visuals/Stage';
import { Button, Card, EmptyState, Row, Screen, T } from '../../components/ui';
import { KaiSays } from '../../components/ScenePlayer';
import { radius, spacing } from '../../theme/tokens';

export default function LabPuzzle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Keyed so that moving to the next puzzle resets hints and answers.
  return <PuzzleView key={id} id={id ?? ''} />;
}

function PuzzleView({ id }: { id: string }) {
  const { lib, repo, colors, notifyChanged } = useApp();
  const idx = LAB.findIndex((p) => p.id === id);
  const p = LAB[idx];
  const [hints, setHints] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [state, setState] = useState<'thinking' | 'wrong' | 'solved'>('thinking');
  const [tried, setTried] = useState<number[]>([]);

  if (!p) return <Screen edges={[]}><EmptyState icon="flask-outline" title="Puzzle not found" body="It may have been removed in an update." /></Screen>;

  const check = async () => {
    if (choice === null) return;
    const ok = choice === p.answer;
    setState(ok ? 'solved' : 'wrong');
    if (!ok) setTried((t) => [...t, choice]);
    try {
      await repo.recordLabAttempt(p.id, ok, hints);
      notifyChanged();
    } catch {
      /* non-fatal */
    }
  };

  const next = LAB[idx + 1];
  const stars = Math.max(1, 3 - hints);

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: `Puzzle ${idx + 1} of ${LAB.length}` }} />
      <T variant="label" color={colors.primary}>{p.skill.toUpperCase()}</T>
      <T variant="title" accessibilityRole="header">{p.title}</T>
      <View style={{ marginVertical: spacing.md }}>
        <Stage visual={p.visual.visual} step={p.visual.step} params={p.visual.params} description={p.story} />
      </View>
      <T>{p.story}</T>
      <T variant="heading" style={{ marginTop: spacing.md }}>{p.question}</T>
      <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
        {p.options.map((o, i) => {
          const sel = choice === i;
          const struck = tried.includes(i) && state !== 'solved';
          const right = state === 'solved' && i === p.answer;
          return (
            <Pressable key={i} disabled={state === 'solved' || struck} onPress={() => { setChoice(i); setState('thinking'); }}
              accessibilityRole="radio" accessibilityState={{ selected: sel, disabled: struck }}
              style={{ minHeight: 50, borderRadius: radius.md, padding: spacing.md, borderWidth: sel || right ? 2 : 1,
                borderColor: right ? colors.success : sel ? colors.primary : colors.border,
                backgroundColor: right ? colors.successSoft : struck ? colors.surfaceAlt : colors.surface, opacity: struck ? 0.5 : 1 }}>
              <T style={{ textDecorationLine: struck ? 'line-through' : 'none' }}>{o}</T>
            </Pressable>
          );
        })}
      </View>

      {p.hints.slice(0, hints).map((h, i) => (
        <View key={i} style={{ marginTop: spacing.md }}>
          <KaiSays mood="think" text={`Hint ${i + 1}: ${h}`} />
        </View>
      ))}

      {state === 'wrong' ? (
        <Card style={{ marginTop: spacing.md, backgroundColor: colors.dangerSoft, borderColor: colors.danger }}>
          <T color={colors.danger} variant="bodyStrong">Not quite. That’s data too! Try another answer{hints < 3 ? ' or take a hint' : ''}.</T>
        </Card>
      ) : null}

      {state === 'solved' ? (
        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          <KaiSays mood="proud" text={hints === 0 ? 'Solved with no hints. That’s real scientific thinking!' : `Solved! You used ${hints} hint${hints > 1 ? 's' : ''}.`} />
          <Card>
            <Row gap={2} style={{ marginBottom: spacing.xs }}>
              {[0, 1, 2].map((s) => <Ionicons key={s} name={s < stars ? 'star' : 'star-outline'} size={20} color={colors.warning} />)}
            </Row>
            <T variant="bodyStrong">Why</T>
            <T>{p.explanation}</T>
          </Card>
          {p.lessons.map((lid) => {
            const l = lib.lesson(lid);
            return l ? <Button key={lid} kind="secondary" icon="play-circle-outline" label={`Learn more: ${l.title}`} onPress={() => router.push(`/lesson/${lid}`)} /> : null;
          })}
          {next ? <Button label={`Next: ${next.title}`} icon="arrow-forward" onPress={() => router.replace(`/lab/${next.id}`)} /> : <Button label="Back to the lab" onPress={() => router.back()} />}
        </View>
      ) : (
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Button label="Check my answer" onPress={() => void check()} disabled={choice === null} />
          {hints < 3 ? <Button kind="ghost" icon="bulb-outline" label={`Show hint ${hints + 1} of 3`} onPress={() => setHints(hints + 1)} /> : null}
        </View>
      )}
    </Screen>
  );
}
