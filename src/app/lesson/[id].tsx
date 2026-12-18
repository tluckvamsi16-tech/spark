import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp, useData } from '../../state/AppContext';
import type { Lesson, RelationType } from '../../content/types';
import { Bullet, Button, Card, Chip, Collapsible, EmptyState, Gap, Row, T, type IconName } from '../../components/ui';
import { READING_WIDTH, radius, spacing } from '../../theme/tokens';
import { statusOf } from '../../components/LessonCard';
import { ScenePlayer } from '../../components/ScenePlayer';

function ModeToggle({ mode, onChange }: { mode: 'watch' | 'read'; onChange: (m: 'watch' | 'read') => void }) {
  const { colors } = useApp();
  const item = (m: 'watch' | 'read', label: string, icon: IconName) => {
    const on = mode === m;
    return (
      <Pressable
        onPress={() => onChange(m)}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{
          flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center',
          flexDirection: 'row', gap: spacing.sm, backgroundColor: on ? colors.primary : 'transparent',
        }}
      >
        <Ionicons name={icon} size={18} color={on ? colors.onPrimary : colors.text} />
        <T variant="bodyStrong" color={on ? colors.onPrimary : colors.text}>{label}</T>
      </Pressable>
    );
  };
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 4, borderRadius: radius.md + 4, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }}>
      {item('watch', 'Watch', 'play-circle-outline')}
      {item('read', 'Read', 'book-outline')}
    </View>
  );
}

const RELATION_LABEL: Record<RelationType, string> = {
  prerequisite: 'Builds on',
  'leads-to': 'Leads to',
  related: 'Related',
  'applies-in': 'Used in',
};

function Paragraphs({ text }: { text: string }) {
  return (
    <View style={{ gap: spacing.md }}>
      {text.split(/\n\n+/).map((p, i) => (
        <T key={i}>{p}</T>
      ))}
    </View>
  );
}

function Label({ children, color }: { children: string; color?: string }) {
  const { colors } = useApp();
  return (
    <T variant="label" color={color ?? colors.primary} style={{ marginTop: spacing.md, marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.6 }}>
      {children}
    </T>
  );
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lib, repo, colors, notifyChanged } = useApp();
  const lesson = lib.lesson(id ?? '');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Record<string, number>>({});
  const [bookmarked, setBookmarked] = useState(false);
  const completedRef = useRef(false);
  const [mode, setMode] = useState<'watch' | 'read'>('watch');
  const { data: progress } = useData((r) => r.getProgress(id ?? ''), [id]);

  useEffect(() => {
    if (!lesson) return;
    let alive = true;
    repo
      .markOpened(lesson.id)
      .then(() => repo.isBookmarked(lesson.id))
      .then((b) => {
        if (!alive) return;
        setBookmarked(b);
        notifyChanged();
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id]);

  useEffect(() => {
    completedRef.current = progress?.status === 'completed';
  }, [progress?.status]);

  const complete = useCallback(async () => {
    if (!lesson || completedRef.current) return;
    completedRef.current = true;
    await repo.markCompleted(lesson.id);
    notifyChanged();
  }, [lesson, repo, notifyChanged]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    if (mode === 'read' && contentOffset.y + layoutMeasurement.height >= contentSize.height - 160) void complete();
  };

  const toggleBookmark = async () => {
    if (!lesson) return;
    setBookmarked(await repo.toggleBookmark(lesson.id));
    notifyChanged();
  };

  if (!lesson) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <EmptyState icon="alert-circle-outline" title="Lesson not found" body="It may have been removed or renamed in a content update." />
      </SafeAreaView>
    );
  }

  const subject = lib.subject(lesson.subjectId);
  const accent = subject ? colors.accents[subject.accent] : colors.primary;
  const connections = lib.connections(lesson.id);
  const status = statusOf(progress ?? undefined);
  const mark = (key: string) => (e: { nativeEvent: { layout: { y: number } } }) => {
    positions.current[key] = e.nativeEvent.layout.y;
  };
  const jump = (key: string) => scrollRef.current?.scrollTo({ y: Math.max(0, (positions.current[key] ?? 0) - 8), animated: true });

  const jumpTargets: { key: string; label: string }[] = [
    { key: 'start', label: 'Basics' },
    ...(lesson.formulas.length ? [{ key: 'formulas', label: 'Formulas' }] : []),
    ...(lesson.shortcuts.length ? [{ key: 'shortcuts', label: 'Shortcuts' }] : []),
    { key: 'quiz', label: 'Quiz' },
    { key: 'related', label: 'Connections' },
    { key: 'revision', label: 'Revision' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Stack.Screen
        options={{
          title: subject?.title ?? '',
          headerRight: () => (
            <Pressable
              onPress={toggleBookmark}
              accessibilityRole="button"
              accessibilityLabel={bookmarked ? 'Remove from saved topics' : 'Save topic'}
              accessibilityState={{ selected: bookmarked }}
              hitSlop={12}
              style={{ padding: spacing.xs }}
            >
              <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={24} color={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={250}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 64, alignItems: 'center' }}
      >
        <View style={{ width: '100%', maxWidth: READING_WIDTH, gap: spacing.md }}>
          {/* Header */}
          <View style={{ gap: spacing.xs, paddingTop: spacing.sm }}>
            <T variant="label" color={accent}>
              {subject?.title} · {lesson.level[0].toUpperCase() + lesson.level.slice(1)} · {lesson.minutes} min · {status.label}
            </T>
            <T variant="display" accessibilityRole="header">
              {lesson.title}
            </T>
            <T muted>{lesson.summary}</T>
          </View>

          <Button
            label="Watch as a reel with Kai's voice"
            icon="play-circle"
            onPress={() => router.navigate({ pathname: '/', params: { lesson: lesson.id } })}
          />
          <ModeToggle mode={mode} onChange={setMode} />

          {mode === 'watch' ? (
            <ScenePlayer
              lesson={lesson}
              onFinish={() => void complete()}
              onQuiz={() => router.push(`/quiz?mode=lesson&id=${lesson.id}`)}
              onRead={() => setMode('read')}
            />
          ) : (
            <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {jumpTargets.map((j) => (
                <Chip key={j.key} label={j.label} onPress={() => jump(j.key)} />
              ))}
            </ScrollView>

            {lesson.safety ? (
              <Card style={{ backgroundColor: colors.dangerSoft, borderColor: colors.danger }}>
                <Row gap={spacing.sm}>
                  <Ionicons name="warning-outline" size={20} color={colors.danger} />
                  <T variant="bodyStrong" color={colors.danger}>
                    Safety
                  </T>
                </Row>
                <T color={colors.danger}>{lesson.safety}</T>
              </Card>
            ) : null}

            <View onLayout={mark('start')} style={{ gap: spacing.md }}>
              <Collapsible title="1 · What is it?" icon="information-circle-outline" initiallyOpen>
                <Paragraphs text={lesson.whatIsIt} />
              </Collapsible>

              <Collapsible title="2 · Imagine this" icon="image-outline" initiallyOpen>
                <View style={{ borderLeftWidth: 3, borderLeftColor: accent, paddingLeft: spacing.md }}>
                  <Paragraphs text={lesson.imagine} />
                </View>
              </Collapsible>

              <Collapsible title="3 · How does it work?" icon="cog-outline" initiallyOpen>
                <View style={{ gap: spacing.md }}>
                  {lesson.howItWorks.map((step, i) => (
                    <Row key={i} gap={spacing.md} style={{ alignItems: 'flex-start' }}>
                      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                        <T variant="label" color={colors.onPrimarySoft}>
                          {i + 1}
                        </T>
                      </View>
                      <T style={{ flex: 1 }}>{step}</T>
                    </Row>
                  ))}
                </View>
              </Collapsible>

              <Collapsible title="4 · Why does it work?" icon="bulb-outline" initiallyOpen>
                <Paragraphs text={lesson.whyItWorks} />
              </Collapsible>
            </View>

            <View onLayout={mark('formulas')}>
              <Collapsible title="5 · Laws and formulas" icon="calculator-outline" initiallyOpen={lesson.formulas.length > 0}
                badge={lesson.formulas.length ? String(lesson.formulas.length) : 'none'}>
                {lesson.formulas.length === 0 ? (
                  <T muted>This topic is descriptive; no formula is needed to understand it.</T>
                ) : (
                  <View style={{ gap: spacing.lg }}>
                    {lesson.formulas.map((f) => (
                      <View key={f.id} style={{ gap: spacing.xs }}>
                        <T variant="bodyStrong">{f.name}</T>
                        <View style={{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md }}>
                          <T variant="mono" accessibilityLabel={`Formula: ${f.expression}`}>
                            {f.expression}
                          </T>
                        </View>
                        {f.variables.map((v) => (
                          <Row key={v.symbol} gap={spacing.md} style={{ alignItems: 'flex-start' }}>
                            <T variant="mono" style={{ minWidth: 44 }}>
                              {v.symbol}
                            </T>
                            <T variant="small" style={{ flex: 1 }}>
                              {v.meaning}
                              {v.unit ? ` (${v.unit})` : ''}
                            </T>
                          </Row>
                        ))}
                        {f.notes ? <T variant="small" muted>{f.notes}</T> : null}
                        {f.example ? (
                          <>
                            <Label>Worked example</Label>
                            <T variant="small">{f.example}</T>
                          </>
                        ) : null}
                      </View>
                    ))}
                    {lesson.equations?.length ? (
                      <View style={{ gap: spacing.xs }}>
                        <Label>Balanced equations</Label>
                        {lesson.equations.map((eq) => (
                          <T key={eq} variant="mono">
                            {eq}
                          </T>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )}
              </Collapsible>
            </View>

            <Collapsible title="6 · Real-world examples" icon="globe-outline" initiallyOpen>
              <View style={{ gap: spacing.md }}>
                {lesson.examples.map((e) => (
                  <View key={e.title}>
                    <T variant="bodyStrong">{e.title}</T>
                    <T>{e.body}</T>
                  </View>
                ))}
              </View>
            </Collapsible>

            <View onLayout={mark('shortcuts')}>
              <Collapsible title="7 · Shortcuts and memory tricks" icon="flash-outline" badge={lesson.shortcuts.length ? String(lesson.shortcuts.length) : undefined}>
                {lesson.shortcuts.length === 0 ? (
                  <T muted>No reliable shortcut applies here: understanding the mechanism is the shortcut.</T>
                ) : (
                  <View style={{ gap: spacing.xl }}>
                    {lesson.shortcuts.map((s) => (
                      <View key={s.id}>
                        <T variant="heading">{s.name}</T>
                        <Label>Normal method</Label>
                        <T>{s.normal}</T>
                        <Label>The shortcut</Label>
                        <T>{s.shortcut}</T>
                        <Label>Why it works</Label>
                        <T>{s.why}</T>
                        <Label color={colors.success}>Use it when</Label>
                        <T>{s.validWhen}</T>
                        <Label color={colors.danger}>Avoid it when</Label>
                        <T>{s.notWhen}</T>
                        <Label>Worked examples</Label>
                        {s.examples.map((ex) => (
                          <Bullet key={ex}>
                            <T variant="mono">{ex}</T>
                          </Bullet>
                        ))}
                      </View>
                    ))}
                  </View>
                )}
              </Collapsible>
            </View>

            <Collapsible title="8 · Common misconceptions" icon="alert-circle-outline" initiallyOpen>
              <View style={{ gap: spacing.lg }}>
                {lesson.misconceptions.map((m) => (
                  <View key={m.myth}>
                    <Row gap={spacing.sm} style={{ alignItems: 'flex-start' }}>
                      <Ionicons name="close-circle-outline" size={20} color={colors.danger} />
                      <T style={{ flex: 1 }} color={colors.danger}>
                        {m.myth}
                      </T>
                    </Row>
                    <Row gap={spacing.sm} style={{ alignItems: 'flex-start', marginTop: spacing.xs }}>
                      <Ionicons name="checkmark-circle-outline" size={20} color={colors.success} />
                      <T style={{ flex: 1 }}>{m.fact}</T>
                    </Row>
                  </View>
                ))}
              </View>
            </Collapsible>

            <View onLayout={mark('quiz')}>
              <Card tone="primary">
                <T variant="heading" color={colors.onPrimarySoft}>
                  9 · Test your understanding
                </T>
                <T color={colors.onPrimarySoft}>
                  {lesson.questions.length} questions with worked explanations.
                  {progress?.bestScore != null ? ` Your best: ${Math.round(progress.bestScore * 100)}%.` : ''}
                </T>
                <Gap size="sm" />
                <Button label="Start quiz" icon="play-outline" onPress={() => router.push(`/quiz?mode=lesson&id=${lesson.id}`)} />
              </Card>
            </View>

            <View onLayout={mark('related')}>
              <Collapsible title="10 · Explore related topics" icon="git-network-outline" initiallyOpen badge={String(connections.length)}>
                <View style={{ gap: spacing.sm }}>
                  {connections.map((c) => (
                    <Pressable
                      key={c.lesson.id}
                      accessibilityRole="link"
                      accessibilityLabel={`${RELATION_LABEL[c.type]}: ${c.lesson.title}`}
                      onPress={() => router.push(`/lesson/${c.lesson.id}`)}
                      style={{ minHeight: 48, paddingVertical: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
                    >
                      <Ionicons name={relationIcon(c.type)} size={20} color={colors.primary} />
                      <View style={{ flex: 1 }}>
                        <T variant="label" muted>
                          {RELATION_LABEL[c.type]}
                        </T>
                        <T variant="bodyStrong">{c.lesson.title}</T>
                        {c.note ? <T variant="small" muted>{c.note}</T> : null}
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              </Collapsible>
            </View>

            <Collapsible title="11 · Advanced explanation" icon="layers-outline">
              <Paragraphs text={lesson.advanced} />
            </Collapsible>

            <View onLayout={mark('revision')}>
              <Collapsible title="12 · Quick revision" icon="list-outline" initiallyOpen>
                <View style={{ gap: spacing.sm }}>
                  {lesson.revision.map((r) => (
                    <Bullet key={r}>{r}</Bullet>
                  ))}
                </View>
              </Collapsible>
            </View>

            <Sources lesson={lesson} />

            {progress?.status === 'completed' ? (
              <Row gap={spacing.sm} style={{ justifyContent: 'center', paddingVertical: spacing.md }}>
                <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                <T color={colors.success}>Lesson complete</T>
              </Row>
            ) : (
              <Button kind="secondary" label="Mark as complete" icon="checkmark-outline" onPress={() => void complete()} />
            )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function relationIcon(t: RelationType): IconName {
  return t === 'prerequisite' ? 'arrow-back-circle-outline' : t === 'leads-to' ? 'arrow-forward-circle-outline' : t === 'applies-in' ? 'construct-outline' : 'link-outline';
}

function Sources({ lesson }: { lesson: Lesson }) {
  return (
    <View style={{ gap: spacing.xs, paddingTop: spacing.sm }}>
      <T variant="label" muted>
        REFERENCES FOR VERIFICATION
      </T>
      {lesson.sources.map((s) => (
        <T key={s.title} variant="small" muted>
          {s.title}
          {s.license ? ` · ${s.license}` : ''}
          {s.url ? ` · ${s.url}` : ''}
        </T>
      ))}
      <T variant="small" muted>
        Lesson text is original to Spark and is checked against these references.
      </T>
    </View>
  );
}
