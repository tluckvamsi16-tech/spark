import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { LAB } from '../../content/lab';
import { Card, Loading, ProgressBar, Row, Screen, T } from '../../components/ui';
import { KaiSays } from '../../components/ScenePlayer';
import { spacing } from '../../theme/tokens';

export default function LabList() {
  const { colors } = useApp();
  const { data: progress } = useData((r) => r.labProgress());
  if (!progress) return <Screen edges={[]}><Loading /></Screen>;
  const solved = LAB.filter((p) => progress.get(p.id)?.solved).length;
  return (
    <Screen edges={[]}>
      <T variant="title" accessibilityRole="header">Kai’s Lab</T>
      <T muted>Real problems from a world being rebuilt. Observe, think, test your idea.</T>
      <View style={{ marginVertical: spacing.md }}>
        <ProgressBar value={solved / LAB.length} label="Puzzles solved" />
        <T variant="label" muted style={{ marginTop: spacing.xs }}>{solved} of {LAB.length} solved</T>
      </View>
      <KaiSays mood="think" text="Stuck? Take a hint. Real scientists ask for help all the time. Solving it with fewer hints earns more stars!" />
      <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
        {LAB.map((p, i) => {
          const pr = progress.get(p.id);
          const stars = pr?.solved ? Math.max(1, 3 - pr.hintsUsed) : 0;
          return (
            <Card key={p.id} onPress={() => router.push(`/lab/${p.id}`)} accessibilityLabel={`Puzzle ${i + 1}: ${p.title}. ${p.skill}. ${pr?.solved ? `Solved, ${stars} stars` : 'Not solved'}`}>
              <Row gap={spacing.md}>
                <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pr?.solved ? colors.primary : colors.surfaceAlt }}>
                  {pr?.solved ? <Ionicons name="checkmark" size={22} color={colors.onPrimary} /> : <T variant="bodyStrong" muted>{i + 1}</T>}
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="bodyStrong">{p.title}</T>
                  <T variant="label" color={colors.primary}>{p.skill}</T>
                </View>
                <Row gap={0}>
                  {[0, 1, 2].map((s) => <Ionicons key={s} name={s < stars ? 'star' : 'star-outline'} size={16} color={s < stars ? colors.warning : colors.border} />)}
                </Row>
              </Row>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
