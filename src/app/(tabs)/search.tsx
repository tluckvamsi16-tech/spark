import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';
import { OfflineError, searchBoth, type WikiHit } from '../../explore/wiki';
import type { DocKind, SearchHit } from '../../engine/search';
import { Card, Chip, EmptyState, Row, Screen, T, type IconName } from '../../components/ui';
import { radius, spacing } from '../../theme/tokens';

const FILTERS: { label: string; kinds?: DocKind[] }[] = [
  { label: 'All' },
  { label: 'Lessons', kinds: ['lesson'] },
  { label: 'Formulas', kinds: ['formula'] },
  { label: 'Shortcuts', kinds: ['shortcut'] },
  { label: 'Subjects', kinds: ['subject'] },
  { label: 'Practice', kinds: ['question'] },
];

const KIND_ICON: Record<DocKind, IconName> = {
  lesson: 'book-outline',
  formula: 'calculator-outline',
  shortcut: 'flash-outline',
  subject: 'library-outline',
  question: 'help-circle-outline',
};

const SUGGESTIONS = ['why is the sky blue', 'pythagoras', 'ohm', 'buoyancy', 'heart', 'cement', 'compound interest', 'trig values'];
const EXPLORE_IDEAS = ['Black hole', 'Volcano', 'DNA', 'Taj Mahal', 'Artificial intelligence', 'Photosynthesis', 'Roman Empire', 'Vaccine'];

function openExplore(title: string, lang?: string) {
  router.push({ pathname: '/explore/[title]', params: lang ? { title, lang } : { title } });
}

type WikiState = { status: 'idle' } | { status: 'loading' } | { status: 'done'; hits: WikiHit[] } | { status: 'error'; offline: boolean };

function useWikiSearch(query: string): WikiState {
  const [state, setState] = useState<WikiState>({ status: 'idle' });
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setState({ status: 'idle' });
      return;
    }
    let alive = true;
    setState({ status: 'loading' });
    const timer = setTimeout(() => {
      searchBoth(q)
        .then((hits) => alive && setState({ status: 'done', hits }))
        .catch((e) => alive && setState({ status: 'error', offline: e instanceof OfflineError }));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query]);
  return state;
}

export default function SearchScreen() {
  const { lib, colors } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(0);
  const deferred = useDeferredValue(query);
  const wiki = useWikiSearch(query);
  const { data: history } = useData((r) => r.exploreHistory(12));

  const hits: SearchHit[] = useMemo(
    () => (deferred.trim().length === 0 ? [] : lib.index.search(deferred, { kinds: FILTERS[filter].kinds, limit: 40 })),
    [deferred, filter, lib],
  );

  const open = (h: SearchHit) => {
    if (h.doc.target.lessonId) router.push(`/lesson/${h.doc.target.lessonId}`);
    else if (h.doc.target.subjectId) router.push(`/subject/${h.doc.target.subjectId}`);
  };

  return (
    <Screen>
      <T variant="display" accessibilityRole="header">
        Search & Explore
      </T>
      <T muted>Spark's lessons, plus any topic in the world from Wikipedia.</T>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderWidth: 1.5,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          marginTop: spacing.md,
          minHeight: 52,
        }}
      >
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search any topic…"
          placeholderTextColor={colors.textMuted}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          accessibilityLabel="Search the library"
          style={{ flex: 1, color: colors.text, fontSize: 17, paddingVertical: spacing.sm }}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.sm }}>
        {FILTERS.map((f, i) => (
          <Chip key={f.label} label={f.label} selected={filter === i} onPress={() => setFilter(i)} />
        ))}
      </ScrollView>

      {query.trim().length === 0 ? (
        <View style={{ marginTop: spacing.md }}>
          <T variant="label" muted>
            TRY
          </T>
          <Row gap={spacing.sm} style={{ flexWrap: 'wrap', marginTop: spacing.sm }}>
            {SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} onPress={() => setQuery(s)} />
            ))}
          </Row>
          <T variant="label" muted style={{ marginTop: spacing.xl }}>
            EXPLORE ANYTHING
          </T>
          <Row gap={spacing.sm} style={{ flexWrap: 'wrap', marginTop: spacing.sm }}>
            {EXPLORE_IDEAS.map((s) => (
              <Chip key={s} label={s} onPress={() => openExplore(s)} />
            ))}
          </Row>
          {history && history.length ? (
            <>
              <T variant="label" muted style={{ marginTop: spacing.xl }}>
                YOUR EXPLORED TOPICS (WORK OFFLINE)
              </T>
              {history.map((h) => (
                <Pressable key={h.title} onPress={() => openExplore(h.title)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Row gap={spacing.sm}>
                    <Ionicons name={h.saved ? 'bookmark' : 'time-outline'} size={18} color={h.saved ? colors.primary : colors.textMuted} />
                    <T>{h.title}</T>
                  </Row>
                </Pressable>
              ))}
            </>
          ) : null}
          <T variant="small" muted style={{ marginTop: spacing.lg }}>
            Spark's own lessons are searched on your phone, offline. Explore fetches free Wikipedia articles when you are
            online and turns them into short cards that Kai reads aloud.
          </T>
        </View>
      ) : hits.length === 0 && wiki.status !== 'done' && wiki.status !== 'loading' ? (
        <WikiResults state={wiki} />
      ) : (
        <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
          <T variant="label" muted accessibilityLiveRegion="polite">
            {hits.length} result{hits.length === 1 ? '' : 's'}
          </T>
          {hits.map((h) => (
            <Card key={h.doc.id} onPress={() => open(h)} accessibilityLabel={`${h.doc.kind}: ${h.doc.title}. ${h.doc.subtitle}`}>
              <Row gap={spacing.md} style={{ alignItems: 'flex-start' }}>
                <Ionicons name={KIND_ICON[h.doc.kind]} size={20} color={colors.primary} style={{ marginTop: 2 }} />
                <View style={{ flex: 1 }}>
                  <T variant="bodyStrong">{h.doc.title}</T>
                  <T variant="small" muted numberOfLines={2}>
                    {h.doc.subtitle}
                  </T>
                </View>
              </Row>
            </Card>
          ))}
          <WikiResults state={wiki} />
        </View>
      )}
    </Screen>
  );
}

function WikiResults({ state }: { state: WikiState }) {
  const { colors } = useApp();
  if (state.status === 'idle') return null;
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
      <Row gap={spacing.sm}>
        <Ionicons name="globe-outline" size={18} color={colors.primary} />
        <T variant="label" muted>
          EXPLORE ON WIKIPEDIA
        </T>
        {state.status === 'loading' ? <ActivityIndicator size="small" color={colors.primary} /> : null}
      </Row>
      {state.status === 'error' ? (
        <T variant="small" muted>
          {state.offline ? "You're offline. Spark's own lessons above still work; Explore needs the internet for new topics." : 'Wikipedia did not answer. Try again in a moment.'}
        </T>
      ) : null}
      {state.status === 'done' && state.hits.length === 0 ? (
        <T variant="small" muted>
          No Wikipedia articles found. Try another word.
        </T>
      ) : null}
      {state.status === 'done'
        ? state.hits.map((h) => (
            <Card key={`${h.lang}:${h.title}`} onPress={() => openExplore(h.title, h.lang)} accessibilityLabel={`Explore ${h.title}. ${h.description ?? ''}`}>
              <Row gap={spacing.md}>
                {h.thumb ? (
                  <Image source={{ uri: h.thumb }} style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: colors.surfaceAlt }} />
                ) : (
                  <View style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="sparkles-outline" size={22} color={colors.primary} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <T variant="bodyStrong">{h.title}</T>
                  {h.description ? (
                    <T variant="small" muted numberOfLines={2}>
                      {h.description}
                    </T>
                  ) : null}
                  {h.lang === 'en' ? (
                    <T variant="label" muted>
                      Standard Wikipedia (harder reading)
                    </T>
                  ) : null}
                </View>
                <Ionicons name="play-circle" size={28} color={colors.primary} />
              </Row>
            </Card>
          ))
        : null}
    </View>
  );
}
