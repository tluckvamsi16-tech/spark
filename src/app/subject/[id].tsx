import React from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useApp, useData } from '../../state/AppContext';
import { subjectMastery } from '../../engine/progress';
import { Bullet, Button, Card, EmptyState, Gap, ProgressBar, Screen, SectionHeader, T } from '../../components/ui';
import { LessonCard } from '../../components/LessonCard';
import { spacing } from '../../theme/tokens';

export default function SubjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lib, colors } = useApp();
  const subject = lib.subject(id ?? '');
  const { data: progress } = useData((r) => r.allProgress());

  if (!subject) {
    return (
      <Screen edges={[]}>
        <EmptyState icon="alert-circle-outline" title="Subject not found" body="This subject may have been removed from the library." />
      </Screen>
    );
  }
  const lessons = lib.lessonsFor(subject.id);
  const accent = colors.accents[subject.accent];
  const mastery = progress ? subjectMastery(lessons, progress) : 0;
  const covered = new Set(lessons.map((l) => l.title.toLowerCase()));

  return (
    <Screen edges={[]}>
      <Stack.Screen options={{ title: subject.title }} />
      <T variant="label" color={accent}>
        {subject.group}
      </T>
      <T variant="title" accessibilityRole="header">
        {subject.title}
      </T>
      <T muted>{subject.description}</T>
      {lessons.length > 0 ? (
        <>
          <Gap />
          <ProgressBar value={mastery} color={accent} label={`${subject.title} mastery`} />
          <Gap size="xs" />
          <T variant="label" muted>
            {Math.round(mastery * 100)}% mastered
          </T>
          <Gap />
          <Button
            kind="secondary"
            icon="help-circle-outline"
            label="Practise this subject"
            onPress={() => router.push(`/quiz?mode=subject&id=${subject.id}`)}
          />
        </>
      ) : null}

      <SectionHeader title={`Lessons (${lessons.length})`} />
      {lessons.length === 0 ? (
        <Card tone="alt">
          <T>
            No lessons are installed for this subject yet. They are scheduled for roadmap phase {subject.phase} and will
            arrive as an offline content pack. The syllabus below shows what will be covered.
          </T>
        </Card>
      ) : (
        lessons.map((l) => <LessonCard key={l.id} lesson={l} progress={progress?.get(l.id)} showSubject={false} />)
      )}

      <SectionHeader title="Syllabus" />
      <Card>
        {subject.plannedTopics.map((t) => (
          <Bullet key={t} color={covered.has(t.toLowerCase()) ? colors.success : accent}>
            <T variant="small" style={{ marginBottom: spacing.xs }}>
              {t}
            </T>
          </Bullet>
        ))}
      </Card>
    </Screen>
  );
}
