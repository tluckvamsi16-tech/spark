import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { useApp } from '../state/AppContext';
import { VISUALS } from './index';
import { isVisualId } from './ids';
import { H, W, sceneDark, sceneLight } from './kit';
import { radius } from '../theme/tokens';

/**
 * A clock that ticks about 30 times a second while mounted. Visuals are pure
 * functions of time, which keeps every animation simple, deterministic and
 * identical on Android, iOS and web.
 */
export function useClock(running: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now - last > 32) {
        last = now;
        setT((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return t;
}

export function useReduceMotion(): boolean {
  const { settings } = useApp();
  const [os, setOs] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setOs).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOs);
    return () => sub.remove();
  }, []);
  return settings.reduceMotion || os;
}

interface StageProps {
  visual: string;
  step?: number;
  params?: Record<string, string | number | boolean>;
  /** Spoken description for screen readers. */
  description: string;
  height?: number;
  /** Changing this restarts the animation. */
  replayKey?: string | number;
}

function StageInner({ visual, step = 0, params = {}, description, height }: StageProps) {
  const { isDark } = useApp();
  const reduce = useReduceMotion();
  const t = useClock(!reduce);
  const c = isDark ? sceneDark : sceneLight;
  const Widget = isVisualId(visual) ? VISUALS[visual] : VISUALS.formula;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={description}
      style={{ width: '100%', aspectRatio: height ? undefined : W / H, height, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.bg }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Rect x={0} y={0} width={W} height={H} fill={c.bg} />
        {/* With reduced motion, show a settled frame 6 s into the animation. */}
        <Widget t={reduce ? 6 : t} step={step} p={params} c={c} />
      </Svg>
    </View>
  );
}

/** A stage driven by an outside clock (used by reels, which pause and sync to Kai's voice). */
export function StageCanvas({ visual, step = 0, params = {}, t, description }: { visual: string; step?: number; params?: StageProps['params']; t: number; description: string }) {
  const { isDark } = useApp();
  const reduce = useReduceMotion();
  const c = isDark ? sceneDark : sceneLight;
  const Widget = isVisualId(visual) ? VISUALS[visual] : VISUALS.formula;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={description} style={{ width: '100%', aspectRatio: W / H, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: c.bg }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
        <Rect x={0} y={0} width={W} height={H} fill={c.bg} />
        <Widget t={reduce ? 6 : t} step={step} p={params} c={c} />
      </Svg>
    </View>
  );
}

/** Tap the stage to replay the animation from the start. */
export function Stage(props: StageProps) {
  const [replays, setReplays] = useState(0);
  return (
    <Pressable onPress={() => setReplays((r) => r + 1)} accessibilityHint="Double tap to replay the animation">
      <StageInner key={`${props.replayKey ?? ''}-${replays}`} {...props} />
    </Pressable>
  );
}
