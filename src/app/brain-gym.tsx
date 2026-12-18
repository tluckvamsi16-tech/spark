import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../state/AppContext';
import { hash, dayKey } from '../engine/progress';
import { Card, IconBadge, Loading, Row, Screen, SectionHeader, T, type IconName } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { spacing } from '../theme/tokens';

const GAMES: { id: string; route: string; title: string; blurb: string; icon: IconName; skill: string; unit: string }[] = [
  { id: 'mixed', route: '/gym', title: 'Mental-maths sprint', blurb: '10 quick calculations using shortcut methods.', icon: 'flash-outline', skill: 'Calculation speed', unit: '/10' },
  { id: 'memory', route: '/memory', title: 'Memory Grid', blurb: 'Repeat a growing sequence of lit tiles.', icon: 'grid-outline', skill: 'Working memory', unit: ' tiles' },
  { id: 'patterns', route: '/patterns', title: 'Pattern Spotter', blurb: 'Find the next number before the clock runs out.', icon: 'trending-up-outline', skill: 'Pattern recognition', unit: '/10' },
  { id: 'lab', route: '/lab', title: "Kai's Lab", blurb: 'Science puzzles: reason it out with hints if you need them.', icon: 'flask-outline', skill: 'Scientific reasoning', unit: '' },
];

export default function BrainGymHub() {
  const { colors } = useApp();
  const { data } = useData(async (r) => ({
    mixed: await r.bestGym('mixed'),
    memory: await r.bestGym('memory'),
    patterns: await r.bestGym('patterns'),
    lab: [...(await r.labProgress()).values()].filter((p) => p.solved).length,
  }));
  if (!data) return <Screen edges={[]}><Loading /></Screen>;
  const daily = GAMES[hash(dayKey(Date.now())) % 3];

  return (
    <Screen edges={[]}>
      <T variant="title" accessibilityRole="header">Brain Gym</T>
      <View style={{ marginVertical: spacing.md }}>
        <KaiSays text={`Today's challenge: ${daily.title}. A few focused minutes a day beats an hour once a week!`} />
      </View>
      <Card tone="primary" onPress={() => router.push(daily.route as never)} accessibilityLabel={`Daily challenge: ${daily.title}`}>
        <Row gap={spacing.md}>
          <Ionicons name="star" size={24} color={colors.onPrimarySoft} />
          <View style={{ flex: 1 }}>
            <T variant="label" color={colors.onPrimarySoft}>DAILY CHALLENGE</T>
            <T variant="heading" color={colors.onPrimarySoft}>{daily.title}</T>
          </View>
          <Ionicons name="play-circle" size={32} color={colors.onPrimarySoft} />
        </Row>
      </Card>
      <SectionHeader title="All games" />
      {GAMES.map((g) => {
        const best = g.id === 'lab' ? `${data.lab} solved` : (() => {
          const b = data[g.id as 'mixed' | 'memory' | 'patterns'];
          return b.plays ? `Best ${b.best}${g.unit}` : 'Not played yet';
        })();
        return (
          <Card key={g.id} onPress={() => router.push(g.route as never)} style={{ marginBottom: spacing.sm }} accessibilityLabel={`${g.title}. ${g.blurb} ${best}`}>
            <Row gap={spacing.md}>
              <IconBadge name={g.icon} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <T variant="bodyStrong">{g.title}</T>
                <T variant="small" muted>{g.blurb}</T>
                <Row gap={spacing.md} style={{ marginTop: 2 }}>
                  <T variant="label" color={colors.primary}>{g.skill}</T>
                  <T variant="label" muted>{best}</T>
                </Row>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Row>
          </Card>
        );
      })}
    </Screen>
  );
}
