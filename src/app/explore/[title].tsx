import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, ScrollView, View, type ListViewToken } from 'react-native';
import { router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { useApp } from '../../state/AppContext';
import { T } from '../../components/ui';
import { Kai, type KaiMood } from '../../visuals/Kai';
import { buildCards, type ExploreCard, type WikiArticle } from '../../explore/text';
import { fetchArticle, OfflineError, type Lang } from '../../explore/wiki';

const BG = '#0A1220';
const INK = '#FFFFFF';
const SOFT = 'rgba(255,255,255,0.75)';
const TEAL = '#4FD1C5';

let bestVoice: string | undefined | null = null;
async function pickVoice(): Promise<string | undefined> {
  if (bestVoice !== null) return bestVoice;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const en = voices.filter((v) => /^en[-_](US|GB|IN|AU)/i.test(v.language));
    const pick = en.find((v) => v.quality === 'Enhanced' && /US/i.test(v.language)) ?? en.find((v) => v.quality === 'Enhanced') ?? en.find((v) => /US/i.test(v.language));
    bestVoice = pick?.identifier;
  } catch {
    bestVoice = undefined;
  }
  return bestVoice;
}

type State = { status: 'loading' } | { status: 'error'; offline: boolean } | { status: 'ready'; article: WikiArticle; saved: boolean };

export default function ExploreScreen() {
  const { title, lang } = useLocalSearchParams<{ title: string; lang?: Lang }>();
  const { repo, lib, settings, updateSetting, notifyChanged } = useApp();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [attempt, setAttempt] = useState(0);
  const listRef = useRef<FlatList<ExploreCard>>(null);

  // Load: from the offline copy if we have one, otherwise from Wikipedia.
  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    setActive(0);
    setAnswers({});
    (async () => {
      const name = decodeURIComponent(title ?? '');
      const cached = await repo.cachedArticle(name).catch(() => null);
      if (cached) {
        const article = JSON.parse(cached.json) as WikiArticle;
        if (alive) setState({ status: 'ready', article, saved: cached.saved });
        await repo.cacheArticle(article.title, cached.json).catch(() => undefined);
        return;
      }
      try {
        const article = await fetchArticle(name, lang === 'en' ? 'en' : 'simple');
        const json = JSON.stringify(article);
        await repo.cacheArticle(article.title, json).catch(() => undefined);
        if (article.title !== name) await repo.cacheArticle(name, json).catch(() => undefined);
        const again = await repo.cachedArticle(article.title).catch(() => null);
        if (alive) setState({ status: 'ready', article, saved: !!again?.saved });
        notifyChanged();
      } catch (e) {
        if (alive) setState({ status: 'error', offline: e instanceof OfflineError });
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, lang, attempt]);

  const article = state.status === 'ready' ? state.article : null;
  const cards = useMemo(() => (article ? buildCards(article) : []), [article]);

  // A full Spark reel on the same topic, if there is one.
  const reel = useMemo(() => {
    if (!article) return null;
    const hit = lib.index.search(article.title, { kinds: ['lesson'], limit: 1 })[0];
    if (!hit?.doc.target.lessonId) return null;
    const words = article.title.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
    return words.some((w) => hit.doc.title.toLowerCase().includes(w)) ? { id: hit.doc.target.lessonId, title: hit.doc.title } : null;
  }, [article, lib]);

  const goTo = useCallback((i: number) => listRef.current?.scrollToOffset({ offset: i * height, animated: true }), [height]);

  // Kai reads the active card aloud and moves on when he finishes (except on questions).
  useEffect(() => {
    void Speech.stop();
    setSpeaking(false);
    const card = cards[active];
    if (!card || !focused || !settings.voiceOn) return;
    let cancelled = false;
    (async () => {
      const voice = await pickVoice();
      if (cancelled) return;
      Speech.speak(card.say, {
        language: 'en-US',
        rate: 0.98,
        voice,
        onStart: () => {
          if (!cancelled) setSpeaking(true);
        },
        onDone: () => {
          if (cancelled) return;
          setSpeaking(false);
          if (card.kind !== 'quiz' && card.kind !== 'end' && active + 1 < cards.length) setTimeout(() => !cancelled && goTo(active + 1), 900);
        },
        onStopped: () => {
          if (!cancelled) setSpeaking(false);
        },
        onError: () => {
          if (!cancelled) setSpeaking(false);
        },
      });
    })();
    return () => {
      cancelled = true;
      void Speech.stop();
    };
  }, [active, cards, focused, settings.voiceOn, goTo]);

  const onViewable = useRef(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.index != null) setActive(first.index);
  }).current;

  const toggleSave = async () => {
    if (state.status !== 'ready') return;
    const next = !state.saved;
    await repo.setArticleSaved(state.article.title, next).catch(() => undefined);
    setState({ ...state, saved: next });
    notifyChanged();
  };

  const header = (
    <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: 50 }}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back" style={{ padding: 10 }}>
        <Ionicons name="chevron-back" size={26} color={INK} />
      </Pressable>
      <T variant="label" style={{ color: TEAL, flex: 1, fontWeight: '800' }}>
        EXPLORE
      </T>
      {state.status === 'ready' ? (
        <>
          <Pressable onPress={() => updateSetting('voiceOn', !settings.voiceOn)} accessibilityRole="button" accessibilityLabel={settings.voiceOn ? "Turn off Kai's voice" : "Turn on Kai's voice"} style={{ padding: 10 }}>
            <Ionicons name={settings.voiceOn ? 'volume-high' : 'volume-mute'} size={24} color={INK} />
          </Pressable>
          <Pressable onPress={toggleSave} accessibilityRole="button" accessibilityLabel={state.saved ? 'Remove from saved' : 'Save for offline'} style={{ padding: 10 }}>
            <Ionicons name={state.saved ? 'bookmark' : 'bookmark-outline'} size={24} color={state.saved ? TEAL : INK} />
          </Pressable>
        </>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: BG }} onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}>
      <Stack.Screen options={{ headerShown: false }} />
      {state.status === 'loading' ? (
        <Center>
          <Kai mood="think" size={110} bg="#16243A" />
          <ActivityIndicator color={TEAL} />
          <T style={{ color: SOFT }}>Kai is reading up on {decodeURIComponent(title ?? '')}…</T>
        </Center>
      ) : state.status === 'error' ? (
        <Center>
          <Kai mood="oops" size={110} bg="#16243A" />
          <T variant="title" center style={{ color: INK }}>
            {state.offline ? "You're offline" : "Couldn't find that topic"}
          </T>
          <T center style={{ color: SOFT }}>
            {state.offline
              ? 'Explore needs the internet the first time you open a topic. Topics you have opened before work offline, and every Spark reel works offline.'
              : 'Try a different spelling or a broader word.'}
          </T>
          <Pill label="Try again" onPress={() => setAttempt((a) => a + 1)} />
        </Center>
      ) : height > 0 ? (
        <FlatList
          ref={listRef}
          data={cards}
          keyExtractor={(_, i) => String(i)}
          pagingEnabled
          snapToInterval={height}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          renderItem={({ item, index }) => (
            <CardView
              card={item}
              index={index}
              total={cards.length}
              height={height}
              top={insets.top + 54}
              talking={speaking && index === active}
              article={state.article}
              reel={reel}
              picked={answers[index]}
              onPick={(i) => setAnswers((a) => ({ ...a, [index]: i }))}
              onNext={() => goTo(index + 1)}
            />
          )}
        />
      ) : null}
      {header}
    </View>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 }}>{children}</View>;
}

function Pill({ label, onPress, icon, solid = true }: { label: string; onPress: () => void; icon?: React.ComponentProps<typeof Ionicons>['name']; solid?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ minHeight: 46, borderRadius: 23, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: solid ? TEAL : 'rgba(255,255,255,0.1)' }}
    >
      {icon ? <Ionicons name={icon} size={18} color={solid ? BG : INK} /> : null}
      <T variant="bodyStrong" style={{ color: solid ? BG : INK }}>
        {label}
      </T>
    </Pressable>
  );
}

function CardView({
  card,
  index,
  total,
  height,
  top,
  talking,
  article,
  reel,
  picked,
  onPick,
  onNext,
}: {
  card: ExploreCard;
  index: number;
  total: number;
  height: number;
  top: number;
  talking: boolean;
  article: WikiArticle;
  reel: { id: string; title: string } | null;
  picked?: number;
  onPick: (i: number) => void;
  onNext: () => void;
}) {
  const answered = picked !== undefined;
  const mood: KaiMood = card.kind === 'quiz' ? (answered ? (picked === card.quiz!.answer ? 'proud' : 'oops') : 'think') : card.kind === 'trick' ? 'wow' : 'happy';
  const source = article.lang === 'simple' ? 'Simple English Wikipedia' : 'English Wikipedia';

  return (
    <View style={{ height, paddingTop: top, paddingHorizontal: 18, paddingBottom: 14 }}>
      {/* progress dots */}
      <View style={{ flexDirection: 'row', gap: 3, marginBottom: 12 }}>
        {Array.from({ length: total }, (_, j) => (
          <View key={j} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: j <= index ? INK : 'rgba(255,255,255,0.2)' }} />
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 14, paddingBottom: 12, flexGrow: 1, justifyContent: card.image || card.kind === 'end' ? 'flex-start' : 'center' }}
        showsVerticalScrollIndicator={false}
      >
        {card.kind === 'intro' ? (
          <>
            {card.image ? <Image source={{ uri: card.image }} style={{ width: '100%', height: 210, borderRadius: 18, backgroundColor: '#16243A' }} resizeMode="cover" accessibilityLabel={`Picture of ${card.title}`} /> : null}
            <T variant="display" style={{ color: INK }}>
              {card.title}
            </T>
            {article.description ? (
              <T variant="label" style={{ color: TEAL }}>
                {article.description.toUpperCase()}
              </T>
            ) : null}
            <T variant="title" style={{ color: INK, fontWeight: '700', lineHeight: 32 }}>
              {card.text}
            </T>
            {reel ? (
              <Pill label={`Watch Spark's animated reel: ${reel.title}`} icon="play-circle" onPress={() => router.navigate({ pathname: '/', params: { lesson: reel.id } })} />
            ) : null}
          </>
        ) : card.kind === 'point' ? (
          <>
            <T variant="label" style={{ color: TEAL, fontWeight: '800' }}>
              {card.title.toUpperCase()}
            </T>
            <T variant="title" style={{ color: INK, fontWeight: '700', lineHeight: 33, fontSize: 24 }}>
              {card.text}
            </T>
            {card.image ? <Image source={{ uri: card.image }} style={{ width: '100%', height: 190, borderRadius: 18, backgroundColor: '#16243A' }} resizeMode="cover" accessibilityElementsHidden /> : null}
          </>
        ) : card.kind === 'facts' ? (
          <>
            <T variant="label" style={{ color: TEAL, fontWeight: '800' }}>
              REMEMBER THESE 3 THINGS
            </T>
            {card.items!.map((f, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 16, padding: 14 }}>
                <T variant="title" style={{ color: TEAL, fontWeight: '900' }}>
                  {i + 1}
                </T>
                <T variant="heading" style={{ color: INK, flex: 1, fontWeight: '600' }}>
                  {f}
                </T>
              </View>
            ))}
          </>
        ) : card.kind === 'trick' ? (
          <>
            <T variant="label" style={{ color: TEAL, fontWeight: '800' }}>
              {card.title.toUpperCase()}
            </T>
            <View style={{ backgroundColor: 'rgba(79,209,197,0.14)', borderRadius: 18, padding: 18 }}>
              <T variant="display" center style={{ color: INK, letterSpacing: 1 }}>
                {card.text}
              </T>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {card.items!.map((it, i) => (
                <View key={i} style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, flexDirection: 'row' }}>
                  <T variant="bodyStrong" style={{ color: TEAL }}>
                    {it[0].toUpperCase()}
                  </T>
                  <T variant="bodyStrong" style={{ color: INK }}>
                    {it.slice(1)}
                  </T>
                </View>
              ))}
            </View>
            <T variant="small" style={{ color: SOFT }}>
              {card.title.includes('first letters')
                ? 'Say the first letters out loud a few times, then try recalling the full list from them.'
                : 'Make up a silly story that links these words in order. Silly stories stick.'}
            </T>
          </>
        ) : card.kind === 'quiz' && card.quiz ? (
          <>
            <T variant="label" style={{ color: TEAL, fontWeight: '800' }}>
              {card.title.toUpperCase()}
            </T>
            <T variant="title" style={{ color: INK, fontWeight: '700', lineHeight: 32 }}>
              {card.quiz.prompt}
            </T>
            {card.quiz.options.map((o, i) => {
              const right = i === card.quiz!.answer;
              const bg = !answered ? 'rgba(255,255,255,0.1)' : right ? '#1F7A4D' : i === picked ? '#9B2C2C' : 'rgba(255,255,255,0.05)';
              return (
                <Pressable key={i} disabled={answered} onPress={() => onPick(i)} accessibilityRole="button" style={{ backgroundColor: bg, borderRadius: 12, padding: 13, minHeight: 46, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  {answered && right ? <Ionicons name="checkmark-circle" size={20} color={INK} /> : null}
                  <T variant="bodyStrong" style={{ color: INK, flex: 1 }}>
                    {o}
                  </T>
                </Pressable>
              );
            })}
            {answered ? (
              <>
                <T style={{ color: SOFT }}>{card.quiz.source}</T>
                <Pill label="Next" icon="arrow-down" onPress={onNext} />
              </>
            ) : null}
          </>
        ) : card.kind === 'end' ? (
          <>
            <T variant="title" style={{ color: INK }}>
              Keep exploring
            </T>
            {reel ? <Pill label={`Watch the Spark reel: ${reel.title}`} icon="play-circle" onPress={() => router.navigate({ pathname: '/', params: { lesson: reel.id } })} /> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(card.items ?? []).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => router.replace({ pathname: '/explore/[title]', params: { title: t, lang: article.lang } })}
                  accessibilityRole="button"
                  style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, minHeight: 44 }}
                >
                  <T variant="bodyStrong" style={{ color: INK }}>
                    {t}
                  </T>
                </Pressable>
              ))}
            </View>
            <View style={{ marginTop: 10, gap: 6 }}>
              <T variant="small" style={{ color: SOFT }}>
                Explained from the {source} article “{article.title}”, shared under the CC BY-SA 4.0 licence. Spark shortened it into cards; it was not written or checked by Spark, and no AI wrote it.
              </T>
              <Pill label="Read the full article" icon="open-outline" solid={false} onPress={() => void Linking.openURL(article.url)} />
            </View>
          </>
        ) : null}
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Kai mood={mood} size={50} talking={talking} bg="#16243A" />
        <T variant="small" style={{ color: 'rgba(255,255,255,0.55)', flex: 1 }}>
          {talking ? 'Kai is reading…' : index + 1 < total ? 'Swipe up for more' : `Source: ${source}`}
        </T>
      </View>
    </View>
  );
}
