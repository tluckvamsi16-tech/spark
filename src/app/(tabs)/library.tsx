import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { FEED_TABS } from '../../engine/feed';
import { subjectMastery } from '../../engine/progress';
import { statusOf } from '../../components/LessonCard';
import { Card, Chip, IconBadge, ProgressBar, Row, Screen, T, type IconName } from '../../components/ui';
import type { SubjectGroup } from '../../content/types';
import { spacing } from '../../theme/tokens';

const GROUP_TABS = FEED_TABS.filter((t) => t.id !== 'foryou') as { id: SubjectGroup; label: string }[];

export default function LibraryScreen() {
  const { lib, colors } = useApp();
  const { data: progress } = useData((r) => r.allProgress());
  const [group, setGroup] = useState<SubjectGroup>(GROUP_TABS[0].id);

  const subjects = lib.subjects.filter((s) => s.group === group);
  const withLessons = subjects.filter((s) => lib.lessonsFor(s.id).length > 0);
  const planned = subjects.filter((s) => lib.lessonsFor(s.id).length === 0);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="display" accessibilityRole="header">
          Library
        </T>
        <Pressable onPress={() => router.push('/search')} accessibilityRole="button" accessibilityLabel="Search lessons" hitSlop={8} style={{ padding: 8 }}>
          <Ionicons name="search" size={26} color={colors.text} />
        </Pressable>
      </Row>
      <T muted>{lib.lessons.length} lessons, each with a reel</T>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg, marginTop: spacing.sm }} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        {GROUP_TABS.map((g) => (
          <Chip key={g.id} label={g.label} selected={g.id === group} onPress={() => setGroup(g.id)} />
        ))}
      </ScrollView>

      {withLessons.map((s) => {
        const lessons = lib.lessonsFor(s.id);
        const mastery = progress ? subjectMastery(lessons, progress) : 0;
        const accent = colors.accents[s.accent];
        return (
          <View key={s.id} style={{ marginTop: spacing.lg }}>
            <Row gap={spacing.md} style={{ marginBottom: spacing.sm }}>
              <IconBadge name={s.icon as IconName} color={accent} />
              <View style={{ flex: 1 }}>
                <T variant="heading">{s.title}</T>
                <T variant="label" color={accent}>
                  {lessons.length} reel{lessons.length === 1 ? '' : 's'}
                  {mastery > 0 ? ` · ${Math.round(mastery * 100)}% mastered` : ''}
                </T>
              </View>
            </Row>
            {mastery > 0 ? <ProgressBar value={mastery} color={accent} label={`${s.title} mastery`} /> : null}
            {lessons.map((l) => {
              const st = statusOf(progress?.get(l.id));
              return (
                <Card key={l.id} style={{ marginTop: spacing.sm, paddingVertical: spacing.sm }} accessibilityLabel={`${l.title}. ${st.label}.`}>
                  <Row gap={spacing.md}>
                    <Pressable
                      onPress={() => router.navigate({ pathname: '/', params: { lesson: l.id } })}
                      accessibilityRole="button"
                      accessibilityLabel={`Watch the ${l.title} reel`}
                      hitSlop={6}
                      style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: accent, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Ionicons name="play" size={22} color="#FFFFFF" />
                    </Pressable>
                    <Pressable onPress={() => router.push(`/lesson/${l.id}`)} accessibilityRole="button" accessibilityLabel={`Open ${l.title}`} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
                      <T variant="bodyStrong">{l.title}</T>
                      <Row gap={4}>
                        <Ionicons name={st.icon} size={13} color={colors.textMuted} />
                        <T variant="label" muted>
                          {st.label} · {l.minutes} min read
                        </T>
                      </Row>
                    </Pressable>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </Row>
                </Card>
              );
            })}
          </View>
        );
      })}

      {planned.length ? (
        <View style={{ marginTop: spacing.xl }}>
          <T variant="label" muted>
            COMING IN LATER UPDATES
          </T>
          {planned.map((s) => (
            <Pressable key={s.id} onPress={() => router.push(`/subject/${s.id}`)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Row gap={spacing.sm}>
                <Ionicons name={s.icon as IconName} size={18} color={colors.textMuted} />
                <T muted>{s.title}</T>
              </Row>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
