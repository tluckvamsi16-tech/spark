import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import {
  currentStreak, dailyPick, dayKey, recommend, subjectMastery, weakSubjects,
} from '../../engine/progress';
import { Button, Card, ErrorNote, Gap, IconBadge, Loading, ProgressBar, Row, Screen, SectionHeader, T, type IconName } from '../../components/ui';
import { LessonCard } from '../../components/LessonCard';
import { KaiSays } from '../../components/ScenePlayer';
import { SparkLogo } from '../../visuals/SparkLogo';
import { Stage } from '../../visuals/Stage';
import { QUEST, milestoneProgress } from '../../content/quest';
import { spacing } from '../../theme/tokens';

function greeting(h: number) {
  if (h < 5) return 'Still curious?';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const { lib, settings, colors } = useApp();
  const today = dayKey(Date.now());
  const { data, error, loading } = useData(async (repo) => ({
    progress: await repo.allProgress(),
    activity: await repo.activityFor(today),
    due: await repo.dueCount(),
    days: await repo.activeDays(),
    stats: await repo.subjectStats(),
    recent: await repo.recentlyCompleted(3),
    saved: await repo.bookmarks(),
  }), [today]);

  if (error) return <Screen><ErrorNote error={error} /></Screen>;
  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return null;

  const weak = weakSubjects(data.stats);
  const recs = recommend(lib, data.progress, weak.map((w) => w.subjectId), 4);
  const continueLesson = recs.find((l) => data.progress.get(l.id)?.status === 'opened');
  const next = recs.filter((l) => l.id !== continueLesson?.id).slice(0, 3);
  const pick = dailyPick(lib, data.progress, today);
  const streak = currentStreak(data.days, today);
  const questStates = QUEST.map((m) => milestoneProgress(m, (id) => data.progress.get(id)?.status === 'completed'));
  const questDone = questStates.filter((s) => s.unlocked).length;
  const questNext = QUEST.find((_, i) => !questStates[i].unlocked);
  const lessonGoal = settings.dailyLessonGoal;
  const qGoal = settings.dailyQuestionGoal;
  const goalProgress =
    (Math.min(1, data.activity.lesson / lessonGoal) + Math.min(1, data.activity.question / qGoal)) / 2;
  const subjectsWithLessons = lib.subjects
    .map((s) => ({ s, lessons: lib.lessonsFor(s.id) }))
    .filter((x) => x.lessons.length > 0)
    .map((x) => ({ ...x, mastery: subjectMastery(x.lessons, data.progress) }))
    .filter((x) => x.mastery > 0)
    .sort((a, b) => b.mastery - a.mastery);

  return (
    <Screen>
      <Row gap={spacing.sm}>
        <SparkLogo size={34} />
        <T variant="title" accessibilityRole="header">Spark</T>
        <View style={{ flex: 1 }} />
        <T variant="label" muted>
          {new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
        </T>
      </Row>
      <Gap />
      <KaiSays
        mood={data.progress.size === 0 ? 'wow' : 'happy'}
        text={
          data.progress.size === 0
            ? `${greeting(new Date().getHours())}! I'm Kai. Let's rebuild civilization with science, one discovery at a time!`
            : data.due > 0
              ? `${greeting(new Date().getHours())}! ${data.due} question${data.due === 1 ? ' is' : 's are'} ready for revision. Let's test your memory!`
              : `${greeting(new Date().getHours())}! Ready for today's experiment?`
        }
      />
      <Gap />

      {/* Today's goal */}
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="heading">Today’s knowledge goal</T>
          {settings.showStreak && streak > 0 ? (
            <Row gap={4} accessibilityLabel={`${streak} day learning streak`}>
              <Ionicons name="flame-outline" size={18} color={colors.warning} />
              <T variant="label" color={colors.warning}>
                {streak} day{streak === 1 ? '' : 's'}
              </T>
            </Row>
          ) : null}
        </Row>
        <Gap size="sm" />
        <ProgressBar value={goalProgress} label="Daily goal progress" />
        <Gap size="sm" />
        <Row gap={spacing.lg} style={{ flexWrap: 'wrap' }}>
          <T variant="small" muted>
            Lessons {Math.min(data.activity.lesson, lessonGoal)}/{lessonGoal}
          </T>
          <T variant="small" muted>
            Questions {Math.min(data.activity.question, qGoal)}/{qGoal}
          </T>
          <T variant="small" muted>
            Brain Gym {data.activity.gym > 0 ? 'done' : 'not yet'}
          </T>
        </Row>
      </Card>

      {/* Explore anything */}
      <Card onPress={() => router.push('/search')} style={{ marginTop: spacing.md }} accessibilityLabel="Explore any topic. Search anything and Kai explains it.">
        <Row gap={spacing.md}>
          <IconBadge name="planet-outline" color={colors.primary} />
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong">Explore any topic</T>
            <T variant="small" muted>
              Search anything in the world. Kai explains it in short cards, with memory tricks and a quick check.
            </T>
          </View>
          <Ionicons name="search" size={22} color={colors.primary} />
        </Row>
      </Card>

      {/* Kai's quest */}
      <SectionHeader title="Rebuild civilization" action="Open map" onAction={() => router.push('/quest')} />
      <Card onPress={() => router.push('/quest')} accessibilityLabel={`Kai's quest: ${questDone} of ${QUEST.length} inventions unlocked`}>
        <Row gap={spacing.md}>
          <IconBadge name={(questNext?.icon ?? 'rocket-outline') as IconName} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <T variant="bodyStrong">{questNext ? `Next invention: ${questNext.title}` : 'Civilization rebuilt!'}</T>
            <T variant="small" muted>{questDone} of {QUEST.length} unlocked</T>
            <View style={{ marginTop: spacing.xs }}>
              <ProgressBar value={questDone / QUEST.length} color={colors.warning} label="Quest progress" />
            </View>
          </View>
        </Row>
      </Card>

      {/* Continue */}
      {continueLesson ? (
        <>
          <SectionHeader title="Continue learning" />
          <LessonCard lesson={continueLesson} progress={data.progress.get(continueLesson.id)} />
        </>
      ) : null}

      {/* Fascinating */}
      {pick ? (
        <>
          <SectionHeader title="Learn something fascinating today" />
          <Card tone="primary" onPress={() => router.push(`/lesson/${pick.id}`)} accessibilityLabel={`Today's discovery: ${pick.title}`}>
            {pick.scenes?.[0] ? (
              <View style={{ marginBottom: spacing.md }} pointerEvents="none">
                <Stage visual={pick.scenes[0].visual} step={pick.scenes[0].step} params={pick.scenes[0].params} description={pick.scenes[0].caption} />
              </View>
            ) : null}
            <T variant="heading" color={colors.onPrimarySoft}>
              {pick.title}
            </T>
            <T variant="small" color={colors.onPrimarySoft}>{pick.summary}</T>
            <Row gap={spacing.xs} style={{ marginTop: spacing.sm }}>
              <Ionicons name="play-circle" size={18} color={colors.onPrimarySoft} />
              <T variant="label" color={colors.onPrimarySoft}>Watch the animated lesson</T>
            </Row>
          </Card>
        </>
      ) : null}

      {/* Practice shortcuts */}
      <SectionHeader title="Daily practice" />
      <Row gap={spacing.md}>
        <Card style={{ flex: 1 }} onPress={() => router.push('/quiz?mode=review')} accessibilityLabel={`Revision, ${data.due} due`}>
          <Ionicons name="repeat-outline" size={22} color={colors.primary} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>
            Revision
          </T>
          <T variant="small" muted>
            {data.due > 0 ? `${data.due} due now` : 'Nothing due'}
          </T>
        </Card>
        <Card style={{ flex: 1 }} onPress={() => router.push('/brain-gym')} accessibilityLabel="Brain Gym">
          <Ionicons name="flash-outline" size={22} color={colors.primary} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>
            Brain Gym
          </T>
          <T variant="small" muted>
            Daily challenge
          </T>
        </Card>
      </Row>
      <Gap />
      <Row gap={spacing.md}>
        <Card style={{ flex: 1 }} onPress={() => router.push('/exam')} accessibilityLabel="Exam Hall timed practice tests">
          <Ionicons name="timer-outline" size={22} color={colors.primary} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>Exam Hall</T>
          <T variant="small" muted>Timed practice test</T>
        </Card>
        <Card style={{ flex: 1 }} onPress={() => router.push('/lab')} accessibilityLabel="Kai's Lab science puzzles">
          <Ionicons name="flask-outline" size={22} color={colors.primary} />
          <T variant="bodyStrong" style={{ marginTop: spacing.sm }}>Kai’s Lab</T>
          <T variant="small" muted>Science puzzles</T>
        </Card>
      </Row>

      {/* Recommendations */}
      {next.length > 0 ? (
        <>
          <SectionHeader title="Recommended for you" action="Library" onAction={() => router.push('/library')} />
          {next.map((l) => (
            <LessonCard key={l.id} lesson={l} progress={data.progress.get(l.id)} />
          ))}
        </>
      ) : null}

      {/* Weak areas */}
      {weak.length > 0 ? (
        <>
          <SectionHeader title="Needs attention" />
          {weak.slice(0, 3).map((w) => {
            const s = lib.subject(w.subjectId);
            if (!s) return null;
            return (
              <Card key={w.subjectId} onPress={() => router.push(`/quiz?mode=subject&id=${s.id}`)} style={{ marginBottom: spacing.sm }}
                accessibilityLabel={`${s.title}, ${Math.round((w.correct / w.answered) * 100)} percent accuracy. Practise now.`}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="bodyStrong">{s.title}</T>
                  <T variant="label" color={colors.danger}>
                    {Math.round((w.correct / w.answered) * 100)}% accuracy
                  </T>
                </Row>
                <T variant="small" muted>Tap to practise this subject</T>
              </Card>
            );
          })}
        </>
      ) : null}

      {/* Mastery */}
      {subjectsWithLessons.length > 0 ? (
        <>
          <SectionHeader title="Subject mastery" action="Details" onAction={() => router.push('/you')} />
          <Card>
            {subjectsWithLessons.slice(0, 5).map(({ s, mastery }) => (
              <View key={s.id} style={{ marginBottom: spacing.md }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T variant="small">{s.title}</T>
                  <T variant="label" muted>
                    {Math.round(mastery * 100)}%
                  </T>
                </Row>
                <ProgressBar value={mastery} color={colors.accents[s.accent]} label={`${s.title} mastery`} />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {/* Recently learned */}
      {data.recent.length > 0 ? (
        <>
          <SectionHeader title="Recently learned" />
          {data.recent.map((p) => {
            const l = lib.lesson(p.lessonId);
            return l ? <LessonCard key={l.id} lesson={l} progress={p} /> : null;
          })}
        </>
      ) : null}

      {data.saved.length > 0 ? (
        <>
          <Gap />
          <Button kind="secondary" icon="bookmark-outline" label={`Saved topics (${data.saved.length})`} onPress={() => router.push('/bookmarks')} />
        </>
      ) : null}

      {data.progress.size === 0 ? (
        <>
          <Gap size="xl" />
          <Card tone="alt">
            <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
              <IconBadge name={'compass-outline' as IconName} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <T variant="bodyStrong">Everything works offline</T>
                <T variant="small" muted>
                  {lib.lessons.length} lessons across {lib.subjects.filter((s) => lib.lessonsFor(s.id).length > 0).length} subjects are
                  stored on this phone. Your progress never leaves it unless you export a backup.
                </T>
              </View>
            </Row>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
