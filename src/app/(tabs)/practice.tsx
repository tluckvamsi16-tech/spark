import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { Card, Chip, Gap, Loading, Row, Screen, SectionHeader, T } from '../../components/ui';
import { spacing } from '../../theme/tokens';

function when(ts: number) {
  const diff = ts - Date.now();
  if (diff <= 0) return 'now';
  const h = Math.round(diff / 3_600_000);
  if (h < 1) return 'within the hour';
  if (h < 24) return `in ${h} hour${h === 1 ? '' : 's'}`;
  const d = Math.round(h / 24);
  return `in ${d} day${d === 1 ? '' : 's'}`;
}

export default function PracticeScreen() {
  const { lib, colors } = useApp();
  const { data } = useData(async (r) => ({
    due: await r.dueCount(),
    nextDue: await r.nextDueAt(),
    mistakes: (await r.mistakes()).length,
    sessions: await r.recentSessions(5),
    gym: await r.gymHistory(3),
  }));
  if (!data) return <Screen><Loading /></Screen>;
  const subjects = lib.subjects.filter((s) => lib.lessonsFor(s.id).length > 0);

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">
        Practice
      </T>
      <T muted>Timed tests, brain training, shortcuts, puzzles and spaced revision.</T>
      <Gap />

      <Row gap={spacing.md}>
        {[
          { t: 'Exam Hall', s: 'Timed tests & mocks', i: 'timer-outline', r: '/exam' },
          { t: 'Brain Gym', s: 'Maths, memory, patterns', i: 'flash-outline', r: '/brain-gym' },
        ].map((x) => (
          <Card key={x.t} style={{ flex: 1 }} onPress={() => router.push(x.r as never)} accessibilityLabel={`${x.t}: ${x.s}`}>
            <Ionicons name={x.i as never} size={24} color={colors.primary} />
            <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>{x.t}</T>
            <T variant="small" muted>{x.s}</T>
          </Card>
        ))}
      </Row>
      <Gap />
      <Row gap={spacing.md}>
        {[
          { t: 'Shortcut Lab', s: 'Every trick, with practice', i: 'construct-outline', r: '/shortcuts' },
          { t: "Kai's Lab", s: 'Science puzzles + hints', i: 'flask-outline', r: '/lab' },
        ].map((x) => (
          <Card key={x.t} style={{ flex: 1 }} onPress={() => router.push(x.r as never)} accessibilityLabel={`${x.t}: ${x.s}`}>
            <Ionicons name={x.i as never} size={24} color={colors.primary} />
            <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>{x.t}</T>
            <T variant="small" muted>{x.s}</T>
          </Card>
        ))}
      </Row>
      <Gap />

      <Card tone="primary" onPress={() => router.push('/quiz?mode=review')} accessibilityLabel={`Spaced revision. ${data.due} questions due.`}>
        <Row gap={spacing.md}>
          <Ionicons name="repeat" size={28} color={colors.onPrimarySoft} />
          <View style={{ flex: 1 }}>
            <T variant="heading" color={colors.onPrimarySoft}>
              Spaced revision
            </T>
            <T color={colors.onPrimarySoft}>
              {data.due > 0
                ? `${data.due} question${data.due === 1 ? '' : 's'} due now`
                : data.nextDue
                  ? `Nothing due. Next review ${when(data.nextDue)}.`
                  : 'Questions you answer will return here at growing intervals.'}
            </T>
          </View>
        </Row>
      </Card>
      <Gap />
      <Row gap={spacing.md}>
        <Card style={{ flex: 1 }} onPress={() => router.push('/quiz?mode=mistakes')} accessibilityLabel={`Mistake review, ${data.mistakes} questions`}>
          <Ionicons name="alert-circle-outline" size={22} color={colors.danger} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>
            Mistakes
          </T>
          <T variant="small" muted>
            {data.mistakes} to fix
          </T>
        </Card>
        <Card style={{ flex: 1 }} onPress={() => router.push('/gym')} accessibilityLabel="Mental-maths sprint">
          <Ionicons name="calculator-outline" size={22} color={colors.primary} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>
            Quick sprint
          </T>
          <T variant="small" muted>
            10 mental sums
          </T>
        </Card>
      </Row>

      <SectionHeader title="Quiz by subject" />
      <Row gap={spacing.sm} style={{ flexWrap: 'wrap' }}>
        {subjects.map((s) => (
          <Chip key={s.id} label={s.title} onPress={() => router.push(`/quiz?mode=subject&id=${s.id}`)} />
        ))}
      </Row>

      {data.sessions.length > 0 ? (
        <>
          <SectionHeader title="Recent sessions" />
          {data.sessions.map((s) => {
            const name =
              s.mode === 'lesson' ? lib.lesson(s.refId ?? '')?.title : s.mode === 'subject' ? lib.subject(s.refId ?? '')?.title : s.mode === 'review' ? 'Spaced revision' : s.mode === 'exam' ? `Practice test · ${s.refId === 'quant' ? 'Quant' : s.refId === 'reasoning' ? 'Reasoning' : 'Mixed'}` : 'Mistake review';
            return (
              <Card key={s.id} style={{ marginBottom: spacing.sm }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                    {name ?? 'Quiz'}
                  </T>
                  <T variant="label" color={s.correct / Math.max(1, s.total) >= 0.8 ? colors.success : colors.textMuted}>
                    {s.correct}/{s.total}
                  </T>
                </Row>
                <T variant="small" muted>
                  {new Date(s.createdAt).toLocaleString()} · {Math.round(s.ms / 1000)}s
                </T>
              </Card>
            );
          })}
        </>
      ) : null}

      {data.gym.length > 0 ? (
        <>
          <SectionHeader title="Brain Gym history" />
          {data.gym.map((g) => (
            <Card key={g.id} style={{ marginBottom: spacing.sm }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T variant="bodyStrong">{g.kind === 'mixed' ? 'Mixed sprint' : g.kind}</T>
                <T variant="label" muted>
                  {g.correct}/{g.total} · {(g.ms / 1000 / Math.max(1, g.total)).toFixed(1)}s each
                </T>
              </Row>
              <T variant="small" muted>
                {new Date(g.created_at).toLocaleString()}
              </T>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
