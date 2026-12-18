import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, View, type ListViewToken } from 'react-native';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useApp } from '../../state/AppContext';
import { Reel, REEL_BG } from '../../components/Reel';
import { T } from '../../components/ui';
import { Kai } from '../../visuals/Kai';
import { buildFeed, FEED_TABS, type FeedTab } from '../../engine/feed';
import { reelFor } from '../../voice/script';
import type { LessonProgress } from '../../engine/progress';

function dayNumber() {
  return Math.floor(Date.now() / 86_400_000);
}

export default function ReelsScreen() {
  const { lib, repo } = useApp();
  const params = useLocalSearchParams<{ lesson?: string }>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const player = useAudioPlayer(null);
  const listRef = useRef<FlatList<string>>(null);

  const [tab, setTab] = useState<FeedTab['id']>('foryou');
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const [base, setBase] = useState<{ progress: Map<string, LessonProgress>; reviews: string[] } | null>(null);
  const [seed] = useState(() => Date.now() % 100000);
  const [startAt, setStartAt] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'duckOthers' }).catch(() => undefined);
  }, []);

  // Read progress once per tab switch, so the order doesn't shuffle while you watch.
  useEffect(() => {
    let alive = true;
    Promise.all([repo.allProgress(), repo.reviewLessons()])
      .then(([progress, reviews]) => alive && setBase({ progress, reviews }))
      .catch(() => alive && setBase({ progress: new Map(), reviews: [] }));
    return () => {
      alive = false;
    };
  }, [repo, tab]);

  // Opened from a lesson or the library: jump to that reel in its subject tab.
  useEffect(() => {
    const id = params.lesson;
    if (!id) return;
    const lesson = lib.lesson(id);
    const group = lesson ? lib.subject(lesson.subjectId)?.group : undefined;
    if (group) {
      setTab(group);
      setStartAt(id);
    }
    router.setParams({ lesson: undefined });
  }, [params.lesson, lib]);

  const feed = useMemo(() => {
    if (!base) return [];
    return buildFeed({
      lessons: lib.lessons,
      tab,
      groupOf: (s) => lib.subject(s)?.group,
      progress: base.progress,
      reviewLessons: base.reviews,
      seed,
    });
  }, [base, tab, lib, seed]);

  const reels = useMemo(() => new Map(feed.map((id) => [id, reelFor(lib.lesson(id)!)])), [feed, lib]);

  useEffect(() => {
    if (!feed.length || !height) return;
    const idx = startAt ? Math.max(0, feed.indexOf(startAt)) : 0;
    setActive(idx);
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: idx * height, animated: false }));
    setStartAt(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed, height]);

  useEffect(() => {
    if (!focused) {
      try {
        player.pause();
      } catch {
        /* ignore */
      }
    }
  }, [focused, player]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.index != null) setActive(first.index);
  }).current;

  const next = useCallback(
    (from: number) => {
      const to = Math.min(from + 1, feed.length);
      listRef.current?.scrollToOffset({ offset: to * height, animated: true });
    },
    [feed.length, height],
  );

  const items = useMemo(() => [...feed, '__end__'], [feed]);

  return (
    <View style={{ flex: 1, backgroundColor: REEL_BG }} onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}>
      {height > 0 && base ? (
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(id) => `${tab}:${id}`}
          pagingEnabled
          snapToInterval={height}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          renderItem={({ item, index }) =>
            item === '__end__' ? (
              <EndCard height={height} empty={feed.length === 0} />
            ) : (
              <Reel
                reel={reels.get(item)!}
                height={height}
                active={focused && index === active}
                player={player}
                questionIndex={dayNumber() + index}
                topInset={insets.top}
                onNext={() => next(index)}
              />
            )
          }
        />
      ) : null}

      {/* Tabs float over the feed, like a video app */}
      <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: 46 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, alignItems: 'center', gap: 4 }}>
          {FEED_TABS.map((t) => {
            const on = t.id === tab;
            return (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={{ paddingHorizontal: 10, paddingVertical: 10, minHeight: 44, justifyContent: 'center' }}
              >
                <T variant="bodyStrong" style={{ color: on ? '#FFFFFF' : 'rgba(255,255,255,0.55)', fontWeight: on ? '800' : '600' }}>
                  {t.label}
                </T>
                <View style={{ height: 3, marginTop: 4, borderRadius: 2, backgroundColor: on ? '#4FD1C5' : 'transparent' }} />
              </Pressable>
            );
          })}
          <Pressable onPress={() => router.push('/search')} accessibilityRole="button" accessibilityLabel="Search" style={{ padding: 10, minHeight: 44, justifyContent: 'center' }}>
            <Ionicons name="search" size={22} color="#FFFFFF" />
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

function EndCard({ height, empty }: { height: number; empty: boolean }) {
  return (
    <View style={{ height, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14, backgroundColor: REEL_BG }}>
      <Kai mood="proud" size={120} bg="#16243A" />
      <T variant="title" center style={{ color: '#FFFFFF' }}>
        {empty ? 'No reels here yet' : "You've watched every reel here!"}
      </T>
      <T center style={{ color: 'rgba(255,255,255,0.7)' }}>
        Try another tab, test yourself in the Exam Hall, or train in the Brain Gym.
      </T>
      <Pressable
        onPress={() => router.push('/practice')}
        accessibilityRole="button"
        style={{ backgroundColor: '#4FD1C5', borderRadius: 24, paddingHorizontal: 22, minHeight: 48, justifyContent: 'center' }}
      >
        <T variant="bodyStrong" style={{ color: REEL_BG }}>
          Go to Practice
        </T>
      </Pressable>
    </View>
  );
}
