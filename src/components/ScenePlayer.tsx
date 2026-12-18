import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Lesson } from '../content/types';
import { useApp } from '../state/AppContext';
import { Stage } from '../visuals/Stage';
import { Kai, type KaiMood } from '../visuals/Kai';
import { Button, Card, Row, T } from './ui';
import { radius, spacing } from '../theme/tokens';

export function KaiSays({ text, mood = 'happy' }: { text: string; mood?: KaiMood }) {
  const { colors } = useApp();
  return (
    <Row gap={spacing.md} style={{ alignItems: 'flex-end' }} accessibilityLabel={`Kai says: ${text}`}>
      <Kai mood={mood} size={52} />
      <View
        style={{
          flex: 1,
          backgroundColor: colors.primarySoft,
          borderRadius: radius.lg,
          borderBottomLeftRadius: 4,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
        }}
      >
        <T variant="small" color={colors.onPrimarySoft} style={{ fontWeight: '600' }}>
          {text}
        </T>
      </View>
    </Row>
  );
}

const MOODS: KaiMood[] = ['happy', 'think', 'wow', 'happy', 'proud'];

/**
 * Watch mode: the lesson as a short sequence of animated scenes, each with
 * a one- or two-sentence caption. Text is kept deliberately brief; the full
 * explanation lives in Read mode.
 */
export function ScenePlayer({
  lesson,
  onFinish,
  onQuiz,
  onRead,
}: {
  lesson: Lesson;
  onFinish: () => void;
  onQuiz: () => void;
  onRead: () => void;
}) {
  const { colors } = useApp();
  const scenes = lesson.scenes ?? [];
  const [i, setI] = useState(0);
  const done = i >= scenes.length;

  if (scenes.length === 0) {
    return (
      <Card tone="alt">
        <T>This lesson has no animation yet. Switch to Read for the full explanation.</T>
      </Card>
    );
  }

  if (done) {
    return (
      <View style={{ gap: spacing.lg }}>
        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Kai mood="proud" size={110} />
          <T variant="title" center>
            Lesson complete!
          </T>
          <T muted center>
            {lesson.revision.slice(0, 3).join('  ·  ')}
          </T>
        </Card>
        <Button label="Test yourself" icon="help-circle-outline" onPress={onQuiz} />
        <Button label="Read the deep dive" icon="book-outline" kind="secondary" onPress={onRead} />
        <Button label="Watch again" icon="refresh" kind="ghost" onPress={() => setI(0)} />
      </View>
    );
  }

  const s = scenes[i];
  const next = () => {
    if (i + 1 >= scenes.length) onFinish();
    setI(i + 1);
  };

  return (
    <View style={{ gap: spacing.md }}>
      <Stage visual={s.visual} step={s.step} params={s.params} description={s.caption} replayKey={`${lesson.id}-${i}`} />
      <Row gap={6} style={{ justifyContent: 'center' }}>
        {scenes.map((_, j) => (
          <Pressable
            key={j}
            onPress={() => setI(j)}
            accessibilityRole="button"
            accessibilityLabel={`Scene ${j + 1} of ${scenes.length}`}
            accessibilityState={{ selected: j === i }}
            hitSlop={8}
            style={{ paddingVertical: 8 }}
          >
            <View
              style={{
                width: j === i ? 22 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: j <= i ? colors.primary : colors.border,
              }}
            />
          </Pressable>
        ))}
      </Row>
      <T variant="heading" style={{ fontWeight: '500' }} accessibilityLiveRegion="polite">
        {s.caption}
      </T>
      {s.kai ? <KaiSays text={s.kai} mood={MOODS[i % MOODS.length]} /> : null}
      <Row gap={spacing.md} style={{ marginTop: spacing.sm }}>
        <Button
          label="Back"
          kind="secondary"
          icon="chevron-back"
          onPress={() => setI(Math.max(0, i - 1))}
          disabled={i === 0}
          style={{ flex: 1 }}
        />
        <Button
          label={i + 1 >= scenes.length ? 'Finish' : 'Next'}
          icon={i + 1 >= scenes.length ? 'flag-outline' : 'chevron-forward'}
          onPress={next}
          style={{ flex: 2 }}
        />
      </Row>
      <Row gap={spacing.xs} style={{ justifyContent: 'center' }}>
        <Ionicons name="hand-left-outline" size={14} color={colors.textMuted} />
        <T variant="label" muted>
          Tap the animation to replay it
        </T>
      </Row>
    </View>
  );
}
