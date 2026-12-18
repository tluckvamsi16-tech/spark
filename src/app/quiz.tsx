import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../state/AppContext';
import type { Lesson, Question } from '../content/types';
import {
  describeAnswer, describeResponse, isCorrect, scoreSession, shuffle, type AnswerRecord, type Response,
} from '../engine/quiz';
import { Button, Card, EmptyState, Gap, Loading, ProgressBar, Row, T } from '../components/ui';
import { READING_WIDTH, radius, spacing } from '../theme/tokens';
import { Kai } from '../visuals/Kai';

type Mode = 'lesson' | 'review' | 'mistakes' | 'subject';
interface Item {
  question: Question;
  lesson: Lesson;
  /** Display order of MCQ options (indices into question.options). */
  order: number[];
}

const MAX_ITEMS = 12;

function formatMs(ms: number) {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export default function QuizScreen() {
  const params = useLocalSearchParams<{ mode?: string; id?: string }>();
  const mode = (params.mode ?? 'lesson') as Mode;
  const refId = params.id ?? null;
  const { lib, repo, colors, notifyChanged } = useApp();

  const [items, setItems] = useState<Item[] | null>(null);
  const [nextDue, setNextDue] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<Response | null>(null);
  const [numeric, setNumeric] = useState('');
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<(AnswerRecord & { response: Response })[]>([]);
  const [runKey, setRunKey] = useState(0);
  const startedAt = useRef(Date.now());

  // Build the question set
  useEffect(() => {
    let alive = true;
    (async () => {
      const seed = Date.now();
      const toItem = (question: Question, lesson: Lesson): Item => ({
        question,
        lesson,
        order: question.type === 'mcq' ? shuffle(question.options.map((_, i) => i), seed + question.id.length) : [],
      });
      let list: Item[] = [];
      if (mode === 'lesson' && refId) {
        const l = lib.lesson(refId);
        if (l) list = l.questions.map((q) => toItem(q, l));
      } else if (mode === 'subject' && refId) {
        const all = lib.lessonsFor(refId).flatMap((l) => l.questions.map((q) => toItem(q, l)));
        list = shuffle(all, seed).slice(0, MAX_ITEMS);
      } else if (mode === 'review') {
        const cards = await repo.dueCards(MAX_ITEMS);
        list = cards.map((c) => lib.question(c.questionId)).filter((x) => !!x).map((x) => toItem(x!.question, x!.lesson));
        if (list.length === 0) setNextDue(await repo.nextDueAt());
      } else if (mode === 'mistakes') {
        const m = await repo.mistakes(MAX_ITEMS);
        list = m.map((c) => lib.question(c.questionId)).filter((x) => !!x).map((x) => toItem(x!.question, x!.lesson));
      }
      if (alive) {
        setItems(list);
        setIndex(0);
        setAnswers([]);
        setChecked(false);
        setResponse(null);
        setNumeric('');
        startedAt.current = Date.now();
      }
    })().catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [mode, refId, lib, repo, runKey]);

  const title = useMemo(() => {
    if (mode === 'lesson' && refId) return lib.lesson(refId)?.title ?? 'Quiz';
    if (mode === 'subject' && refId) return lib.subject(refId)?.title ?? 'Practice';
    return mode === 'review' ? 'Revision' : 'Mistake review';
  }, [mode, refId, lib]);

  if (!items) return <Loading />;

  const header = <Stack.Screen options={{ title }} />;

  if (items.length === 0) {
    const body =
      mode === 'review'
        ? nextDue
          ? `Nothing is due. Your next review unlocks ${new Date(nextDue).toLocaleString()}.`
          : 'Answer some lesson questions first; they will come back here on a spaced schedule.'
        : mode === 'mistakes'
          ? 'No mistakes to review. Questions you get wrong will appear here until you answer them correctly.'
          : 'No questions are available for this selection yet.';
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
        {header}
        <EmptyState icon="checkmark-done-outline" title="All caught up" body={body} action={<Button label="Back" kind="secondary" onPress={() => router.back()} />} />
      </View>
    );
  }

  const done = index >= items.length;

  if (done) {
    const score = scoreSession(answers);
    const wrong = answers
      .map((a, i) => ({ a, item: items[i] }))
      .filter((x) => !x.a.correct);
    return (
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, alignItems: 'center' }}>
        {header}
        <View style={{ width: '100%', maxWidth: READING_WIDTH, gap: spacing.md }}>
          <Card style={{ alignItems: 'center' }}>
            <T variant="label" muted>
              SCORE
            </T>
            <T variant="display" accessibilityLabel={`${score.correct} out of ${score.total} correct, ${score.percent} percent`}>
              {score.correct} / {score.total}
            </T>
            <T muted>
              {score.percent}% · {formatMs(score.totalMs)} total · {formatMs(score.avgMs)} per question
            </T>
            <Gap size="sm" />
            <T center>
              {score.percent >= 80
                ? 'Strong understanding. These questions will return at growing intervals to keep it that way.'
                : score.percent >= 50
                  ? 'Good progress. The ones you missed will come back in about ten minutes for another try.'
                  : 'This topic needs another look. Reread the "How does it work?" section, then try again.'}
            </T>
          </Card>
          {wrong.length > 0 ? (
            <>
              <T variant="heading">Review your mistakes</T>
              {wrong.map(({ a, item }) => (
                <Card key={item.question.id}>
                  <T variant="bodyStrong">{item.question.prompt}</T>
                  <T variant="small" color={colors.danger}>
                    Your answer: {describeResponse(item.question, a.response)}
                  </T>
                  <T variant="small" color={colors.success}>
                    Correct answer: {describeAnswer(item.question)}
                  </T>
                  <Gap size="xs" />
                  <T variant="small">{item.question.explanation}</T>
                </Card>
              ))}
            </>
          ) : null}
          <Button label="Try again" icon="refresh-outline" onPress={() => setRunKey((k) => k + 1)} />
          {mode === 'lesson' && refId ? (
            <Button label="Back to lesson" kind="secondary" onPress={() => router.back()} />
          ) : (
            <Button label="Done" kind="secondary" onPress={() => router.back()} />
          )}
        </View>
      </ScrollView>
    );
  }

  const item = items[index];
  const q = item.question;
  const currentResponse: Response | null = q.type === 'numeric' ? (numeric.trim() ? { type: 'numeric', value: numeric } : null) : response;
  const correct = checked && currentResponse ? isCorrect(q, currentResponse) : false;

  const check = async () => {
    if (!currentResponse || checked) return;
    const ms = Date.now() - startedAt.current;
    const ok = isCorrect(q, currentResponse);
    setChecked(true);
    setAnswers((prev) => [...prev, { questionId: q.id, correct: ok, ms, response: currentResponse }]);
    try {
      await repo.recordAnswer({
        questionId: q.id,
        lessonId: item.lesson.id,
        subjectId: item.lesson.subjectId,
        correct: ok,
        response: describeResponse(q, currentResponse),
        ms,
      });
    } catch {
      // Progress write failed; the quiz continues and the result is still shown.
    }
  };

  const next = async () => {
    const isLast = index + 1 >= items.length;
    if (isLast) {
      const all = answers;
      const s = scoreSession(all);
      try {
        await repo.recordQuizSession(mode, refId, s.total, s.correct, s.totalMs);
      } catch {
        /* non-fatal */
      }
      notifyChanged();
    }
    setIndex((i) => i + 1);
    setChecked(false);
    setResponse(null);
    setNumeric('');
    startedAt.current = Date.now();
  };

  const optionStyle = (selected: boolean, isAnswer: boolean, isChosenWrong: boolean) => ({
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: selected || (checked && isAnswer) ? 2 : 1,
    borderColor: checked && isAnswer ? colors.success : isChosenWrong ? colors.danger : selected ? colors.primary : colors.border,
    backgroundColor: checked && isAnswer ? colors.successSoft : isChosenWrong ? colors.dangerSoft : colors.surface,
    padding: spacing.md,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: spacing.md,
  });

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: spacing.lg, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
      {header}
      <View style={{ width: '100%', maxWidth: READING_WIDTH, gap: spacing.md }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T variant="label" muted>
            Question {index + 1} of {items.length}
          </T>
          <T variant="label" muted>
            {['', 'Easy', 'Medium', 'Hard'][q.difficulty]}
          </T>
        </Row>
        <ProgressBar value={index / items.length} label="Quiz progress" />
        {mode !== 'lesson' ? (
          <T variant="label" color={colors.primary}>
            {item.lesson.title}
          </T>
        ) : null}
        <T variant="title" accessibilityRole="header">
          {q.prompt}
        </T>

        {q.type === 'mcq' &&
          item.order.map((optIndex) => {
            const selected = response?.type === 'mcq' && response.choice === optIndex;
            const isAnswer = optIndex === q.answer;
            const chosenWrong = checked && selected && !isAnswer;
            return (
              <Pressable
                key={optIndex}
                disabled={checked}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: checked }}
                accessibilityLabel={`${q.options[optIndex]}${checked && isAnswer ? ', correct answer' : ''}${chosenWrong ? ', your answer, incorrect' : ''}`}
                onPress={() => setResponse({ type: 'mcq', choice: optIndex })}
                style={optionStyle(selected, isAnswer, chosenWrong)}
              >
                <Ionicons
                  name={checked && isAnswer ? 'checkmark-circle' : chosenWrong ? 'close-circle' : selected ? 'radio-button-on' : 'radio-button-off'}
                  size={22}
                  color={checked && isAnswer ? colors.success : chosenWrong ? colors.danger : selected ? colors.primary : colors.textMuted}
                />
                <T style={{ flex: 1 }}>{q.options[optIndex]}</T>
              </Pressable>
            );
          })}

        {q.type === 'truefalse' && (
          <Row gap={spacing.md}>
            {[true, false].map((v) => {
              const selected = response?.type === 'truefalse' && response.value === v;
              const isAnswer = v === q.answer;
              const chosenWrong = checked && selected && !isAnswer;
              return (
                <Pressable
                  key={String(v)}
                  disabled={checked}
                  accessibilityRole="radio"
                  accessibilityState={{ selected, disabled: checked }}
                  onPress={() => setResponse({ type: 'truefalse', value: v })}
                  style={[optionStyle(selected, isAnswer, chosenWrong), { flex: 1, justifyContent: 'center' }]}
                >
                  <T variant="bodyStrong">{v ? 'True' : 'False'}</T>
                </Pressable>
              );
            })}
          </Row>
        )}

        {q.type === 'numeric' && (
          <View>
            <TextInput
              value={numeric}
              onChangeText={setNumeric}
              editable={!checked}
              keyboardType="numeric"
              placeholder="Your answer"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={`Answer${q.unit ? ' in ' + q.unit : ''}`}
              onSubmitEditing={check}
              returnKeyType="done"
              style={{
                minHeight: 52,
                borderWidth: 1.5,
                borderRadius: radius.md,
                borderColor: checked ? (correct ? colors.success : colors.danger) : colors.border,
                backgroundColor: colors.surface,
                color: colors.text,
                fontSize: 20,
                paddingHorizontal: spacing.md,
              }}
            />
            {q.unit ? (
              <T variant="small" muted style={{ marginTop: spacing.xs }}>
                Unit: {q.unit}
                {q.tolerance ? ` · answers within ±${q.tolerance} are accepted` : ''}
              </T>
            ) : null}
          </View>
        )}

        {checked ? (
          <Card style={{ backgroundColor: correct ? colors.successSoft : colors.dangerSoft, borderColor: correct ? colors.success : colors.danger }} accessibilityLiveRegion="polite">
            <Row gap={spacing.sm}>
              <Kai mood={correct ? 'proud' : 'think'} size={40} />
              <Ionicons name={correct ? 'checkmark-circle' : 'close-circle'} size={22} color={correct ? colors.success : colors.danger} />
              <T variant="bodyStrong" color={correct ? colors.success : colors.danger}>
                {correct ? 'Correct' : `Not quite. Answer: ${describeAnswer(q)}`}
              </T>
            </Row>
            <Gap size="xs" />
            <T>{q.explanation}</T>
          </Card>
        ) : null}

        {checked ? (
          <Button label={index + 1 >= items.length ? 'See results' : 'Next question'} icon="arrow-forward" onPress={next} />
        ) : (
          <Button label="Check answer" onPress={check} disabled={!currentResponse} />
        )}
      </View>
    </ScrollView>
  );
}
