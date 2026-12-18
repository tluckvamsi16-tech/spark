import React, { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../state/AppContext';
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

export default function SearchScreen() {
  const { lib, colors } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(0);
  const deferred = useDeferredValue(query);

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
        Search
      </T>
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
          placeholder="Concepts, formulas, questions…"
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
          <T variant="small" muted style={{ marginTop: spacing.lg }}>
            Search runs entirely on your phone. It understands common synonyms (boat → ship), partial words and small
            spelling mistakes.
          </T>
        </View>
      ) : hits.length === 0 ? (
        <EmptyState icon="search-outline" title="No matches" body="Try a broader word, or browse the Library. New topics arrive in content packs." />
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
        </View>
      )}
    </Screen>
  );
}
