import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { SUBJECT_GROUPS } from '../../content/curriculum';
import { subjectMastery } from '../../engine/progress';
import { Card, Gap, IconBadge, ProgressBar, Row, Screen, SectionHeader, T, type IconName } from '../../components/ui';
import { spacing } from '../../theme/tokens';

export default function LibraryScreen() {
  const { lib, colors } = useApp();
  const { data: progress } = useData((r) => r.allProgress());

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">
        Library
      </T>
      <T muted>
        {lib.lessons.length} lessons available offline · {lib.subjects.length} subjects mapped
      </T>
      {SUBJECT_GROUPS.map((group) => (
        <View key={group}>
          <SectionHeader title={group} />
          {lib.subjects
            .filter((s) => s.group === group)
            .map((s) => {
              const lessons = lib.lessonsFor(s.id);
              const mastery = progress ? subjectMastery(lessons, progress) : 0;
              const accent = colors.accents[s.accent];
              return (
                <Card
                  key={s.id}
                  onPress={() => router.push(`/subject/${s.id}`)}
                  style={{ marginBottom: spacing.sm }}
                  accessibilityLabel={`${s.title}. ${lessons.length} lessons available. ${Math.round(mastery * 100)} percent mastered.`}
                >
                  <Row gap={spacing.md}>
                    <IconBadge name={s.icon as IconName} color={accent} />
                    <View style={{ flex: 1 }}>
                      <T variant="bodyStrong">{s.title}</T>
                      <T variant="small" muted numberOfLines={2}>
                        {s.description}
                      </T>
                      <Gap size="xs" />
                      {lessons.length > 0 ? (
                        <>
                          <T variant="label" color={accent}>
                            {lessons.length} lesson{lessons.length === 1 ? '' : 's'}
                            {mastery > 0 ? ` · ${Math.round(mastery * 100)}% mastered` : ''}
                          </T>
                          {mastery > 0 ? (
                            <View style={{ marginTop: spacing.xs }}>
                              <ProgressBar value={mastery} color={accent} label={`${s.title} mastery`} />
                            </View>
                          ) : null}
                        </>
                      ) : (
                        <T variant="label" muted>
                          Syllabus only · lessons planned for phase {s.phase}
                        </T>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </Row>
                </Card>
              );
            })}
        </View>
      ))}
    </Screen>
  );
}
