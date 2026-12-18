import React, { useMemo } from 'react';
import { G, Rect, Circle, Line, Path, Ellipse, Polygon } from 'react-native-svg';
import { Arrow, Dot, Label, Wave, W, H, appear, clamp01, lerp, loop, num, osc, str, polyPath, type WidgetProps, type SceneColors } from './kit';

type Pt = [number, number];

// ───────────────────────── Orbits (Newton's cannon) ─────────────────────────
const EC: Pt = [160, 125];
const ER = 45;
const R0 = 62; // launch radius (mountain top)
function simulate(f: number): Pt[] {
  // Real inverse-square gravity, integrated numerically.
  const GM = 1;
  const vc = Math.sqrt(GM / R0);
  let x = 0, y = -R0, vx = vc * f, vy = 0;
  const pts: Pt[] = [];
  const dt = 2;
  for (let i = 0; i < 4000; i++) {
    const r = Math.hypot(x, y);
    if (r < ER) break;
    pts.push([EC[0] + x, EC[1] + y]);
    const a = -GM / (r * r * r);
    vx += a * x * dt;
    vy += a * y * dt;
    x += vx * dt;
    y += vy * dt;
    if (f >= 1 && i > 10 && Math.hypot(x, y + R0) < 1.5) break;
  }
  return pts;
}
export function Orbit({ t, step, c }: WidgetProps) {
  const paths = useMemo(() => [0.45, 0.65, 0.85, 1].map(simulate), []);
  const shots = step >= 1 ? [3] : [0, 1, 2, 3];
  return (
    <G>
      <Circle cx={EC[0]} cy={EC[1]} r={ER} fill={c.blue} />
      <Path d={`M${EC[0] - 18},${EC[1] - 30} Q${EC[0]},${EC[1] - 50} ${EC[0] + 18},${EC[1] - 30}`} fill={c.green} />
      <Polygon points={`${EC[0] - 8},${EC[1] - ER + 2} ${EC[0]},${EC[1] - R0} ${EC[0] + 8},${EC[1] - ER + 2}`} fill={c.metal} />
      {shots.map((si, j) => {
        const pts = paths[si];
        const start = step >= 1 ? 0 : j * 1.6;
        const k = clamp01((t - start) / (si === 3 ? 3.5 : 1.4));
        const n = Math.max(2, Math.floor(pts.length * k));
        const shown = si === 3 && k >= 1 ? pts : pts.slice(0, n);
        const head = si === 3 && k >= 1 ? pts[Math.floor(((t - start) * 40) % pts.length)] : shown[shown.length - 1];
        return (
          <G key={si}>
            <Path d={polyPath(shown)} stroke={si === 3 ? c.accent : c.amber} strokeWidth={2} fill="none" strokeDasharray={si === 3 ? undefined : '4 3'} />
            {t > start ? <Dot x={head[0]} y={head[1]} r={4} color={si === 3 ? c.accent : c.red} /> : null}
          </G>
        );
      })}
      <Label x={W / 2} y={18} c={c} size={12} weight="700">{step >= 1 ? 'Always falling, always missing: an orbit' : 'Faster throws land farther away…'}</Label>
      <Label x={W / 2} y={214} c={c} size={10} color={c.muted}>simulated with real inverse-square gravity</Label>
    </G>
  );
}

// ───────────────────────── Fusion ─────────────────────────
export function Fusion({ t, step, c }: WidgetProps) {
  if (step === 0) {
    const pulse = osc(t, 2);
    return (
      <G>
        <Circle cx={160} cy={115} r={70 + pulse * 3} fill={c.amber} opacity={0.9} />
        <Circle cx={160} cy={115} r={28} fill={c.fire} />
        <Label x={160} y={119} c={c} size={10} weight="700" color="#fff">core 15 M°C</Label>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return (
            <G key={i}>
              <Arrow x1={160 + Math.cos(a) * 104} y1={115 + Math.sin(a) * 104} x2={160 + Math.cos(a) * 80} y2={115 + Math.sin(a) * 80} color={c.blue} width={2.5} opacity={a % (Math.PI / 2) === 0 ? 1 : 0} />
              <Arrow x1={160 + Math.cos(a + 0.39) * 40} y1={115 + Math.sin(a + 0.39) * 40} x2={160 + Math.cos(a + 0.39) * (60 + pulse * 6)} y2={115 + Math.sin(a + 0.39) * (60 + pulse * 6)} color={c.red} width={2.5} />
            </G>
          );
        })}
        <Label x={40} y={30} c={c} size={11} weight="700" color={c.blue}>gravity in</Label>
        <Label x={280} y={30} c={c} size={11} weight="700" color={c.red}>pressure out</Label>
        <Label x={W / 2} y={212} c={c} size={11} weight="700">balanced for billions of years</Label>
      </G>
    );
  }
  const k = appear(t, 0.5, 1.6);
  const flash = t > 2.1 && t < 3 ? 1 - (t - 2.1) / 0.9 : 0;
  const starts: Pt[] = [[40, 50], [280, 50], [40, 180], [280, 180]];
  const ends: Pt[] = [[152, 108], [168, 108], [152, 124], [168, 124]];
  return (
    <G>
      <Circle cx={160} cy={116} r={60 * flash} fill={c.amber} opacity={flash} />
      {starts.map((s, i) => {
        const x = lerp(s[0], ends[i][0], k), y = lerp(s[1], ends[i][1], k);
        const isN = k >= 1 && i >= 2;
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={9} fill={isN ? c.metal : c.red} />
            <Label x={x} y={y + 3.5} c={c} size={9} color="#fff">{isN ? 'n' : 'p'}</Label>
          </G>
        );
      })}
      {t > 2.2 ? (
        <Path d={`M175,116 ${Array.from({ length: 14 }, (_, i) => `L${180 + i * 9},${116 + (i % 2 ? -8 : 8)}`).join(' ')}`} stroke={c.amber} strokeWidth={2} fill="none" opacity={1 - loop(t, 1)} />
      ) : null}
      <Label x={W / 2} y={22} c={c} size={12} weight="700">4 hydrogen nuclei → 1 helium nucleus</Label>
      <G opacity={appear(t, 2.6)}>
        <Label x={W / 2} y={196} c={c} size={11}>4 × 1.0078 u = 4.0313 u   →   4.0026 u</Label>
        <Label x={W / 2} y={214} c={c} size={12} weight="700" color={c.fire}>0.7% of the mass becomes energy: E = mc²</Label>
      </G>
    </G>
  );
}

// ───────────────────────── Motor ─────────────────────────
export function Motor({ t, c }: WidgetProps) {
  const a = t * 2.2;
  const half = 60 * Math.cos(a);
  const left = 160 - half, right = 160 + half;
  const up = Math.cos(a) > 0;
  return (
    <G>
      <Rect x={10} y={60} width={50} height={100} rx={6} fill={c.red} />
      <Label x={35} y={116} c={c} size={20} weight="700" color="#fff">N</Label>
      <Rect x={260} y={60} width={50} height={100} rx={6} fill={c.blue} />
      <Label x={285} y={116} c={c} size={20} weight="700" color="#fff">S</Label>
      {[80, 110, 140].map((y) => <Arrow key={y} x1={66} y1={y} x2={254} y2={y} color={c.faint} width={1} head={5} />)}
      <Path d={`M${left},70 L${right},70 L${right},150 L${left},150 Z`} stroke={c.amber} strokeWidth={4} fill="none" />
      <Arrow x1={left} y1={110} x2={left} y2={up ? 70 : 150} color={c.accent} width={3} />
      <Arrow x1={right} y1={110} x2={right} y2={up ? 150 : 70} color={c.accent} width={3} />
      <Rect x={150} y={168} width={20} height={14} rx={3} fill={c.metal} />
      <Label x={160} y={200} c={c} size={10} color={c.muted}>commutator flips the current every half-turn</Label>
      <Label x={W / 2} y={30} c={c} size={12} weight="700">Current + magnetic field → force → rotation</Label>
    </G>
  );
}

// ───────────────────────── Transistor ─────────────────────────
export function Transistor({ t, step, c }: WidgetProps) {
  const on = step === 0 ? false : step === 1 ? true : loop(t, 3) > 0.5;
  const electrons = on
    ? Array.from({ length: 8 }, (_, i) => <Dot key={i} x={lerp(70, 250, loop(t, 1.5, i * 0.19))} y={136} r={3.5} color={c.blue} />)
    : Array.from({ length: 6 }, (_, i) => <Dot key={i} x={(i < 3 ? 60 : 220) + (i % 3) * 16 + osc(t, 1, i) * 3} y={150 + osc(t, 1.3, i) * 6} r={3.5} color={c.blue} />);
  return (
    <G>
      <Rect x={20} y={125} width={280} height={80} fill={c.amber} opacity={0.25} />
      <Label x={160} y={196} c={c} size={10} color={c.muted}>p-type silicon</Label>
      <Rect x={40} y={125} width={70} height={40} fill={c.blue} opacity={0.3} />
      <Rect x={210} y={125} width={70} height={40} fill={c.blue} opacity={0.3} />
      <Label x={75} y={182} c={c} size={10} weight="700">source (n)</Label>
      <Label x={245} y={182} c={c} size={10} weight="700">drain (n)</Label>
      <Rect x={110} y={116} width={100} height={8} fill={c.faint} />
      <Rect x={110} y={96} width={100} height={20} fill={on ? c.accent : c.metal} />
      <Label x={160} y={110} c={c} size={10} weight="700" color="#fff">{on ? 'gate: ON (+V)' : 'gate: OFF'}</Label>
      {on ? <Rect x={110} y={128} width={100} height={14} fill={c.accent} opacity={0.4} /> : null}
      {electrons}
      <Rect x={230} y={30} width={70} height={46} rx={10} fill={on ? c.accent : c.paper} stroke={c.ink} />
      <Label x={265} y={62} c={c} size={24} weight="700" color={on ? '#fff' : c.ink}>{on ? '1' : '0'}</Label>
      <Label x={110} y={50} c={c} size={12} weight="700">{on ? 'Channel forms → current flows' : 'No channel → no current'}</Label>
    </G>
  );
}

// ───────────────────────── Binary ─────────────────────────
export function Binary({ t, p, c }: WidgetProps) {
  const n = Math.max(0, Math.min(255, num(p.num, 11)));
  const bits = Array.from({ length: 8 }, (_, i) => (n >> (7 - i)) & 1);
  let sum = 0;
  return (
    <G>
      {bits.map((b, i) => {
        const val = 1 << (7 - i);
        const k = appear(t, 0.3 + i * 0.3, 0.3);
        const lit = b === 1 && k > 0.5;
        if (lit) sum += val;
        const x = 30 + i * 37;
        return (
          <G key={i}>
            <Circle cx={x} cy={90} r={14 + (lit ? 4 : 0)} fill={c.amber} opacity={lit ? 0.3 : 0} />
            <Circle cx={x} cy={90} r={13} fill={lit ? c.amber : c.faint} stroke={c.ink} strokeWidth={1} />
            <Label x={x} y={128} c={c} size={11} color={c.muted}>{String(val)}</Label>
            <Label x={x} y={60} c={c} size={16} weight="700" opacity={k}>{String(b)}</Label>
          </G>
        );
      })}
      <Label x={W / 2} y={170} c={c} size={20} weight="700" color={c.accent}>{`= ${sum}`}</Label>
      <Label x={W / 2} y={200} c={c} size={11} color={c.muted}>add the place values that are switched on</Label>
    </G>
  );
}

// ───────────────────────── Sky colour ─────────────────────────
export function Sky({ t, step, c }: WidgetProps) {
  const sunset = step >= 1;
  const molecules = Array.from({ length: 14 }, (_, i) => [60 + ((i * 47) % 220), 50 + ((i * 29) % 90)] as Pt);
  const scattered = molecules.map((m, i) => {
    const k = loop(t, 1.4, i * 0.13);
    const a = i * 1.7;
    return <Line key={i} x1={m[0]} y1={m[1]} x2={m[0] + Math.cos(a) * 18 * k} y2={m[1] + Math.sin(a) * 18 * k} stroke={c.blue} strokeWidth={2} opacity={1 - k} />;
  });
  const sunPos: Pt = sunset ? [20, 165] : [30, 30];
  const red = loop(t, 1.6);
  return (
    <G>
      {sunset ? <Rect x={0} y={0} width={W} height={190} fill={c.fire} opacity={0.18} /> : <Rect x={0} y={0} width={W} height={190} fill={c.blue} opacity={0.1} />}
      <Circle cx={sunPos[0]} cy={sunPos[1]} r={16} fill={c.amber} />
      {molecules.map((m, i) => <Dot key={i} x={m[0]} y={m[1]} r={2.5} color={c.muted} />)}
      {scattered}
      <Line x1={sunPos[0]} y1={sunPos[1]} x2={lerp(sunPos[0], 250, red)} y2={lerp(sunPos[1], 175, red)} stroke={c.red} strokeWidth={3} opacity={0.8} />
      <Rect x={0} y={190} width={W} height={30} fill={c.green} opacity={0.5} />
      <Circle cx={255} cy={178} r={6} fill={c.ink} />
      <Line x1={255} y1={184} x2={255} y2={200} stroke={c.ink} strokeWidth={3} />
      <Label x={W / 2} y={214} c={c} size={11} weight="700">
        {sunset ? 'Long path at sunset: blue scattered away, red gets through' : 'Air scatters blue light all over the sky'}
      </Label>
    </G>
  );
}

// ───────────────────────── Ice ─────────────────────────
function WaterMol({ x, y, a, c }: { x: number; y: number; a: number; c: SceneColors }) {
  const h1: Pt = [x + Math.cos(a - 0.9) * 9, y + Math.sin(a - 0.9) * 9];
  const h2: Pt = [x + Math.cos(a + 0.9) * 9, y + Math.sin(a + 0.9) * 9];
  return (
    <G>
      <Circle cx={h1[0]} cy={h1[1]} r={3.5} fill={c.faint} stroke={c.muted} strokeWidth={0.5} />
      <Circle cx={h2[0]} cy={h2[1]} r={3.5} fill={c.faint} stroke={c.muted} strokeWidth={0.5} />
      <Circle cx={x} cy={y} r={6} fill={c.red} />
    </G>
  );
}
export function Ice({ t, step, c }: WidgetProps) {
  if (step >= 2) {
    const bob = osc(t, 3) * 2;
    return (
      <G>
        <Rect x={90} y={40} width={140} height={170} fill="none" stroke={c.muted} strokeWidth={2} />
        <Rect x={92} y={90} width={136} height={118} fill={c.water} opacity={0.7} />
        <Rect x={130} y={80 + bob} width={60} height={58} rx={6} fill={c.paper} opacity={0.85} stroke={c.waterDeep} />
        <Line x1={92} y1={90} x2={228} y2={90} stroke={c.waterDeep} strokeWidth={2} />
        <Label x={270} y={88} c={c} size={11} weight="700">~10% above</Label>
        <Label x={270} y={124} c={c} size={11} weight="700">~90% below</Label>
        <Label x={W / 2} y={28} c={c} size={12} weight="700">Ice: 0.917 g/cm³, water: 1.000 g/cm³</Label>
      </G>
    );
  }
  const lattice = step === 1;
  const mols = [];
  if (lattice) {
    for (let r = 0; r < 4; r++)
      for (let q = 0; q < 6; q++) {
        const x = 50 + q * 44 + (r % 2) * 22, y = 50 + r * 38;
        mols.push(<WaterMol key={`${r}${q}`} x={x + osc(t, 0.7, r + q) * 1.5} y={y} a={-Math.PI / 2 + (r % 2) * Math.PI} c={c} />);
        if (q < 5) mols.push(<Line key={`l${r}${q}`} x1={x + 8} y1={y} x2={x + 36} y2={y} stroke={c.accent} strokeDasharray="3 3" />);
      }
  } else {
    for (let i = 0; i < 34; i++) {
      const x = 40 + ((i * 53) % 240) + Math.sin(t * 2 + i) * 8;
      const y = 45 + ((i * 37) % 140) + Math.cos(t * 1.7 + i * 2) * 8;
      mols.push(<WaterMol key={i} x={x} y={y} a={t * 2 + i} c={c} />);
    }
  }
  return (
    <G>
      {mols}
      <Label x={W / 2} y={210} c={c} size={12} weight="700">
        {lattice ? 'Ice: hydrogen bonds lock an open hexagonal lattice' : 'Liquid water: molecules tumble, packed closely'}
      </Label>
    </G>
  );
}

// ───────────────────────── Soap ─────────────────────────
function SoapMol({ x, y, a, c }: { x: number; y: number; a: number; c: SceneColors }) {
  const pts: Pt[] = Array.from({ length: 6 }, (_, i) => [x + Math.cos(a) * (8 + i * 6) + Math.cos(a + Math.PI / 2) * (i % 2 ? 3 : -3), y + Math.sin(a) * (8 + i * 6) + Math.sin(a + Math.PI / 2) * (i % 2 ? 3 : -3)]);
  return (
    <G>
      <Path d={polyPath([[x, y], ...pts])} stroke={c.amber} strokeWidth={2} fill="none" />
      <Circle cx={x} cy={y} r={6} fill={c.blue} />
    </G>
  );
}
export function Soap({ t, step, c }: WidgetProps) {
  if (step === 0) {
    return (
      <G>
        <SoapMol x={70} y={110} a={0} c={c} />
        <Label x={70} y={90} c={c} size={11} weight="700" color={c.blue}>head loves water</Label>
        <Label x={150} y={140} c={c} size={11} weight="700" color={c.amber}>tail loves oil</Label>
        <Label x={W / 2} y={40} c={c} size={13} weight="700">A soap molecule has two faces</Label>
      </G>
    );
  }
  const k = appear(t, 0.4, 2);
  const drift = step >= 2 ? appear(t, 2.6, 2) * 90 : 0;
  const cx = 160 + drift, cy = 140 - drift * 0.6;
  const n = 14;
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill={c.water} opacity={0.25} />
      {step === 1 ? <Rect x={40} y={170} width={240} height={10} rx={4} fill={c.metal} /> : null}
      <Circle cx={cx} cy={cy} r={22} fill={c.amber} opacity={0.75} />
      <Label x={cx} y={cy + 4} c={c} size={10} weight="700">grease</Label>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const far: Pt = [160 + Math.cos(a) * 140, 110 + Math.sin(a) * 100];
        const near: Pt = [cx + Math.cos(a) * 58, cy + Math.sin(a) * 58];
        return <SoapMol key={i} x={lerp(far[0], near[0], k)} y={lerp(far[1], near[1], k)} a={a + Math.PI} c={c} />;
      })}
      <Label x={W / 2} y={24} c={c} size={12} weight="700">{step >= 2 ? 'A micelle: grease trapped inside, rinsed away' : 'Tails dig into the grease'}</Label>
    </G>
  );
}

// ───────────────────────── Cement journey ─────────────────────────
export function Cement({ t, step, c }: WidgetProps) {
  if (step === 0) {
    const rocks = Array.from({ length: 6 }, (_, i) => {
      const k = loop(t, 2.5, i * 0.4);
      return <Polygon key={i} points={`${lerp(30, 150, k)},${120 + (i % 3) * 8} ${lerp(30, 150, k) + 12},${114 + (i % 3) * 8} ${lerp(30, 150, k) + 16},${126 + (i % 3) * 8}`} fill={c.metal} />;
    });
    return (
      <G>
        <Rect x={20} y={140} width={140} height={6} fill={c.ink} />
        {rocks}
        <Rect x={160} y={90} width={60} height={70} rx={8} fill={c.amber} />
        <Label x={190} y={130} c={c} size={10} weight="700" color="#fff">crusher</Label>
        <Label x={70} y={100} c={c} size={11} weight="700">limestone + clay</Label>
        <Arrow x1={225} y1={125} x2={290} y2={125} color={c.ink} />
        <Label x={260} y={150} c={c} size={10}>fine powder</Label>
      </G>
    );
  }
  if (step === 1) {
    const stripes = Array.from({ length: 6 }, (_, i) => {
      const x = 40 + ((i * 40 + t * 30) % 240);
      return <Line key={i} x1={x} y1={110 - (x - 40) * 0.12} x2={x} y2={146 - (x - 40) * 0.12} stroke={c.paper} strokeWidth={3} opacity={0.4} />;
    });
    return (
      <G>
        <Polygon points="40,110 280,81 280,117 40,146" fill={c.metal} />
        {stripes}
        {Array.from({ length: 5 }, (_, i) => {
          const k = loop(t, 0.8, i * 0.15);
          return <Ellipse key={i} cx={280 - k * 40} cy={98} rx={14 * (1 - k) + 4} ry={6} fill={i % 2 ? c.fire : c.amber} opacity={1 - k} />;
        })}
        <Label x={255} y={70} c={c} size={11} weight="700" color={c.fire}>1450 °C</Label>
        <Arrow x1={60} y1={100} x2={60} y2={40} color={c.muted} opacity={osc(t, 1.5)} />
        <Label x={66} y={50} c={c} size={11} weight="700" anchor="start" color={c.muted}>CO₂ released</Label>
        <Label x={W / 2} y={190} c={c} size={12} weight="700">CaCO₃ → CaO + CO₂</Label>
        <Label x={W / 2} y={208} c={c} size={10} color={c.muted}>rotating kiln turns rock into clinker</Label>
      </G>
    );
  }
  if (step === 2) {
    const a = t * 2;
    return (
      <G>
        {['cement', 'water', 'sand', 'gravel'].map((s, i) => (
          <G key={s} opacity={appear(t, i * 0.4)}>
            <Rect x={10} y={40 + i * 40} width={70} height={28} rx={8} fill={[c.metal, c.water, c.amber, c.muted][i]} />
            <Label x={45} y={58 + i * 40} c={c} size={11} weight="700" color="#fff">{s}</Label>
            <Arrow x1={84} y1={54 + i * 40} x2={150} y2={112} color={c.faint} width={1.5} head={5} />
          </G>
        ))}
        <Ellipse cx={210} cy={112} rx={60} ry={45} fill={c.amber} opacity={0.6} transform={`rotate(${(a * 30) % 360} 210 112)`} />
        <Line x1={210} y1={112} x2={210 + Math.cos(a) * 40} y2={112 + Math.sin(a) * 30} stroke={c.ink} strokeWidth={3} />
        <Label x={210} y={185} c={c} size={12} weight="700">concrete</Label>
      </G>
    );
  }
  // hydration: needles grow between grains
  const g = appear(t, 0.3, 3);
  const grains: Pt[] = [[80, 80], [150, 70], [230, 90], [100, 150], [180, 140], [250, 160]];
  return (
    <G>
      <Rect x={0} y={0} width={W} height={H} fill={c.water} opacity={0.2} />
      {grains.map(([x, y], i) => (
        <G key={i}>
          {Array.from({ length: 9 }, (_, j) => {
            const a = (j * Math.PI * 2) / 9 + i;
            return <Line key={j} x1={x} y1={y} x2={x + Math.cos(a) * 48 * g} y2={y + Math.sin(a) * 48 * g} stroke={c.accent} strokeWidth={1.5} />;
          })}
          <Circle cx={x} cy={y} r={14} fill={c.metal} />
        </G>
      ))}
      <Label x={W / 2} y={208} c={c} size={12} weight="700">Crystals grow and interlock: hydration</Label>
    </G>
  );
}

// ───────────────────────── Blast furnace ─────────────────────────
export function Furnace({ t, step, c }: WidgetProps) {
  if (step >= 1) {
    const carbon = lerp(4, 0.2, appear(t, 0.5, 3));
    return (
      <G>
        <Path d="M100,60 L220,60 L240,190 L80,190 Z" fill={c.metal} />
        <Rect x={95} y={120} width={130} height={66} fill={c.fire} opacity={0.85} />
        <Line x1={160} y1={10} x2={160} y2={140} stroke={c.ink} strokeWidth={6} />
        {Array.from({ length: 10 }, (_, i) => {
          const k = loop(t, 0.9, i * 0.09);
          return <Dot key={i} x={160 + Math.cos(i) * 30 * k} y={140 + Math.sin(i * 2) * 10 * k} r={3} color={c.paper} opacity={1 - k} />;
        })}
        <Label x={200} y={40} c={c} size={11} weight="700" anchor="start">pure oxygen</Label>
        <Label x={W / 2} y={212} c={c} size={14} weight="700" color={c.accent}>{`carbon ${carbon.toFixed(1)}%  ${carbon < 2 ? '→ steel' : ''}`}</Label>
      </G>
    );
  }
  const falling = Array.from({ length: 9 }, (_, i) => {
    const k = loop(t, 3, i * 0.33);
    const col = [c.red, c.ink, c.paper][i % 3];
    return <Rect key={i} x={135 + (i % 3) * 18} y={lerp(30, 140, k)} width={8} height={8} fill={col} stroke={c.ink} strokeWidth={0.5} />;
  });
  const co = Array.from({ length: 7 }, (_, i) => {
    const k = loop(t, 2, i * 0.28);
    return <Dot key={i} x={120 + i * 12} y={lerp(170, 50, k)} r={3} color={c.amber} opacity={1 - k} />;
  });
  return (
    <G>
      <Path d="M120,20 L200,20 L235,150 L215,195 L105,195 L85,150 Z" fill={c.metal} opacity={0.8} />
      {falling}
      {co}
      <Rect x={108} y={170} width={104} height={12} fill={c.paper} opacity={0.8} />
      <Rect x={108} y={182} width={104} height={12} fill={c.fire} />
      <Arrow x1={50} y1={160} x2={95} y2={160} color={c.red} />
      <Arrow x1={270} y1={160} x2={225} y2={160} color={c.red} />
      <Label x={40} y={150} c={c} size={10} weight="700" color={c.red}>hot air</Label>
      <Label x={250} y={185} c={c} size={10} weight="700" anchor="start">slag</Label>
      <Label x={250} y={200} c={c} size={10} weight="700" anchor="start" color={c.fire}>molten iron</Label>
      <Label x={60} y={40} c={c} size={10} anchor="middle">ore · coke · limestone</Label>
      <Label x={255} y={80} c={c} size={11} weight="700" color={c.amber}>CO rises,</Label>
      <Label x={255} y={96} c={c} size={11} weight="700" color={c.amber}>steals oxygen</Label>
    </G>
  );
}

// ───────────────────────── Scientific method cycle ─────────────────────────
const STAGES = ['Observe', 'Question', 'Hypothesis', 'Test', 'Analyse', 'Conclude'];
export function MethodCycle({ t, p, c }: WidgetProps) {
  const focus = p.focus === undefined ? Math.floor(t / 1.2) % 6 : num(p.focus);
  return (
    <G>
      <Circle cx={160} cy={112} r={74} stroke={c.faint} strokeWidth={3} fill="none" />
      {STAGES.map((s, i) => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 6;
        const x = 160 + Math.cos(a) * 74, y = 112 + Math.sin(a) * 74;
        const on = i === focus;
        return (
          <G key={s}>
            <Circle cx={x} cy={y} r={on ? 29 : 26} fill={on ? c.accent : c.paper} stroke={c.accent} strokeWidth={2} />
            <Label x={x} y={y + 3} c={c} size={8} weight="700" color={on ? '#fff' : c.ink}>{s}</Label>
          </G>
        );
      })}
      <Label x={160} y={108} c={c} size={11} weight="700" color={c.muted}>repeat</Label>
      <Label x={160} y={124} c={c} size={11} weight="700" color={c.muted}>& share</Label>
    </G>
  );
}

// ───────────────────────── Forgetting curve ─────────────────────────
export function Forgetting({ t, step, c }: WidgetProps) {
  const x0 = 40, y0 = 185, w = 260, h = 150;
  const days = 30;
  const reviews = step >= 1 ? [1, 6, 15] : [];
  const memory = (d: number) => {
    let last = 0, strength = 1.2;
    for (const r of reviews) if (d >= r) { last = r; strength *= 2.6; }
    return Math.exp(-(d - last) / strength);
  };
  const upto = Math.min(days, t * 9);
  const pts: [number, number][] = [];
  for (let d = 0; d <= upto; d += 0.25) pts.push([x0 + (d / days) * w, y0 - memory(d) * h]);
  return (
    <G>
      <Line x1={x0} y1={y0} x2={x0 + w} y2={y0} stroke={c.muted} />
      <Line x1={x0} y1={y0} x2={x0} y2={y0 - h - 5} stroke={c.muted} />
      <Label x={x0 - 6} y={y0 - h + 4} c={c} size={9} anchor="end" color={c.muted}>100%</Label>
      <Label x={x0 + w} y={y0 + 16} c={c} size={9} anchor="end" color={c.muted}>days →</Label>
      {pts.length > 1 ? <Path d={polyPath(pts)} stroke={step >= 1 ? c.accent : c.red} strokeWidth={3} fill="none" /> : null}
      {reviews.map((r) => (r <= upto ? <Dot key={r} x={x0 + (r / days) * w} y={y0 - h} r={5} color={c.amber} /> : null))}
      <Label x={W / 2} y={22} c={c} size={12} weight="700">{step >= 1 ? 'Review before you forget → memory lasts longer' : 'Without review, memory fades fast'}</Label>
    </G>
  );
}

// ───────────────────────── Making water safe ─────────────────────────
export function Water({ t, step, c }: WidgetProps) {
  if (step === 0) {
    return (
      <G>
        <Path d="M110,40 L210,40 L200,200 L120,200 Z" fill={c.water} opacity={0.4} stroke={c.muted} strokeWidth={2} />
        {Array.from({ length: 16 }, (_, i) => {
          const y = lerp(60 + (i * 11) % 120, 190 - (i % 4) * 3, appear(t, i * 0.1, 3));
          return <Dot key={i} x={125 + ((i * 23) % 70)} y={y} r={3} color={c.amber} />;
        })}
        <Label x={W / 2} y={24} c={c} size={12} weight="700">Settle: heavy particles sink</Label>
      </G>
    );
  }
  if (step === 1) {
    const drops = Array.from({ length: 6 }, (_, i) => {
      const k = loop(t, 2, i * 0.33);
      return <Dot key={i} x={150 + (i % 3) * 10} y={lerp(20, 210, k)} r={3} color={k < 0.45 ? c.amber : c.waterDeep} />;
    });
    return (
      <G>
        <Rect x={120} y={60} width={80} height={30} fill={c.amber} opacity={0.6} />
        <Rect x={120} y={90} width={80} height={30} fill={c.metal} opacity={0.6} />
        <Rect x={120} y={120} width={80} height={10} fill={c.paper} stroke={c.muted} />
        <Label x={240} y={80} c={c} size={11} anchor="start">sand</Label>
        <Label x={240} y={110} c={c} size={11} anchor="start">gravel</Label>
        <Label x={240} y={130} c={c} size={11} anchor="start">cloth</Label>
        {drops}
        <Label x={70} y={200} c={c} size={10} color={c.red} weight="700">germs can still pass!</Label>
      </G>
    );
  }
  if (step === 2) {
    const bubbles = Array.from({ length: 10 }, (_, i) => {
      const k = loop(t, 1, i * 0.1);
      return <Dot key={i} x={110 + (i * 11) % 100} y={180 - k * 50} r={3} color={c.paper} opacity={1 - k} />;
    });
    const germs = Array.from({ length: 5 }, (_, i) => <Ellipse key={i} cx={120 + i * 20} cy={160 - (i % 2) * 12} rx={5} ry={3} fill={c.green} opacity={1 - appear(t, 1.5, 1.5)} />);
    return (
      <G>
        <Rect x={90} y={120} width={140} height={70} rx={8} fill={c.metal} />
        <Rect x={96} y={128} width={128} height={56} fill={c.water} />
        {bubbles}
        {germs}
        <Path d="M90,200 L230,200" stroke={c.fire} strokeWidth={6} />
        <Label x={W / 2} y={40} c={c} size={14} weight="700">Rolling boil ≥ 1 minute</Label>
        <Label x={W / 2} y={60} c={c} size={11} color={c.muted}>(3 minutes above ~2000 m)</Label>
        <Label x={W / 2} y={100} c={c} size={11} weight="700" color={c.green} opacity={appear(t, 2.5)}>germs destroyed ✓</Label>
      </G>
    );
  }
  return (
    <G>
      <Circle cx={50} cy={40} r={18} fill={c.amber} />
      {[0, 1, 2, 3].map((i) => (
        <Line key={i} x1={68} y1={50 + i * 6} x2={lerp(68, 160, loop(t, 1, i * 0.25))} y2={lerp(50 + i * 6, 130, loop(t, 1, i * 0.25))} stroke={c.violet} strokeWidth={2} />
      ))}
      <Rect x={150} y={90} width={110} height={44} rx={18} fill={c.water} opacity={0.6} stroke={c.muted} />
      <Rect x={258} y={104} width={12} height={16} fill={c.muted} />
      <Label x={205} y={160} c={c} size={11} weight="700">clear PET bottle</Label>
      <Label x={W / 2} y={200} c={c} size={13} weight="700">Solar disinfection: ≥ 6 hours of full sun</Label>
    </G>
  );
}

// ───────────────────────── Cognitive bias ─────────────────────────
export function Bias({ t, step, c }: WidgetProps) {
  if (step >= 1) {
    // Anchoring (Tversky & Kahneman, 1974)
    const k = appear(t, 1, 1.5);
    return (
      <G>
        <Label x={90} y={40} c={c} size={11} color={c.muted}>wheel showed</Label>
        <Label x={90} y={66} c={c} size={24} weight="700" color={c.blue}>10</Label>
        <Label x={230} y={40} c={c} size={11} color={c.muted}>wheel showed</Label>
        <Label x={230} y={66} c={c} size={24} weight="700" color={c.rose}>65</Label>
        <Rect x={70} y={190 - 200 * k * 0.25} width={40} height={200 * k * 0.25} fill={c.blue} rx={4} />
        <Rect x={210} y={190 - 200 * k * 0.45} width={40} height={200 * k * 0.45} fill={c.rose} rx={4} />
        <Label x={90} y={205} c={c} size={11} weight="700">guess: 25%</Label>
        <Label x={230} y={205} c={c} size={11} weight="700">guess: 45%</Label>
        <Label x={W / 2} y={18} c={c} size={11} weight="700">Same question, different random number first</Label>
      </G>
    );
  }
  const dots = Array.from({ length: 14 }, (_, i) => {
    const agree = i % 2 === 0;
    const k = loop(t, 3, i * 0.21);
    const x = lerp(20, 200, k);
    const blocked = !agree && i % 4 !== 1;
    const y = 60 + ((i * 37) % 110);
    const fx = blocked && x > 150 ? 150 - (x - 150) : x;
    return <Dot key={i} x={fx} y={y} r={5} color={agree ? c.accent : c.rose} opacity={blocked && x > 150 ? 0.4 : 1} />;
  });
  return (
    <G>
      {dots}
      <Rect x={148} y={50} width={6} height={130} fill={c.ink} opacity={0.6} />
      <Circle cx={255} cy={110} r={34} fill={c.paper} stroke={c.ink} strokeWidth={2} />
      <Label x={255} y={114} c={c} size={10} weight="700">your view</Label>
      <Label x={60} y={200} c={c} size={10} color={c.accent} weight="700">agrees</Label>
      <Label x={120} y={200} c={c} size={10} color={c.rose} weight="700">disagrees</Label>
      <Label x={W / 2} y={28} c={c} size={12} weight="700">Confirmation bias: the filter in our heads</Label>
    </G>
  );
}
