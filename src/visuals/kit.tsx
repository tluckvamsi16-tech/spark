import React from 'react';
import { Platform } from 'react-native';
import { G, Line, Polygon, Text as SvgText, Circle, Rect, Path } from 'react-native-svg';

const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;

/** Canvas size every visual draws into (scaled to fit the screen). */
export const W = 320;
export const H = 220;

export interface SceneColors {
  bg: string;
  ink: string;
  muted: string;
  faint: string;
  accent: string;
  water: string;
  waterDeep: string;
  red: string;
  blue: string;
  amber: string;
  green: string;
  violet: string;
  rose: string;
  metal: string;
  fire: string;
  paper: string;
}

export const sceneLight: SceneColors = {
  bg: '#EEF3F2', ink: '#13233A', muted: '#5A6A7E', faint: '#C9D4D3', accent: '#2A6B67',
  water: '#7FB8E0', waterDeep: '#3F7FB5', red: '#C8453B', blue: '#3567B8', amber: '#C88A1E',
  green: '#3B8A4E', violet: '#7353B0', rose: '#C0587A', metal: '#7D8794', fire: '#E8742A', paper: '#FFFFFF',
};

export const sceneDark: SceneColors = {
  bg: '#14223A', ink: '#E6ECF2', muted: '#9FB0C4', faint: '#2E405C', accent: '#5FB3AB',
  water: '#2F6390', waterDeep: '#5C9BD1', red: '#E86B60', blue: '#79A2EA', amber: '#E3B04F',
  green: '#6EC48A', violet: '#B39AE8', rose: '#E58FAA', metal: '#A3AEBB', fire: '#F28C45', paper: '#1D2D47',
};

export interface WidgetProps {
  /** Seconds since this scene started. */
  t: number;
  /** Which stage of the explanation to show (from the scene script). */
  step: number;
  /** Extra parameters from the scene script. */
  p: Record<string, string | number | boolean>;
  c: SceneColors;
}

export type Widget = (props: WidgetProps) => React.ReactElement;

// ───── Timing helpers ─────
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => {
  const x = clamp01(k);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** 0→1 eased progress of an animation that starts at `delay` and lasts `dur` seconds. */
export const appear = (t: number, delay = 0, dur = 0.8) => ease((t - delay) / dur);
/** Smooth 0..1 oscillation with the given period. */
export const osc = (t: number, period = 2, phase = 0) => 0.5 - 0.5 * Math.cos(((t + phase) / period) * Math.PI * 2);
/** Repeating 0..1 sawtooth. */
export const loop = (t: number, period = 2, phase = 0) => (((t + phase) % period) + period) % period / period;

export const num = (v: unknown, d = 0) => (typeof v === 'number' ? v : typeof v === 'string' && v !== '' && !isNaN(+v) ? +v : d);
export const str = (v: unknown, d = '') => (typeof v === 'string' ? v : v === undefined ? d : String(v));

// ───── Drawing helpers ─────
export function Label({
  x, y, children, c, size = 11, color, anchor = 'middle', weight = '600', opacity = 1,
}: {
  x: number; y: number; children: React.ReactNode; c: SceneColors; size?: number; color?: string;
  anchor?: 'start' | 'middle' | 'end'; weight?: '400' | '600' | '700'; opacity?: number;
}) {
  return (
    <SvgText x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={color ?? c.ink} textAnchor={anchor} opacity={opacity}>
      {children}
    </SvgText>
  );
}

export function Arrow({
  x1, y1, x2, y2, color, width = 2, head = 7, opacity = 1, dash,
}: {
  x1: number; y1: number; x2: number; y2: number; color: string; width?: number; head?: number; opacity?: number; dash?: string;
}) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 1) return <G />;
  const hx = x2 - Math.cos(a) * head;
  const hy = y2 - Math.sin(a) * head;
  const p1 = `${x2},${y2}`;
  const p2 = `${hx + Math.cos(a + Math.PI / 2) * head * 0.55},${hy + Math.sin(a + Math.PI / 2) * head * 0.55}`;
  const p3 = `${hx + Math.cos(a - Math.PI / 2) * head * 0.55},${hy + Math.sin(a - Math.PI / 2) * head * 0.55}`;
  return (
    <G opacity={opacity}>
      <Line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
      <Polygon points={`${p1} ${p2} ${p3}`} fill={color} />
    </G>
  );
}

/** A small glowing dot used for particles, electrons, blood cells, photons. */
export function Dot({ x, y, r = 3, color, opacity = 1 }: { x: number; y: number; r?: number; color: string; opacity?: number }) {
  return <Circle cx={x} cy={y} r={r} fill={color} opacity={opacity} />;
}

export function Pill({ x, y, w, h, color, text, c, textColor }: { x: number; y: number; w: number; h: number; color: string; text: string; c: SceneColors; textColor?: string }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={h / 2} fill={color} />
      <Label x={x + w / 2} y={y + h / 2 + 4} c={c} color={textColor ?? '#FFFFFF'} size={11}>
        {text}
      </Label>
    </G>
  );
}

/** Point along a polyline path at fraction k (0..1). */
export function along(points: [number, number][], k: number): [number, number] {
  const segs: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    segs.push(d);
    total += d;
  }
  let target = (((k % 1) + 1) % 1) * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i]) {
      const f = segs[i] === 0 ? 0 : target / segs[i];
      return [lerp(points[i][0], points[i + 1][0], f), lerp(points[i][1], points[i + 1][1], f)];
    }
    target -= segs[i];
  }
  return points[points.length - 1];
}

export function polyPath(points: [number, number][], close = false) {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + (close ? ' Z' : '');
}

export function Wave({ y, amp, len, phase, color, x0 = 0, x1 = W, fill, bottom = H }: { y: number; amp: number; len: number; phase: number; color: string; x0?: number; x1?: number; fill?: string; bottom?: number }) {
  const pts: [number, number][] = [];
  for (let x = x0; x <= x1; x += 6) pts.push([x, y + Math.sin((x / len) * Math.PI * 2 + phase) * amp]);
  const d = polyPath(pts);
  return (
    <G>
      {fill ? <Path d={`${d} L${x1},${bottom} L${x0},${bottom} Z`} fill={fill} /> : null}
      <Path d={d} stroke={color} strokeWidth={2} fill="none" />
    </G>
  );
}
