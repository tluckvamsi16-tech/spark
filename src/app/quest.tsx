import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../state/AppContext';
import { QUEST, milestoneProgress } from '../content/quest';
import { Loading, ProgressBar, Row, Screen, T, type IconName } from '../components/ui';
import { KaiSays } from '../components/ScenePlayer';
import { radius, spacing } from '../theme/tokens';

export default function QuestScreen() {
  const { lib, colors } = useApp();
  const { data: progress } = useData((r) => r.allProgress());
  const [open, setOpen] = useState<string | null>(null);
  if (!progress) return <Screen edges={[]}><Loading /></Screen>;

  const completed = (id: string) => progress.get(id)?.status === 'completed';
  const states = QUEST.map((m) => ({ m, ...milestoneProgress(m, completed) }));
  const unlocked = states.filter((s) => s.unlocked).length;
  const next = states.find((s) => !s.unlocked);

  return (
    <Screen edges={[]}>
      <T variant="title" accessibilityRole="header">
        Rebuild Civilization
      </T>
      <T muted>Finish lessons to unlock inventions, from clean water to the space age.</T>
      <View style={{ marginVertical: spacing.md }}>
        <ProgressBar value={unlocked / QUEST.length} label="Civilization progress" />
        <T variant="label" muted style={{ marginTop: spacing.xs }}>
          {unlocked} of {QUEST.length} inventions unlocked
        </T>
      </View>
      <KaiSays
        mood={unlocked === QUEST.length ? 'proud' : 'happy'}
        text={next ? `Next up: ${next.m.title}. ${next.m.kai}` : 'You rebuilt all of civilization. Incredible work!'}
      />

      <View style={{ marginTop: spacing.xl }}>
        {states.map(({ m, done, total, unlocked: on }, i) => {
          const isOpen = open === m.id;
          const current = next?.m.id === m.id;
          const tint = on ? colors.primary : current ? colors.warning : colors.textMuted;
          return (
            <View key={m.id} style={{ flexDirection: 'row', gap: spacing.md }}>
              {/* the path */}
              <View style={{ alignItems: 'center', width: 56 }}>
                <View
                  style={{
                    width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? colors.primary : colors.surface, borderWidth: 3, borderColor: tint,
                  }}
                >
                  <Ionicons name={(on ? m.icon : current ? m.icon : 'lock-closed-outline') as IconName} size={26} color={on ? colors.onPrimary : tint} />
                </View>
                {i < states.length - 1 ? (
                  <View style={{ width: 4, flex: 1, minHeight: 24, backgroundColor: on ? colors.primary : colors.border, marginVertical: 2, borderRadius: 2 }} />
                ) : null}
              </View>
              <Pressable
                onPress={() => setOpen(isOpen ? null : m.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={`${m.title}, ${m.era}. ${on ? 'Unlocked' : `${done} of ${total} lessons done`}`}
                style={{ flex: 1, paddingBottom: spacing.lg }}
              >
                <T variant="label" color={tint}>{m.era.toUpperCase()}</T>
                <T variant="heading">{m.title}</T>
                <T variant="small" muted>{on ? 'Unlocked ✓' : `${done}/${total} lessons`}</T>
                {isOpen ? (
                  <View style={{ marginTop: spacing.sm, gap: spacing.xs, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border }}>
                    {m.lessons.map((id) => {
                      const l = lib.lesson(id);
                      if (!l) return null;
                      const d = completed(id);
                      return (
                        <Pressable key={id} onPress={() => router.push(`/lesson/${id}`)} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
                          <Row gap={spacing.sm}>
                            <Ionicons name={d ? 'checkmark-circle' : 'play-circle-outline'} size={20} color={d ? colors.success : colors.primary} />
                            <T style={{ flex: 1 }}>{l.title}</T>
                          </Row>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
