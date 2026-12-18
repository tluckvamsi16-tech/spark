import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../state/AppContext';
import { Bullet, Button, Chip, Collapsible, Row, Screen, T } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { spacing } from '../theme/tokens';

/** Shortcuts that have a matching Brain Gym drill. */
export const DRILL_FOR: Record<string, string> = {
  'ends-in-5': 'square5',
  'near-100': 'nearBase',
  'fraction-table': 'percent',
  'swap-trick': 'percent',
};

/** Shortcut Lab: every shortcut in the library, with its full teaching contract and a way to practise. */
export default function ShortcutLab() {
  const { lib, colors } = useApp();
  const all = lib.allShortcuts();
  const subjects = useMemo(() => [...new Set(all.map((s) => s.lesson.subjectId))], [all]);
  const [filter, setFilter] = useState<string | null>(null);
  const shown = all.filter((s) => !filter || s.lesson.subjectId === filter);

  return (
    <Screen edges={[]}>
      <T variant="title" accessibilityRole="header">Shortcut Lab</T>
      <View style={{ marginVertical: spacing.md }}>
        <KaiSays text={`${all.length} shortcuts, each with when to use it, when NOT to, and why it works. A trick you understand is one you'll never forget!`} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
        <Chip label="All" selected={!filter} onPress={() => setFilter(null)} />
        {subjects.map((s) => <Chip key={s} label={lib.subject(s)?.title ?? s} selected={filter === s} onPress={() => setFilter(s)} />)}
      </ScrollView>
      <View style={{ gap: spacing.md, marginTop: spacing.sm }}>
        {shown.map(({ shortcut: s, lesson }) => {
          const drill = DRILL_FOR[s.id];
          return (
            <Collapsible key={`${lesson.id}:${s.id}`} title={s.name} icon="flash-outline" badge={lib.subject(lesson.subjectId)?.title.split(' ')[0]}>
              <View style={{ gap: spacing.sm }}>
                <View style={{ backgroundColor: colors.primarySoft, borderRadius: 12, padding: spacing.md }}>
                  <T variant="label" color={colors.onPrimarySoft}>THE SHORTCUT</T>
                  <T color={colors.onPrimarySoft}>{s.shortcut}</T>
                </View>
                <T variant="label" color={colors.primary}>WHY IT WORKS</T>
                <T>{s.why}</T>
                <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <T variant="label" color={colors.success}>USE IT WHEN</T>
                    <T variant="small">{s.validWhen}</T>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T variant="label" color={colors.danger}>AVOID WHEN</T>
                    <T variant="small">{s.notWhen}</T>
                  </View>
                </Row>
                <T variant="label" color={colors.primary}>EXAMPLES</T>
                {s.examples.map((e) => <Bullet key={e}><T variant="mono">{e}</T></Bullet>)}
                <Row gap={spacing.sm} style={{ marginTop: spacing.sm }}>
                  {drill ? <Button label="Drill it" icon="flash" onPress={() => router.push(`/gym?kind=${drill}`)} style={{ flex: 1 }} /> : null}
                  <Button label="Lesson" kind="secondary" icon="play-circle-outline" onPress={() => router.push(`/lesson/${lesson.id}`)} style={{ flex: 1 }} />
                </Row>
              </View>
            </Collapsible>
          );
        })}
      </View>
    </Screen>
  );
}
