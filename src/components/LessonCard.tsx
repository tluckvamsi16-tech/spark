import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { Lesson } from '../content/types';
import type { LessonProgress } from '../engine/progress';
import { isMastered } from '../engine/progress';
import { useApp } from '../state/AppContext';
import { spacing } from '../theme/tokens';
import { Card, IconBadge, Row, T, type IconName } from './ui';

const LEVEL_LABEL = { foundation: 'Foundation', intermediate: 'Intermediate', advanced: 'Advanced' } as const;

export function statusOf(p?: LessonProgress): { label: string; icon: IconName } {
  if (isMastered(p)) return { label: 'Mastered', icon: 'ribbon' };
  if (p?.status === 'completed') return { label: 'Completed', icon: 'checkmark-circle' };
  if (p) return { label: 'In progress', icon: 'ellipse-outline' };
  return { label: 'Not started', icon: 'ellipse-outline' };
}

export function LessonCard({
  lesson,
  progress,
  showSubject = true,
  eyebrow,
}: {
  lesson: Lesson;
  progress?: LessonProgress;
  showSubject?: boolean;
  eyebrow?: string;
}) {
  const { lib, colors } = useApp();
  const subject = lib.subject(lesson.subjectId);
  const accent = subject ? colors.accents[subject.accent] : colors.primary;
  const status = statusOf(progress);
  const done = progress?.status === 'completed';
  return (
    <Card
      onPress={() => router.push(`/lesson/${lesson.id}`)}
      accessibilityLabel={`${lesson.title}. ${subject?.title ?? ''}. ${LEVEL_LABEL[lesson.level]}, ${lesson.minutes} minutes. ${status.label}.`}
      style={{ marginBottom: spacing.md }}
    >
      <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
        <IconBadge name={(subject?.icon ?? 'book-outline') as IconName} color={accent} />
        <View style={{ flex: 1, gap: 2 }}>
          {eyebrow ? (
            <T variant="label" color={accent}>
              {eyebrow}
            </T>
          ) : null}
          <T variant="bodyStrong">{lesson.title}</T>
          <T variant="small" muted numberOfLines={2}>
            {lesson.summary}
          </T>
          <Row style={{ marginTop: spacing.xs, flexWrap: 'wrap' }} gap={spacing.md}>
            {showSubject && subject ? (
              <T variant="label" color={accent}>
                {subject.title}
              </T>
            ) : null}
            <T variant="label" muted>
              {LEVEL_LABEL[lesson.level]} · {lesson.minutes} min
            </T>
          </Row>
        </View>
        <Ionicons
          name={status.icon}
          size={22}
          color={done ? colors.success : colors.textMuted}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Row>
    </Card>
  );
}
