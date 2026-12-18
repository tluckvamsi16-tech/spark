import React from 'react';
import { G, Rect, Circle, Line, Path, Polygon } from 'react-native-svg';
import { Arrow, Dot, Label, W, H, appear, clamp01, ease, lerp, loop, num, osc, polyPath, str, along, type WidgetProps } from './kit';

// ───────────────────────── Generic formula card ─────────────────────────
export function Formula({ t, p, c }: WidgetProps) {
  const expr = str(p.expr, 'a = b');
  const vars = str(p.vars).split(';').filter(Boolean);
  const a = appear(t, 0.1, 0.9);
  return (
    <G>
      <Rect x={20} y={28} width={W - 40} height={70} rx={14} fill={c.paper} stroke={c.accent} strokeWidth={2} opacity={a} />
      <Label x={W / 2} y={71} c={c} size={Math.min(24, 400 / Math.max(1, expr.length))} weight="700" color={c.accent} opacity={a}>
        {expr}
      </Label>
      {vars.map((v, i) => {
        const cut = v.indexOf('=');
        const sym = cut >= 0 ? v.slice(0, cut) : v;
        const meaning = cut >= 0 ? v.slice(cut + 1) : '';
        const k = appear(t, 0.9 + i * 0.45, 0.5);
        const y = 122 + i * 34;
        return (
          <G key={v} opacity={k}>
            <Rect x={24} y={y - 11} width={4} height={30} rx={2} fill={c.amber} />
            <Label x={36 + (1 - k) * 12} y={y} c={c} size={12} weight="700" color={c.amber} anchor="start">
              {sym}
            </Label>
            <Label x={36 + (1 - k) * 12} y={y + 15} c={c} size={12} anchor="start" weight="400">
              {meaning}
            </Label>
          </G>
        );
      })}
    </G>
  );
}

// ───────────────────────── Percentages ─────────────────────────
export function PercentGrid({ t, p, c }: WidgetProps) {
  const value = num(p.value, 25);
  const shown = value * ease(t / 2);
  const size = 15;
  const ox = 30, oy = 30;
  const cells = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10), col = i % 10;
    const fill = clamp01(shown - i);
    cells.push(
      <G key={i}>
        <Rect x={ox + col * size} y={oy + r * size} width={size - 2} height={size - 2} rx={2} fill={c.faint} />
        {fill > 0 ? <Rect x={ox + col * size} y={oy + r * size} width={(size - 2) * fill} height={size - 2} rx={2} fill={c.accent} /> : null}
      </G>,
    );
  }
  return (
    <G>
      {cells}
      <Label x={250} y={100} c={c} size={30} weight="700" color={c.accent}>
        {`${Math.round(shown * 10) / 10}%`}
      </Label>
      <Label x={250} y={128} c={c} size={14} opacity={appear(t, 2)}>
        {str(p.label, `${value} out of 100`)}
      </Label>
    </G>
  );
}

export function PercentBars({ t, p, c }: WidgetProps) {
  const a = num(p.a, 20), b = num(p.b, -20);
  const v1 = 100 * (1 + a / 100);
  const v2 = v1 * (1 + b / 100);
  const k1 = appear(t, 0.4, 0.8), k2 = appear(t, 1.6, 0.8);
  const scale = 1.2;
  const bar = (x: number, v: number, label: string, color: string, op: number) => (
    <G opacity={op}>
      <Rect x={x} y={190 - v * scale} width={56} height={v * scale} rx={6} fill={color} />
      <Label x={x + 28} y={182 - v * scale} c={c} size={14} weight="700">
        {`₹${Math.round(v * 10) / 10}`}
      </Label>
      <Label x={x + 28} y={208} c={c} size={11} color={c.muted}>
        {label}
      </Label>
    </G>
  );
  return (
    <G>
      <Line x1={20} y1={190} x2={300} y2={190} stroke={c.muted} strokeWidth={1} />
      {bar(40, 100, 'start', c.metal, 1)}
      {bar(132, lerp(100, v1, k1), `${a > 0 ? '+' : ''}${a}%`, c.green, appear(t, 0.3, 0.4))}
      {bar(224, lerp(v1, v2, k2), `${b > 0 ? '+' : ''}${b}%`, c.red, appear(t, 1.3, 0.3))}
      <Label x={W / 2} y={22} c={c} size={12} opacity={appear(t, 2.6)} color={v2 < 100 ? c.red : c.green}>
        {`Net: ${Math.round((v2 - 100) * 10) / 10}% — the second change acts on a different base`}
      </Label>
    </G>
  );
}

// ───────────────────────── Fast squares ─────────────────────────
export function SquareSplit({ t, step, p, c }: WidgetProps) {
  const n = num(p.n, 3);
  const big = 10 * n, s = 120 / (big + 5); // px per unit
  const ox = 30, oy = 40;
  const N = big + 5;
  const k = step >= 1 ? appear(t, 0.5, 1.6) : 0;
  // strip C moves from the bottom to the right side
  const cx = lerp(ox, ox + N * s, k), cy = lerp(oy + big * s, oy, k);
  const cw = lerp(big * s, 5 * s, k), ch = lerp(5 * s, big * s, k);
  return (
    <G>
      <Rect x={ox} y={oy} width={big * s} height={big * s} fill={c.accent} opacity={0.85} />
      <Rect x={ox + big * s} y={oy} width={5 * s} height={big * s} fill={c.accent} opacity={0.65} />
      <Rect x={cx} y={cy} width={cw} height={ch} fill={c.amber} opacity={0.9} />
      <Rect x={ox + big * s} y={oy + big * s} width={5 * s} height={5 * s} fill={c.rose} opacity={0.95} />
      {step === 0 ? (
        <G>
          <Label x={ox + (N * s) / 2} y={oy - 10} c={c} size={13}>{`${N}`}</Label>
          <Label x={ox - 12} y={oy + (N * s) / 2} c={c} size={13}>{`${N}`}</Label>
          <Label x={240} y={100} c={c} size={20} weight="700">{`${N}² = ?`}</Label>
          <Label x={240} y={124} c={c} size={11} color={c.muted}>tap Next to cut it up</Label>
        </G>
      ) : (
        <G opacity={appear(t, 2.1)}>
          <Label x={ox + ((N + 5) * s) / 2} y={oy - 10} c={c} size={12}>{`${big + 10}`}</Label>
          <Label x={ox - 12} y={oy + (big * s) / 2} c={c} size={12}>{`${big}`}</Label>
          <Label x={250} y={80} c={c} size={14} weight="700" color={c.accent}>{`${n} × ${n + 1} = ${n * (n + 1)}`}</Label>
          <Label x={250} y={100} c={c} size={11} color={c.muted}>{`(${big} × ${big + 10} = ${big * (big + 10)})`}</Label>
          <Label x={250} y={130} c={c} size={14} weight="700" color={c.rose}>{`5 × 5 = 25`}</Label>
          <Label x={250} y={170} c={c} size={20} weight="700" opacity={step >= 2 ? 1 : appear(t, 3)}>{`${N}² = ${N * N}`}</Label>
        </G>
      )}
    </G>
  );
}

// ───────────────────────── Digit sum ─────────────────────────
export function DigitSum({ t, p, c }: WidgetProps) {
  const digits = str(p.num, '4572').split('').map(Number);
  const div = num(p.div, 9);
  const sum = digits.reduce((a, b) => a + b, 0);
  const startX = W / 2 - (digits.length - 1) * 22;
  let running = 0;
  const items = digits.map((d, i) => {
    const k = appear(t, 0.6 + i * 0.6, 0.6);
    if (k >= 1) running += d;
    const x = lerp(startX + i * 44, W / 2, k);
    const y = lerp(50, 150, k);
    return (
      <G key={i}>
        <Label x={startX + i * 44} y={50} c={c} size={26} weight="700">
          {String(d)}
        </Label>
        {k > 0 && k < 1 ? (
          <Label x={x} y={y} c={c} size={22} weight="700" color={c.accent}>
            {String(d)}
          </Label>
        ) : null}
      </G>
    );
  });
  const done = t > 0.6 + digits.length * 0.6 + 0.4;
  const ok = sum % div === 0;
  return (
    <G>
      <Label x={W / 2} y={24} c={c} size={12} color={c.muted}>{`Is ${digits.join('')} divisible by ${div}?`}</Label>
      {items}
      <Rect x={W / 2 - 50} y={125} width={100} height={42} rx={10} fill={c.paper} stroke={c.accent} strokeWidth={2} />
      <Label x={W / 2} y={154} c={c} size={20} weight="700">{`Σ = ${done ? sum : running}`}</Label>
      <G opacity={done ? appear(t, 0.6 + digits.length * 0.6 + 0.5) : 0}>
        <Label x={W / 2} y={198} c={c} size={15} weight="700" color={ok ? c.green : c.red}>
          {ok ? `${sum} ÷ ${div} works → yes ✓` : `${sum} is not a multiple of ${div} → no ✗`}
        </Label>
      </G>
    </G>
  );
}

// ───────────────────────── Trains ─────────────────────────
function Train({ x, y, w, color, c, flip = false }: { x: number; y: number; w: number; color: string; c: WidgetProps['c']; flip?: boolean }) {
  const wins = Math.max(1, Math.floor(w / 18));
  return (
    <G>
      <Rect x={x} y={y} width={w} height={18} rx={5} fill={color} />
      <Rect x={flip ? x : x + w - 10} y={y + 3} width={10} height={8} rx={2} fill={c.paper} opacity={0.9} />
      {Array.from({ length: wins - 1 }, (_, i) => (
        <Rect key={i} x={x + 6 + i * 18 + (flip ? 10 : 0)} y={y + 4} width={9} height={6} rx={1} fill={c.paper} opacity={0.6} />
      ))}
      <Circle cx={x + 8} cy={y + 20} r={3} fill={c.ink} />
      <Circle cx={x + w - 8} cy={y + 20} r={3} fill={c.ink} />
    </G>
  );
}

export function Trains({ t, p, c }: WidgetProps) {
  const mode = str(p.mode, 'opposite');
  const track = (y: number) => <Line x1={0} y1={y} x2={W} y2={y} stroke={c.muted} strokeWidth={2} />;
  if (mode === 'platform') {
    const k = loop(t, 5);
    const trainW = 70, platX = 140, platW = 100;
    const x = lerp(platX - trainW - 20, platX + platW + 20, k);
    const crossing = x + trainW > platX && x < platX + platW;
    return (
      <G>
        <Rect x={platX} y={128} width={platW} height={14} fill={c.metal} rx={2} />
        <Label x={platX + platW / 2} y={160} c={c} size={11} color={c.muted}>platform 300 m</Label>
        {track(142)}
        <Train x={x} y={118} w={trainW} color={crossing ? c.amber : c.accent} c={c} />
        <Label x={x + trainW / 2} y={110} c={c} size={11}>train 200 m</Label>
        <Arrow x1={platX - trainW} y1={70} x2={platX + platW} y2={70} color={c.rose} />
        <Label x={(platX - trainW + platX + platW) / 2} y={60} c={c} size={12} weight="700" color={c.rose}>distance = 200 + 300 = 500 m</Label>
        <Label x={W / 2} y={200} c={c} size={13} weight="700">time = 500 m ÷ 20 m/s = 25 s</Label>
      </G>
    );
  }
  const same = mode === 'same';
  const k = loop(t, 4);
  const aX = lerp(-60, 200, k);
  const bX = same ? lerp(40, 170, k) : lerp(W, 60, k);
  const gap = same ? bX - (aX + 60) : bX - (aX + 60);
  return (
    <G>
      {track(90)}
      {track(150)}
      <Train x={aX} y={70} w={60} color={c.accent} c={c} />
      <Label x={aX + 30} y={62} c={c} size={11}>50 km/h →</Label>
      <Train x={bX} y={130} w={60} color={c.blue} c={c} flip={!same} />
      <Label x={bX + 30} y={176} c={c} size={11}>{same ? '40 km/h →' : '← 40 km/h'}</Label>
      {gap > 4 ? <Arrow x1={aX + 62} y1={112} x2={same ? bX : bX} y2={112} color={c.rose} width={1.5} head={5} /> : null}
      <Label x={W / 2} y={30} c={c} size={14} weight="700" color={c.rose}>
        {same ? 'Gap closes at 50 − 40 = 10 km/h' : 'Gap closes at 50 + 40 = 90 km/h'}
      </Label>
    </G>
  );
}

// ───────────────────────── Compound growth ─────────────────────────
export function Growth({ t, step, p, c }: WidgetProps) {
  const r = num(p.rate, 10) / 100;
  const years = num(p.years, 10);
  const maxV = Math.pow(1 + r, years);
  const sx = 250 / (years + 1), sy = 140 / maxV;
  const bars = [];
  for (let y = 0; y <= years; y++) {
    const k = appear(t, 0.2 + y * 0.2, 0.5);
    const simple = 1 + r * y, comp = Math.pow(1 + r, y);
    const x = 40 + y * sx;
    bars.push(
      <G key={y}>
        <Rect x={x} y={185 - comp * sy * k} width={sx * 0.42} height={comp * sy * k} fill={c.accent} rx={2} />
        <Rect x={x + sx * 0.44} y={185 - simple * sy * k} width={sx * 0.42} height={simple * sy * k} fill={c.metal} rx={2} />
        {y % 2 === 0 ? <Label x={x + sx * 0.43} y={200} c={c} size={9} color={c.muted}>{`${y}`}</Label> : null}
      </G>,
    );
  }
  const dbl = 72 / (r * 100);
  return (
    <G>
      <Line x1={36} y1={185} x2={300} y2={185} stroke={c.muted} />
      {bars}
      <Rect x={40} y={16} width={10} height={10} fill={c.accent} />
      <Label x={56} y={25} c={c} size={11} anchor="start">compound</Label>
      <Rect x={130} y={16} width={10} height={10} fill={c.metal} />
      <Label x={146} y={25} c={c} size={11} anchor="start">simple</Label>
      <Label x={300} y={212} c={c} size={9} color={c.muted} anchor="end">years</Label>
      {step >= 1 ? (
        <G opacity={appear(t, 2.6)}>
          <Line x1={36} y1={185 - 2 * sy} x2={300} y2={185 - 2 * sy} stroke={c.rose} strokeDasharray="4 4" />
          <Label x={40} y={46} c={c} size={11} anchor="start" color={c.rose} weight="700">{`- - doubled: after ≈ 72 ÷ ${r * 100} = ${Math.round(dbl * 10) / 10} years`}</Label>
        </G>
      ) : null}
    </G>
  );
}

// ───────────────────────── Pythagoras ─────────────────────────
function gridSquare(p0: [number, number], p1: [number, number], n: number, k: number, color: string, c: WidgetProps['c']) {
  // Square built outward on segment p0→p1 (to the right of travel direction), scaled by k.
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  const nx = dy * k, ny = -dx * k;
  const p2: [number, number] = [p1[0] + nx, p1[1] + ny];
  const p3: [number, number] = [p0[0] + nx, p0[1] + ny];
  const lines = [];
  for (let i = 1; i < n; i++) {
    const f = i / n;
    lines.push(<Line key={`a${i}`} x1={p0[0] + dx * f} y1={p0[1] + dy * f} x2={p3[0] + dx * f} y2={p3[1] + dy * f} stroke={c.paper} strokeWidth={1} opacity={0.6} />);
    lines.push(<Line key={`b${i}`} x1={p0[0] + nx * f} y1={p0[1] + ny * f} x2={p1[0] + nx * f} y2={p1[1] + ny * f} stroke={c.paper} strokeWidth={1} opacity={0.6 * (k > 0.98 ? 1 : 0)} />);
  }
  return (
    <G>
      <Polygon points={`${p0.join(',')} ${p1.join(',')} ${p2.join(',')} ${p3.join(',')}`} fill={color} opacity={0.85} />
      {lines}
    </G>
  );
}

export function Pythagoras({ t, step, c }: WidgetProps) {
  const A: [number, number] = [110, 130], B: [number, number] = [170, 130], C: [number, number] = [110, 85];
  if (step >= 3) {
    // Walk 3 east, 4 north vs straight line
    const k = loop(t, 5);
    const path: [number, number][] = [[60, 180], [150, 180], [150, 60]];
    const pos = along(path, Math.min(1, k * 1.25));
    const crow: [number, number] = [lerp(60, 150, clamp01(k * 1.25)), lerp(180, 60, clamp01(k * 1.25))];
    return (
      <G>
        {Array.from({ length: 7 }, (_, i) => <Line key={`v${i}`} x1={60 + i * 30} y1={30} x2={60 + i * 30} y2={190} stroke={c.faint} />)}
        {Array.from({ length: 6 }, (_, i) => <Line key={`h${i}`} x1={40} y1={60 + i * 30} x2={260} y2={60 + i * 30} stroke={c.faint} />)}
        <Path d={polyPath(path)} stroke={c.accent} strokeWidth={3} fill="none" strokeDasharray="6 4" />
        <Line x1={60} y1={180} x2={150} y2={60} stroke={c.rose} strokeWidth={3} />
        <Dot x={pos[0]} y={pos[1]} r={6} color={c.accent} />
        <Dot x={crow[0]} y={crow[1]} r={6} color={c.rose} />
        <Label x={105} y={200} c={c} size={12}>3 blocks</Label>
        <Label x={178} y={124} c={c} size={12} anchor="start">4 blocks</Label>
        <Label x={86} y={110} c={c} size={13} weight="700" color={c.rose} anchor="end">5</Label>
        <Label x={250} y={40} c={c} size={12} weight="700" color={c.rose}>√(9 + 16) = 5</Label>
      </G>
    );
  }
  const k1 = step >= 1 ? appear(t, 0.3, 1) : 0;
  const k2 = step >= 1 ? appear(t, 1.1, 1) : 0;
  const k3 = step >= 1 ? appear(t, 1.9, 1.2) : 0;
  return (
    <G>
      {step >= 1 ? (
        <G>
          {gridSquare(A, C, 3, k1, c.blue, c)}
          {gridSquare(B, A, 4, k2, c.amber, c)}
          {gridSquare(C, B, 5, k3, c.accent, c)}
        </G>
      ) : null}
      <Polygon points={`${A.join(',')} ${B.join(',')} ${C.join(',')}`} fill={c.paper} stroke={c.ink} strokeWidth={2} />
      <Rect x={A[0]} y={A[1] - 8} width={8} height={8} fill="none" stroke={c.ink} />
      <Label x={118} y={114} c={c} size={13} weight="700" anchor="start">a</Label>
      <Label x={140} y={146} c={c} size={13} weight="700">b</Label>
      <Label x={146} y={102} c={c} size={13} weight="700">c</Label>
      {step >= 1 ? (
        <G>
          <Label x={87} y={112} c={c} size={14} weight="700" color={c.paper} opacity={k1}>9</Label>
          <Label x={140} y={166} c={c} size={14} weight="700" color={c.paper} opacity={k2}>16</Label>
          <Label x={162} y={82} c={c} size={14} weight="700" color={c.paper} opacity={k3}>25</Label>
        </G>
      ) : null}
      {step >= 2 ? (
        <G opacity={appear(t, 0.4)}>
          <Rect x={196} y={150} width={116} height={40} rx={10} fill={c.paper} stroke={c.accent} />
          <Label x={254} y={176} c={c} size={16} weight="700">
            9 + 16 = 25
          </Label>
          <Label x={254} y={206} c={c} size={12} weight="700" color={c.accent} opacity={osc(t, 1.6) * 0.6 + 0.4}>
            a² + b² = c²
          </Label>
        </G>
      ) : step === 0 ? (
        <Label x={250} y={110} c={c} size={12} color={c.muted}>a right triangle</Label>
      ) : null}
    </G>
  );
}

// ───────────────────────── Angle sum ─────────────────────────
type Pt = [number, number];
function wedge(v: Pt, start: number, sweep: number, r: number) {
  const x1 = v[0] + Math.cos(start) * r, y1 = v[1] + Math.sin(start) * r;
  const x2 = v[0] + Math.cos(start + sweep) * r, y2 = v[1] + Math.sin(start + sweep) * r;
  return `M${v[0]},${v[1]} L${x1},${y1} A${r},${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${x2},${y2} Z`;
}
function cornerAngle(v: Pt, a: Pt, b: Pt) {
  const a1 = Math.atan2(a[1] - v[1], a[0] - v[0]);
  const a2 = Math.atan2(b[1] - v[1], b[0] - v[0]);
  let sweep = (((a2 - a1) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let start = a1;
  if (sweep > Math.PI) {
    start = a2;
    sweep = 2 * Math.PI - sweep;
  }
  return { start, sweep };
}

export function AngleSum({ t, step, c }: WidgetProps) {
  if (step >= 2) {
    // pentagon → triangles
    const cx = 120, cy = 115, R = 70;
    const pts: Pt[] = Array.from({ length: 5 }, (_, i) => [cx + R * Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5), cy + R * Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5)]);
    const cols = [c.blue, c.amber, c.rose];
    return (
      <G>
        {[1, 2, 3].map((i, j) => (
          <Polygon key={i} points={`${pts[0].join(',')} ${pts[i].join(',')} ${pts[i + 1].join(',')}`} fill={cols[j]} opacity={0.75 * appear(t, 0.4 + j * 0.6)} stroke={c.paper} strokeWidth={2} />
        ))}
        <Polygon points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={c.ink} strokeWidth={2} />
        <Label x={250} y={90} c={c} size={14} weight="700" opacity={appear(t, 2.2)}>5 sides →</Label>
        <Label x={250} y={110} c={c} size={14} weight="700" opacity={appear(t, 2.2)}>3 triangles</Label>
        <Label x={250} y={145} c={c} size={16} weight="700" color={c.accent} opacity={appear(t, 2.8)}>3 × 180° = 540°</Label>
        <Label x={250} y={170} c={c} size={11} color={c.muted} opacity={appear(t, 3.3)}>(n − 2) × 180°</Label>
      </G>
    );
  }
  const A: Pt = [70, 150], B: Pt = [250, 150], C: Pt = [140, 40];
  const corners = [cornerAngle(A, B, C), cornerAngle(B, C, A), cornerAngle(C, A, B)];
  const verts = [A, B, C];
  const cols = [c.blue, c.amber, c.rose];
  const k = step >= 1 ? appear(t, 0.4, 1.8) : 0;
  const base: Pt = [160, 200];
  let acc = Math.PI;
  const deg = corners.map((q) => Math.round((q.sweep * 180) / Math.PI));
  return (
    <G>
      <Polygon points={`${A.join(',')} ${B.join(',')} ${C.join(',')}`} fill={c.paper} stroke={c.ink} strokeWidth={2} />
      {step >= 1 ? <Line x1={80} y1={200} x2={240} y2={200} stroke={c.ink} strokeWidth={2} opacity={k} /> : null}
      {corners.map((q, i) => {
        const targetStart = acc;
        acc += q.sweep;
        let s0 = q.start;
        while (targetStart - s0 > Math.PI) s0 += 2 * Math.PI;
        while (s0 - targetStart > Math.PI) s0 -= 2 * Math.PI;
        const v: Pt = [lerp(verts[i][0], base[0], k), lerp(verts[i][1], base[1], k)];
        return <Path key={i} d={wedge(v, lerp(s0, targetStart, k), q.sweep, 26)} fill={cols[i]} opacity={0.9} />;
      })}
      <Label x={W / 2} y={22} c={c} size={13} weight="700" opacity={step >= 1 ? appear(t, 2.4) : 1} color={step >= 1 ? c.accent : c.ink}>
        {step >= 1 ? `${deg[0]}° + ${deg[1]}° + ${deg[2]}° = 180°: a straight line` : 'Three corners, three angles'}
      </Label>
    </G>
  );
}

// ───────────────────────── Unit circle ─────────────────────────
const SURD: Record<number, [string, string]> = {
  0: ['0', '1'], 30: ['½', '√3/2'], 45: ['√2/2', '√2/2'], 60: ['√3/2', '½'], 90: ['1', '0'],
};
export function UnitCircle({ t, step, p, c }: WidgetProps) {
  const cx = 95, cy = 115, R = 70;
  const target = num(p.deg, 30);
  const deg = step === 0 ? (t * 40) % 360 : lerp(0, target, appear(t, 0.2, 1.4));
  const th = (deg * Math.PI) / 180;
  const x = cx + R * Math.cos(th), y = cy - R * Math.sin(th);
  const s = Math.sin(th), co = Math.cos(th);
  const exact = step >= 1 && Math.abs(deg - target) < 0.5 ? SURD[target] : undefined;
  const wave: [number, number][] = [];
  if (step >= 2) for (let d = 0; d <= Math.min(360, t * 90); d += 6) wave.push([180 + d / 3, cy - Math.sin((d * Math.PI) / 180) * 45]);
  return (
    <G>
      <Circle cx={cx} cy={cy} r={R} stroke={c.muted} strokeWidth={1.5} fill="none" />
      <Line x1={cx - R - 10} y1={cy} x2={cx + R + 10} y2={cy} stroke={c.faint} />
      <Line x1={cx} y1={cy - R - 10} x2={cx} y2={cy + R + 10} stroke={c.faint} />
      <Line x1={cx} y1={cy} x2={x} y2={y} stroke={c.ink} strokeWidth={2.5} />
      <Line x1={x} y1={y} x2={x} y2={cy} stroke={c.red} strokeWidth={3} />
      <Line x1={cx} y1={cy} x2={x} y2={cy} stroke={c.blue} strokeWidth={3} />
      <Dot x={x} y={y} r={5} color={c.ink} />
      <Label x={cx} y={cy + R + 26} c={c} size={11} color={c.muted}>radius = 1 (hypotenuse)</Label>
      {step < 2 ? (
        <G>
          <Label x={235} y={60} c={c} size={16} weight="700">{`θ = ${Math.round(deg)}°`}</Label>
          <Label x={235} y={95} c={c} size={14} weight="700" color={c.red}>{`sin = ${exact ? exact[0] : s.toFixed(3)}`}</Label>
          <Label x={235} y={120} c={c} size={11} color={c.red}>height</Label>
          <Label x={235} y={150} c={c} size={14} weight="700" color={c.blue}>{`cos = ${exact ? exact[1] : co.toFixed(3)}`}</Label>
          <Label x={235} y={175} c={c} size={11} color={c.blue}>width</Label>
        </G>
      ) : (
        <G>
          <Line x1={180} y1={cy} x2={305} y2={cy} stroke={c.faint} />
          <Path d={polyPath(wave)} stroke={c.red} strokeWidth={2.5} fill="none" />
          <Label x={242} y={30} c={c} size={12} weight="700" color={c.red}>height traced over time = sine wave</Label>
        </G>
      )}
    </G>
  );
}

// ───────────────────────── Heights & distances ─────────────────────────
export function Elevation({ t, step, p, c }: WidgetProps) {
  const deg = num(p.deg, 45);
  const d = num(p.d, 20);
  const eye: Pt = [52, 168];
  const baseX = 250, ground = 190;
  const span = baseX - eye[0];
  const k = appear(t, 0.3, 1.5);
  const cur = deg * k;
  const h = Math.tan((cur * Math.PI) / 180) * span;
  const topY = eye[1] - h;
  const realH = Math.round(d * Math.tan((deg * Math.PI) / 180) * 100) / 100;
  return (
    <G>
      <Line x1={0} y1={ground} x2={W} y2={ground} stroke={c.green} strokeWidth={3} />
      <Circle cx={52} cy={152} r={7} fill={c.ink} />
      <Line x1={52} y1={159} x2={52} y2={178} stroke={c.ink} strokeWidth={3} />
      <Line x1={52} y1={178} x2={44} y2={ground} stroke={c.ink} strokeWidth={3} />
      <Line x1={52} y1={178} x2={60} y2={ground} stroke={c.ink} strokeWidth={3} />
      <Rect x={baseX - 6} y={Math.max(20, topY)} width={12} height={ground - Math.max(20, topY)} fill={c.metal} />
      <Line x1={eye[0]} y1={eye[1]} x2={baseX} y2={eye[1]} stroke={c.muted} strokeDasharray="4 4" />
      <Line x1={eye[0]} y1={eye[1]} x2={baseX} y2={Math.max(20, topY)} stroke={c.amber} strokeWidth={2.5} />
      <Path d={wedge(eye, -(cur * Math.PI) / 180, (cur * Math.PI) / 180, 34)} fill={c.amber} opacity={0.35} />
      <Label x={96} y={eye[1] - 6} c={c} size={13} weight="700" color={c.amber}>{`${Math.round(cur)}°`}</Label>
      <Arrow x1={eye[0] + 4} y1={205} x2={baseX - 4} y2={205} color={c.blue} width={1.5} head={5} />
      <Label x={(eye[0] + baseX) / 2} y={217} c={c} size={11} color={c.blue}>{`d = ${d} m`}</Label>
      <Label x={baseX + 14} y={(eye[1] + Math.max(20, topY)) / 2} c={c} size={13} weight="700" anchor="start" color={c.red}>h</Label>
      {step >= 1 ? (
        <G opacity={appear(t, 2)}>
          <Rect x={70} y={20} width={150} height={44} rx={10} fill={c.paper} stroke={c.accent} />
          <Label x={145} y={38} c={c} size={12} weight="700">{'h = d × tan θ'}</Label>
          <Label x={145} y={56} c={c} size={12} color={c.accent} weight="700">{`= ${d} × tan ${deg}° ≈ ${realH} m`}</Label>
        </G>
      ) : null}
    </G>
  );
}

// ───────────────────────── Venn diagrams ─────────────────────────
export function Venn({ t, p, c }: WidgetProps) {
  const mode = str(p.mode, 'allIn');
  const A = str(p.a, 'A'), B = str(p.b, 'B'), C = str(p.c, 'C');
  const k = appear(t, 0.2, 1.2);
  if (mode === 'counter') {
    // A inside B; C overlaps B but may avoid A
    const cxC = lerp(150, 225, osc(t, 4));
    const touchesA = Math.hypot(cxC - 110, 0) < 40 + 38;
    return (
      <G>
        <Circle cx={150} cy={115} r={92} fill={c.blue} opacity={0.18} stroke={c.blue} strokeWidth={2} />
        <Label x={150} y={36} c={c} size={12} weight="700" color={c.blue}>{B}</Label>
        <Circle cx={110} cy={115} r={40} fill={c.accent} opacity={0.35} stroke={c.accent} strokeWidth={2} />
        <Label x={110} y={119} c={c} size={12} weight="700" color={c.accent}>{A}</Label>
        <Circle cx={cxC} cy={130} r={38} fill={c.rose} opacity={0.3} stroke={c.rose} strokeWidth={2} />
        <Label x={cxC + 10} y={175} c={c} size={11} weight="700" color={c.rose}>{C}</Label>
        <Label x={W / 2} y={212} c={c} size={12} weight="700" color={touchesA ? c.muted : c.red}>
          {touchesA ? 'one possible picture…' : `…and one where no ${A} is ${C}: so it does NOT follow`}
        </Label>
      </G>
    );
  }
  const pos = mode === 'allIn' ? { a: [120, 115, 40], b: [150, 115, 85] } : mode === 'overlap' ? { a: [120, 115, 60], b: [200, 115, 60] } : { a: [90, 115, 55], b: [230, 115, 55] };
  const sentence = mode === 'allIn' ? `All ${A} are ${B}` : mode === 'overlap' ? `Some ${A} are ${B}` : `No ${A} are ${B}`;
  return (
    <G>
      <Circle cx={pos.b[0]} cy={pos.b[1]} r={pos.b[2] * k} fill={c.blue} opacity={0.2} stroke={c.blue} strokeWidth={2} />
      <Circle cx={pos.a[0]} cy={pos.a[1]} r={pos.a[2] * k} fill={c.accent} opacity={0.35} stroke={c.accent} strokeWidth={2} />
      <Label x={pos.a[0] - (mode === 'overlap' ? 15 : 0)} y={pos.a[1] + 4} c={c} size={13} weight="700" color={c.accent} opacity={k}>{A}</Label>
      <Label x={pos.b[0] + (mode === 'allIn' ? 50 : mode === 'overlap' ? 15 : 0)} y={pos.b[1] + 4} c={c} size={13} weight="700" color={c.blue} opacity={k}>{B}</Label>
      <Label x={W / 2} y={212} c={c} size={14} weight="700" opacity={appear(t, 1.2)}>{sentence}</Label>
    </G>
  );
}

// ───────────────────────── Number series ─────────────────────────
export function Series({ t, step, p, c }: WidgetProps) {
  const nums = str(p.nums, '2,6,12,20,30').split(',').map(Number);
  const answer = num(p.answer, 42);
  const all = [...nums, answer];
  const gap = 260 / all.length;
  const x0 = 30 + gap / 2;
  const diffs = all.slice(1).map((v, i) => v - all[i]);
  const reveal = step >= 2 ? appear(t, 0.8) : 0;
  return (
    <G>
      {all.map((v, i) => {
        const last = i === all.length - 1;
        const k = appear(t, i * 0.35, 0.4);
        return (
          <G key={i} opacity={k}>
            <Rect x={x0 + i * gap - 20} y={50} width={40} height={36} rx={8} fill={last ? c.amber : c.paper} stroke={c.accent} strokeWidth={1.5} />
            <Label x={x0 + i * gap} y={74} c={c} size={15} weight="700" color={last ? c.paper : c.ink}>
              {last ? (reveal > 0.5 ? String(v) : '?') : String(v)}
            </Label>
          </G>
        );
      })}
      {step >= 1 &&
        diffs.map((d, i) => {
          const last = i === diffs.length - 1;
          const k = appear(t, (step === 1 ? 0.3 : 0) + i * 0.3, 0.4);
          const show = !last || step >= 2;
          return (
            <G key={i} opacity={k}>
              <Path d={`M${x0 + i * gap + 6},92 Q${x0 + (i + 0.5) * gap},122 ${x0 + (i + 1) * gap - 6},92`} stroke={c.rose} fill="none" strokeWidth={1.5} />
              <Label x={x0 + (i + 0.5) * gap} y={138} c={c} size={13} weight="700" color={c.rose}>
                {show ? `+${d}` : '?'}
              </Label>
            </G>
          );
        })}
      <Label x={W / 2} y={190} c={c} size={12} color={c.muted} opacity={step >= 1 ? appear(t, 1.8) : 0}>
        {str(p.note, 'The differences have their own pattern')}
      </Label>
    </G>
  );
}

// ───────────────────────── Direction walk ─────────────────────────
export function Walk({ t, p, c }: WidgetProps) {
  const segs = str(p.path, 'N3,E4').split(',');
  const u = num(p.unit, 18);
  const pts: Pt[] = [[num(p.x0, 110), num(p.y0, 170)]];
  for (const s of segs) {
    const dir = s[0], n = Number(s.slice(1));
    const [x, y] = pts[pts.length - 1];
    pts.push(dir === 'N' ? [x, y - n * u] : dir === 'S' ? [x, y + n * u] : dir === 'E' ? [x + n * u, y] : [x - n * u, y]);
  }
  const total = 2.4;
  const k = clamp01(t / total);
  const pos = along(pts, Math.min(0.9999, k));
  const end = pts[pts.length - 1];
  const dist = Math.hypot(end[0] - pts[0][0], end[1] - pts[0][1]) / u;
  return (
    <G>
      <G>
        <Circle cx={272} cy={48} r={26} fill={c.paper} stroke={c.muted} />
        <Label x={272} y={30} c={c} size={11} weight="700" color={c.red}>N</Label>
        <Label x={272} y={73} c={c} size={10} color={c.muted}>S</Label>
        <Label x={292} y={52} c={c} size={10} color={c.muted}>E</Label>
        <Label x={252} y={52} c={c} size={10} color={c.muted}>W</Label>
        <Polygon points="272,30 267,48 277,48" fill={c.red} />
      </G>
      <Path d={polyPath(pts)} stroke={c.accent} strokeWidth={3} fill="none" opacity={0.35} />
      <Dot x={pts[0][0]} y={pts[0][1]} r={5} color={c.muted} />
      <Label x={pts[0][0]} y={pts[0][1] + 18} c={c} size={10} color={c.muted}>start</Label>
      <Dot x={pos[0]} y={pos[1]} r={7} color={c.accent} />
      {k >= 1 ? (
        <G opacity={appear(t, total, 0.6)}>
          <Line x1={pts[0][0]} y1={pts[0][1]} x2={end[0]} y2={end[1]} stroke={c.rose} strokeWidth={2.5} strokeDasharray="6 4" />
          <Label x={(pts[0][0] + end[0]) / 2 - 10} y={(pts[0][1] + end[1]) / 2 - 8} c={c} size={14} weight="700" color={c.rose}>
            {`${Math.round(dist * 100) / 100} km`}
          </Label>
        </G>
      ) : null}
    </G>
  );
}
