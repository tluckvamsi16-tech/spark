import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { AudioPlayer } from 'expo-audio';
import type { Question } from '../content/types';
import { useApp } from '../state/AppContext';
import { StageCanvas } from '../visuals/Stage';
import { Kai, type KaiMood } from '../visuals/Kai';
import { T } from './ui';
import { VOICE } from '../voice/manifest';
import { estimateMs, FEEDBACK, narration, questionSpeech, type Reel as ReelData } from '../voice/script';
import { voiceKey } from '../voice/speakable';

export const REEL_BG = '#0A1220';
const INK = '#FFFFFF';
const DIM = 'rgba(255,255,255,0.42)';
const TEAL = '#4FD1C5';
const GAP_AFTER = 0.6; // seconds of breathing room after each line

type Phase = 'play' | 'ask' | 'answered';

/** A clock that can pause and resumes where it stopped; restarts when resetKey changes. */
function useSegmentClock(running: boolean, resetKey: string): number {
  const [t, setT] = useState(0);
  const acc = useRef(0);
  useEffect(() => {
    acc.current = 0;
    setT(0);
  }, [resetKey]);
  useEffect(() => {
    if (!running) return;
    const from = acc.current;
    const start = Date.now();
    let raf = 0;
    let last = 0;
    const tick = () => {
      const now = Date.now();
      if (now - last > 32) {
        last = now;
        acc.current = from + (now - start) / 1000;
        setT(acc.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, resetKey]);
  return t;
}

function lineSeconds(key: string, text: string): number {
  return (VOICE[key]?.ms ?? estimateMs(text)) / 1000;
}

/** Caption with the words lit up as Kai says them, like video subtitles. */
function Karaoke({ text, progress }: { text: string; progress: number }) {
  const words = text.split(' ');
  const total = text.length;
  let pos = 0;
  return (
    <T variant="title" style={{ color: DIM, fontSize: 22, lineHeight: 31, fontWeight: '800' }} accessibilityLiveRegion="polite" accessibilityLabel={text}>
      {words.map((w, i) => {
        const lit = pos / total < progress;
        pos += w.length + 1;
        return (
          <T key={i} variant="title" style={{ color: lit ? INK : DIM, fontSize: 22, lineHeight: 31, fontWeight: '800' }}>
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </T>
        );
      })}
    </T>
  );
}

function RailButton({ icon, label, onPress, active }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={{ alignItems: 'center', gap: 2, minWidth: 52, minHeight: 48 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={active ? TEAL : INK} />
      </View>
      <T variant="label" style={{ color: INK, fontSize: 11 }}>
        {label}
      </T>
    </Pressable>
  );
}

function optionsFor(q: Question): string[] {
  if (q.type === 'mcq') return q.options;
  if (q.type === 'truefalse') return ['True', 'False'];
  return [];
}

function isRight(q: Question, i: number): boolean {
  if (q.type === 'mcq') return q.answer === i;
  if (q.type === 'truefalse') return (i === 0) === q.answer;
  return false;
}

export interface ReelProps {
  reel: ReelData;
  height: number;
  active: boolean;
  player: AudioPlayer;
  /** Which of the reel's questions to ask this time. */
  questionIndex: number;
  topInset: number;
  onNext: () => void;
}

export function Reel({ reel, height, active, player, questionIndex, topInset, onNext }: ReelProps) {
  const { repo, settings, updateSetting, notifyChanged } = useApp();
  const { lesson, segments } = reel;
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>('play');
  const [paused, setPaused] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [fb, setFb] = useState(0);
  const askedAt = useRef(0);
  const voiceOn = settings.voiceOn;

  const q = reel.questions.length ? reel.questions[questionIndex % reel.questions.length] : null;
  const seg = segments[Math.min(i, segments.length - 1)];
  const running = active && !paused;
  const clockKey = `${phase}-${i}`;
  const t = useSegmentClock(running, clockKey);

  // What Kai is saying right now.
  const speaking = useMemo(() => {
    if (phase === 'play') return { key: seg.key, text: narration(seg.scene) };
    if (phase === 'ask' && q) return { key: q.key, text: questionSpeech(q.question) };
    if (phase === 'answered' && q && picked !== null) {
      const ok = isRight(q.question, picked);
      return { key: voiceKey(ok ? 'fb-ok' : 'fb-no', fb), text: ok ? FEEDBACK.ok[fb] : FEEDBACK.no[fb] };
    }
    return null;
  }, [phase, seg, q, picked, fb]);
  const speakSecs = speaking ? lineSeconds(speaking.key, speaking.text) : 0;
  const talking = running && speaking !== null && t < speakSecs;

  // Load bookmark state once.
  useEffect(() => {
    repo.isBookmarked(lesson.id).then(setSaved).catch(() => undefined);
  }, [repo, lesson.id]);

  // First time this reel plays, mark the lesson as opened.
  const opened = useRef(false);
  useEffect(() => {
    if (active && !opened.current) {
      opened.current = true;
      repo.markOpened(lesson.id).catch(() => undefined);
    }
  }, [active, repo, lesson.id]);

  // Voice: the active reel owns the shared player.
  const owns = useRef(false);
  useEffect(() => {
    if (!active) {
      if (owns.current) {
        owns.current = false;
        try {
          player.pause();
        } catch {
          /* player may already be released */
        }
      }
      return;
    }
    const clip = speaking ? VOICE[speaking.key] : undefined;
    owns.current = true;
    try {
      if (!voiceOn || !clip) {
        player.pause();
        return;
      }
      player.replace(clip.src);
      player.play();
    } catch {
      /* audio is optional; captions carry the content */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, speaking?.key, voiceOn]);

  useEffect(() => {
    if (!active || !owns.current) return;
    try {
      if (paused || !voiceOn) player.pause();
      else if (speaking && VOICE[speaking.key] && t < speakSecs) player.play();
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  // Advance through scenes in step with the voice.
  useEffect(() => {
    if (phase !== 'play' || !running) return;
    if (t < speakSecs + GAP_AFTER) return;
    if (i + 1 < segments.length) setI(i + 1);
    else if (q) {
      askedAt.current = Date.now();
      setPhase('ask');
      repo
        .markCompleted(lesson.id)
        .then(() => notifyChanged())
        .catch(() => undefined);
    } else onNext();
  }, [t, phase, running, speakSecs, i, segments.length, q, repo, lesson.id, notifyChanged, onNext]);

  const answer = async (choice: number) => {
    if (!q || picked !== null) return;
    setPicked(choice);
    setFb(Math.floor(Math.random() * FEEDBACK.ok.length));
    setPhase('answered');
    const correct = isRight(q.question, choice);
    try {
      await repo.recordAnswer({
        questionId: q.question.id,
        lessonId: lesson.id,
        subjectId: lesson.subjectId,
        correct,
        response: optionsFor(q.question)[choice] ?? String(choice),
        ms: Date.now() - askedAt.current,
      });
    } catch {
      /* non-fatal */
    }
  };

  const replay = () => {
    setPicked(null);
    setPhase('play');
    setI(0);
    setPaused(false);
  };

  const toggleSave = async () => {
    try {
      setSaved(await repo.toggleBookmark(lesson.id));
      notifyChanged();
    } catch {
      /* ignore */
    }
  };

  const captionProgress = phase === 'play' ? Math.min(1, t / Math.max(0.1, speakSecs * seg.captionShare)) : 1;
  const showKaiLine = phase === 'play' && !!seg.kai && t >= speakSecs * seg.captionShare - 0.15;
  const mood: KaiMood =
    phase === 'answered' && q && picked !== null ? (isRight(q.question, picked) ? 'proud' : 'oops') : phase === 'ask' ? 'think' : showKaiLine ? 'wow' : 'happy';
  const asking = phase !== 'play';
  const sceneT = phase === 'play' ? t : 8;

  return (
    <View style={{ height, backgroundColor: REEL_BG, paddingTop: topInset + 50, paddingHorizontal: 14 }} accessibilityLabel={`Reel: ${lesson.title}`}>
      {/* Story-style progress bars */}
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: 10 }}>
        {segments.map((_, j) => {
          const fill = asking || j < i ? 1 : j === i ? Math.min(1, t / (speakSecs + GAP_AFTER)) : 0;
          return (
            <View key={j} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}>
              <View style={{ width: `${fill * 100}%`, height: 3, backgroundColor: INK }} />
            </View>
          );
        })}
        {q ? <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: asking ? TEAL : 'rgba(255,255,255,0.22)' }} /> : null}
      </View>

      <T variant="label" style={{ color: TEAL, fontWeight: '700' }}>
        {lesson.title.toUpperCase()}
      </T>

      <View style={{ flex: 1, justifyContent: asking ? 'flex-start' : 'center', paddingBottom: asking ? 0 : 40 }}>
      {/* Animation: tap to pause, like any video */}
      <Pressable
        onPress={() => setPaused((p) => !p)}
        accessibilityRole="button"
        accessibilityLabel={paused ? 'Play' : 'Pause'}
        style={{ marginTop: 8, width: asking ? '62%' : '100%', alignSelf: 'center' }}
      >
        <StageCanvas visual={seg.scene.visual} step={seg.scene.step} params={seg.scene.params} t={active ? sceneT : 6} description={seg.caption} />
        {paused ? (
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 16 }}>
            <Ionicons name="play" size={64} color={INK} />
          </View>
        ) : null}
      </Pressable>

      <View style={{ flex: asking ? 1 : undefined, paddingRight: asking ? 0 : 64, paddingTop: 14 }}>
        {!asking ? (
          <>
            <View style={{ minHeight: 96 }}>
              <Karaoke text={seg.caption} progress={captionProgress} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 14, minHeight: 66 }}>
              <Kai mood={mood} size={62} talking={talking} bg="#16243A" />
              {showKaiLine ? (
                <View style={{ flex: 1, backgroundColor: 'rgba(79,209,197,0.16)', borderRadius: 16, borderBottomLeftRadius: 4, padding: 10 }}>
                  <T variant="bodyStrong" style={{ color: INK }}>
                    {seg.kai}
                  </T>
                </View>
              ) : (
                <T variant="small" style={{ color: DIM, marginBottom: 8 }}>
                  {talking ? 'Kai is explaining…' : ''}
                </T>
              )}
            </View>
          </>
        ) : q ? (
          <QuestionCard q={q.question} picked={picked} onPick={answer} mood={mood} talking={talking} onNext={onNext} onReplay={replay} />
        ) : null}
      </View>
      </View>

      {/* Right-hand action rail */}
      {!asking ? (
        <View style={{ position: 'absolute', right: 8, bottom: 14, gap: 10 }}>
          <RailButton icon={voiceOn ? 'volume-high' : 'volume-mute'} label={voiceOn ? 'Voice' : 'Muted'} onPress={() => updateSetting('voiceOn', !voiceOn)} />
          <RailButton icon={saved ? 'bookmark' : 'bookmark-outline'} label="Save" active={saved} onPress={toggleSave} />
          <RailButton icon="book-outline" label="Deep dive" onPress={() => router.push(`/lesson/${lesson.id}`)} />
          <RailButton icon="refresh" label="Replay" onPress={replay} />
        </View>
      ) : null}
    </View>
  );
}

function QuestionCard({
  q,
  picked,
  onPick,
  mood,
  talking,
  onNext,
  onReplay,
}: {
  q: Question;
  picked: number | null;
  onPick: (i: number) => void;
  mood: KaiMood;
  talking: boolean;
  onNext: () => void;
  onReplay: () => void;
}) {
  const opts = optionsFor(q);
  const done = picked !== null;
  const ok = done && isRight(q, picked);
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Kai mood={mood} size={48} talking={talking} bg="#16243A" />
        <T variant="bodyStrong" style={{ color: TEAL }}>
          {done ? (ok ? 'Correct!' : 'Not quite') : 'Quick question!'}
        </T>
      </View>
      <T variant="heading" style={{ color: INK, fontWeight: '700' }}>
        {q.prompt}
      </T>
      {opts.map((o, i) => {
        const right = isRight(q, i);
        const bg = !done ? 'rgba(255,255,255,0.1)' : right ? '#1F7A4D' : i === picked ? '#9B2C2C' : 'rgba(255,255,255,0.06)';
        return (
          <Pressable
            key={i}
            disabled={done}
            onPress={() => onPick(i)}
            accessibilityRole="button"
            accessibilityLabel={`${o}${done && right ? ', correct answer' : ''}`}
            style={{ backgroundColor: bg, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            {done && right ? <Ionicons name="checkmark-circle" size={20} color={INK} /> : null}
            {done && !right && i === picked ? <Ionicons name="close-circle" size={20} color={INK} /> : null}
            <T variant="bodyStrong" style={{ color: INK, flex: 1 }}>
              {o}
            </T>
          </Pressable>
        );
      })}
      {done ? (
        <>
          <T variant="small" style={{ color: 'rgba(255,255,255,0.8)' }}>
            {q.explanation}
          </T>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
            <Pressable onPress={onReplay} accessibilityRole="button" style={{ flex: 1, minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
              <Ionicons name="refresh" size={18} color={INK} />
              <T variant="bodyStrong" style={{ color: INK }}>
                Watch again
              </T>
            </Pressable>
            <Pressable onPress={onNext} accessibilityRole="button" style={{ flex: 1.4, minHeight: 46, borderRadius: 23, backgroundColor: TEAL, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
              <T variant="bodyStrong" style={{ color: REEL_BG }}>
                Next reel
              </T>
              <Ionicons name="arrow-down" size={18} color={REEL_BG} />
            </Pressable>
          </View>
        </>
      ) : null}
    </View>
  );
}
