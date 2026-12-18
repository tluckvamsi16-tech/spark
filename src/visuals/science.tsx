import React from 'react';
import { G, Rect, Circle, Line, Path, Polygon, Ellipse } from 'react-native-svg';
import { Arrow, Dot, Label, Wave, W, H, appear, clamp01, lerp, loop, num, osc, str, along, polyPath, type WidgetProps, type SceneColors } from './kit';

type Pt = [number, number];

// ───────────────────────── Newton's laws ─────────────────────────
function Cart({ x, y, w, color, label, c }: { x: number; y: number; w: number; color: string; label: string; c: SceneColors }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={26} rx={5} fill={color} />
      <Circle cx={x + 9} cy={y + 30} r={5} fill={c.ink} />
      <Circle cx={x + w - 9} cy={y + 30} r={5} fill={c.ink} />
      <Label x={x + w / 2} y={y + 17} c={c} size={11} color="#FFFFFF">{label}</Label>
    </G>
  );
}

export function Newton({ t, step, c }: WidgetProps) {
  if (step === 0) {
    const x = 20 + ((t * 70) % 300);
    return (
      <G>
        <Rect x={0} y={150} width={W} height={20} fill={c.water} opacity={0.5} />
        <Label x={W / 2} y={190} c={c} size={11} color={c.muted}>frictionless ice</Label>
        <Ellipse cx={x} cy={144} rx={18} ry={6} fill={c.ink} />
        <Arrow x1={x + 22} y1={130} x2={x + 52} y2={130} color={c.accent} />
        <Label x={W / 2} y={40} c={c} size={14} weight="700">No force needed to keep moving</Label>
        <Label x={W / 2} y={62} c={c} size={11} color={c.muted}>constant speed, straight line: inertia</Label>
      </G>
    );
  }
  if (step === 1) {
    const tt = loop(t, 3) * 3;
    const xLight = 30 + Math.min(220, 0.5 * 40 * tt * tt);
    const xHeavy = 30 + Math.min(220, 0.5 * 10 * tt * tt);
    return (
      <G>
        <Line x1={0} y1={106} x2={W} y2={106} stroke={c.muted} />
        <Line x1={0} y1={186} x2={W} y2={186} stroke={c.muted} />
        <Arrow x1={xLight - 34} y1={88} x2={xLight - 4} y2={88} color={c.red} width={3} />
        <Cart x={xLight} y={72} w={44} color={c.accent} label="1 kg" c={c} />
        <Arrow x1={xHeavy - 34} y1={168} x2={xHeavy - 4} y2={168} color={c.red} width={3} />
        <Cart x={xHeavy} y={152} w={70} color={c.blue} label="4 kg" c={c} />
        <Label x={W / 2} y={30} c={c} size={14} weight="700">Same push, F = m × a</Label>
        <Label x={W / 2} y={50} c={c} size={11} color={c.muted}>4× the mass → ¼ of the acceleration</Label>
      </G>
    );
  }
  // action–reaction rocket
  const y = 140 - (loop(t, 4) * 120);
  const flames = Array.from({ length: 10 }, (_, i) => {
    const k = loop(t, 0.6, i * 0.06);
    return <Dot key={i} x={160 + Math.sin(i * 7) * 6 * k} y={y + 52 + k * 50} r={4 - k * 3} color={i % 2 ? c.fire : c.amber} opacity={1 - k} />;
  });
  return (
    <G>
      {flames}
      <Path d={`M160,${y - 20} L172,${y} L172,${y + 44} L148,${y + 44} L148,${y} Z`} fill={c.metal} />
      <Polygon points={`148,${y + 30} 138,${y + 50} 148,${y + 44}`} fill={c.red} />
      <Polygon points={`172,${y + 30} 182,${y + 50} 172,${y + 44}`} fill={c.red} />
      <Arrow x1={210} y1={y + 30} x2={210} y2={y - 10} color={c.accent} width={3} />
      <Label x={216} y={y + 10} c={c} size={10} anchor="start" color={c.accent}>pushes rocket up</Label>
      <Arrow x1={110} y1={y + 50} x2={110} y2={y + 90} color={c.fire} width={3} />
      <Label x={104} y={y + 75} c={c} size={10} anchor="end" color={c.fire}>pushes gas down</Label>
      <Label x={W / 2} y={22} c={c} size={13} weight="700">Equal and opposite, on different objects</Label>
    </G>
  );
}

// ───────────────────────── Buoyancy ─────────────────────────
export function Buoyancy({ t, step, c }: WidgetProps) {
  const waterY = 110;
  const bg = <Wave y={waterY} amp={2} len={60} phase={t * 2} color={c.waterDeep} fill={c.water} bottom={H} />;
  if (step === 0) {
    const sink = Math.min(70, appear(t, 0.5, 2) * 70);
    return (
      <G>
        {bg}
        <Rect x={70} y={waterY - 18 + sink} width={36} height={30} fill={c.metal} />
        <Label x={88} y={waterY - 26} c={c} size={11}>steel block</Label>
        <Label x={88} y={210} c={c} size={11} weight="700" color={c.red} opacity={appear(t, 2)}>sinks</Label>
        <Path d={`M190,${waterY - 14 + osc(t, 2) * 3} L260,${waterY - 14 + osc(t, 2) * 3} L250,${waterY + 14 + osc(t, 2) * 3} L200,${waterY + 14 + osc(t, 2) * 3} Z`} fill={c.metal} />
        <Label x={225} y={waterY - 26} c={c} size={11}>same steel, hull shape</Label>
        <Label x={225} y={165} c={c} size={11} weight="700" color={c.green} opacity={appear(t, 2)}>floats</Label>
      </G>
    );
  }
  if (step === 1) {
    const bob = osc(t, 2.5) * 3;
    const hull = `M90,${waterY - 22 + bob} L230,${waterY - 22 + bob} L215,${waterY + 22 + bob} L105,${waterY + 22 + bob} Z`;
    return (
      <G>
        {bg}
        <Path d={`M92,${waterY + bob} L228,${waterY + bob} L215,${waterY + 22 + bob} L105,${waterY + 22 + bob} Z`} fill={c.blue} opacity={0.45 * appear(t, 0.5)} />
        <Path d={hull} fill={c.metal} opacity={0.85} />
        <Rect x={140} y={waterY - 48 + bob} width={40} height={26} fill={c.paper} stroke={c.ink} />
        <Arrow x1={160} y1={waterY + 30} x2={160} y2={waterY + 80} color={c.red} width={3} />
        <Label x={168} y={waterY + 70} c={c} size={11} anchor="start" color={c.red} weight="700">weight</Label>
        <Arrow x1={120} y1={waterY + 85} x2={120} y2={waterY + 30} color={c.green} width={3} opacity={appear(t, 1)} />
        <Label x={112} y={waterY + 70} c={c} size={11} anchor="end" color={c.green} weight="700" opacity={appear(t, 1)}>buoyancy</Label>
        <Label x={W / 2} y={22} c={c} size={12} weight="700" opacity={appear(t, 1.8)}>Buoyancy = weight of water pushed aside</Label>
      </G>
    );
  }
  if (step === 2) {
    return (
      <G>
        {bg}
        <Rect x={120} y={140} width={80} height={50} fill={c.metal} opacity={0.8} />
        {[0, 1, 2].map((i) => (
          <Arrow key={`t${i}`} x1={135 + i * 25} y1={122} x2={135 + i * 25} y2={138} color={c.paper} width={2} head={5} />
        ))}
        {[0, 1, 2].map((i) => (
          <Arrow key={`b${i}`} x1={135 + i * 25} y1={218} x2={135 + i * 25} y2={192} color={c.green} width={3 + osc(t, 1.5)} head={7} />
        ))}
        <Label x={250} y={135} c={c} size={11} color={c.paper} weight="700">small push down</Label>
        <Label x={250} y={205} c={c} size={11} color={c.paper} weight="700">bigger push up</Label>
        <Label x={W / 2} y={30} c={c} size={12} weight="700">Deeper water pushes harder → net force up</Label>
      </G>
    );
  }
  // submarine ballast
  const k = osc(t, 6);
  const subY = lerp(125, 185, k);
  return (
    <G>
      {bg}
      <Ellipse cx={160} cy={subY} rx={70} ry={18} fill={c.metal} />
      <Rect x={140} y={subY - 32} width={22} height={16} fill={c.metal} />
      <Rect x={108} y={subY - 6} width={104} height={12} rx={4} fill={c.paper} opacity={0.4} />
      <Rect x={108} y={subY - 6} width={104 * k} height={12} rx={4} fill={c.waterDeep} />
      <Label x={160} y={subY + 36} c={c} size={11} color={c.paper} weight="700">{k > 0.5 ? 'tanks flooded → dives' : 'tanks blown with air → rises'}</Label>
      <Label x={W / 2} y={30} c={c} size={12} weight="700">Submarines change their average density</Label>
    </G>
  );
}

// ───────────────────────── Circuit ─────────────────────────
export function Circuit({ t, p, c }: WidgetProps) {
  const V = num(p.v, 12), R = num(p.r, 4);
  const I = V / R;
  const loopPts: Pt[] = [[60, 60], [260, 60], [260, 170], [60, 170], [60, 60]];
  const speed = 0.04 * I;
  const dots = Array.from({ length: 16 }, (_, i) => along(loopPts, (t * speed + i / 16) % 1));
  const zig = [[130, 60], [138, 48], [150, 72], [162, 48], [174, 72], [186, 48], [192, 60]] as Pt[];
  const glow = Math.min(1, (V * I) / 60);
  return (
    <G>
      <Path d={polyPath(loopPts)} stroke={c.muted} strokeWidth={3} fill="none" />
      <Rect x={124} y={42} width={74} height={36} fill={c.bg} />
      <Path d={polyPath(zig)} stroke={c.amber} strokeWidth={3} fill="none" />
      <Label x={161} y={34} c={c} size={11} weight="700" color={c.amber}>{`R = ${R} Ω`}</Label>
      <Rect x={44} y={98} width={32} height={34} fill={c.bg} />
      <Line x1={46} y1={106} x2={74} y2={106} stroke={c.ink} strokeWidth={4} />
      <Line x1={52} y1={124} x2={68} y2={124} stroke={c.ink} strokeWidth={4} />
      <Label x={30} y={120} c={c} size={11} weight="700" anchor="end">{`${V} V`}</Label>
      <Circle cx={260} cy={115} r={16 + glow * 6} fill={c.amber} opacity={0.25 * glow} />
      <Circle cx={260} cy={115} r={14} fill={c.paper} stroke={c.ink} strokeWidth={2} />
      <Path d="M252,115 Q256,105 260,115 T268,115" stroke={c.amber} strokeWidth={2} fill="none" opacity={0.4 + glow * 0.6} />
      {dots.map((d, i) => <Dot key={i} x={d[0]} y={d[1]} r={3.5} color={c.blue} />)}
      <Label x={W / 2} y={120} c={c} size={18} weight="700" color={c.accent}>{`I = V ÷ R = ${Math.round(I * 100) / 100} A`}</Label>
      <Label x={W / 2} y={200} c={c} size={11} color={c.muted}>{`Power P = V × I = ${Math.round(V * I * 10) / 10} W`}</Label>
    </G>
  );
}

// ───────────────────────── Pressure ─────────────────────────
export function Pressure({ t, step, c }: WidgetProps) {
  if (step === 0) {
    const press = appear(t, 0.5, 1.2);
    const popped = t > 1.8;
    return (
      <G>
        <Ellipse cx={85} cy={130 + press * 6} rx={50} ry={42 - press * 6} fill={c.rose} opacity={0.8} />
        <Rect x={50} y={64 + press * 14} width={70} height={22} rx={10} fill={c.amber} />
        <Label x={85} y={56} c={c} size={11}>palm: big area</Label>
        <Label x={85} y={200} c={c} size={12} weight="700" color={c.green}>low pressure, fine</Label>
        {popped ? (
          <G>
            {Array.from({ length: 8 }, (_, i) => (
              <Line key={i} x1={235} y1={130} x2={235 + Math.cos(i) * 40 * appear(t, 1.8, 0.4)} y2={130 + Math.sin(i) * 40 * appear(t, 1.8, 0.4)} stroke={c.rose} strokeWidth={3} />
            ))}
            <Label x={235} y={200} c={c} size={12} weight="700" color={c.red}>POP: huge pressure</Label>
          </G>
        ) : (
          <Ellipse cx={235} cy={130} rx={50} ry={42} fill={c.rose} opacity={0.8} />
        )}
        <Line x1={235} y1={40 + press * 48} x2={235} y2={84 + press * 48} stroke={c.metal} strokeWidth={2} />
        <Label x={235} y={34} c={c} size={11}>pin: tiny area</Label>
        <Label x={W / 2} y={18} c={c} size={13} weight="700">P = F ÷ A, same force</Label>
      </G>
    );
  }
  if (step === 1) {
    return (
      <G>
        <Rect x={60} y={30} width={120} height={180} fill={c.water} stroke={c.ink} strokeWidth={2} />
        {[60, 115, 170].map((y, i) => {
          const len = 12 + i * 14 + osc(t, 1.5) * 3;
          return (
            <G key={y}>
              <Arrow x1={180 + len + 6} y1={y} x2={182} y2={y} color={c.blue} width={2 + i} />
              <Arrow x1={60 - len - 6} y1={y} x2={58} y2={y} color={c.blue} width={2 + i} />
              <Label x={240} y={y + 4} c={c} size={11} anchor="start">{`${(i + 1) * 5} m deep`}</Label>
            </G>
          );
        })}
        <Label x={120} y={22} c={c} size={13} weight="700">P = ρ g h</Label>
        <Label x={120} y={120} c={c} size={11} color={c.paper} weight="700">deeper → stronger</Label>
      </G>
    );
  }
  // pressure cooker vs open pot
  const temp = (base: number) => lerp(25, base, appear(t, 0.3, 2.5));
  const bubbles = (cx: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const k = loop(t, 1.2, i * 0.2);
      return <Dot key={i} x={cx - 20 + i * 8} y={170 - k * 40} r={2.5} color={c.paper} opacity={1 - k} />;
    });
  const thermo = (x: number, v: number, max: number) => (
    <G>
      <Rect x={x} y={60} width={10} height={100} rx={5} fill={c.paper} stroke={c.ink} />
      <Rect x={x + 2} y={160 - (v / 130) * 98} width={6} height={(v / 130) * 98} rx={3} fill={c.red} />
      <Label x={x + 5} y={52} c={c} size={12} weight="700" color={c.red}>{`${Math.round(v)}°C`}</Label>
    </G>
  );
  return (
    <G>
      <Rect x={30} y={120} width={80} height={60} rx={6} fill={c.metal} />
      <Rect x={34} y={130} width={72} height={46} fill={c.water} />
      {bubbles(70)}
      <Label x={70} y={200} c={c} size={11}>open pot</Label>
      {thermo(124, temp(100), 100)}
      <Rect x={180} y={120} width={80} height={60} rx={6} fill={c.metal} />
      <Rect x={176} y={110} width={88} height={12} rx={4} fill={c.ink} />
      <Rect x={214} y={96} width={12} height={14} fill={c.ink} />
      <Rect x={184} y={130} width={72} height={46} fill={c.water} />
      <Path d={`M220,${92 - osc(t, 0.8) * 6} q6,-8 0,-16`} stroke={c.muted} strokeWidth={2} fill="none" opacity={t > 2.5 ? 1 : 0} />
      <Label x={220} y={200} c={c} size={11}>pressure cooker (~2 atm)</Label>
      {thermo(274, temp(120), 120)}
      <Label x={W / 2} y={22} c={c} size={12} weight="700">Higher pressure → water boils hotter</Label>
    </G>
  );
}

// ───────────────────────── Atom ─────────────────────────
const ELEMENTS: Record<string, { name: string; z: number; n: number; shells: number[] }> = {
  H: { name: 'Hydrogen', z: 1, n: 0, shells: [1] },
  He: { name: 'Helium', z: 2, n: 2, shells: [2] },
  C: { name: 'Carbon', z: 6, n: 6, shells: [2, 4] },
  O: { name: 'Oxygen', z: 8, n: 8, shells: [2, 6] },
  Ne: { name: 'Neon', z: 10, n: 10, shells: [2, 8] },
  Na: { name: 'Sodium', z: 11, n: 12, shells: [2, 8, 1] },
  Cl: { name: 'Chlorine', z: 17, n: 18, shells: [2, 8, 7] },
};

function AtomDraw({ cx, cy, el, t, c, scale = 1, moveOut = 0, gain = 0 }: { cx: number; cy: number; el: string; t: number; c: SceneColors; scale?: number; moveOut?: number; gain?: number }) {
  const e = ELEMENTS[el] ?? ELEMENTS.C;
  const nucleons = Math.min(14, e.z + e.n);
  const parts = Array.from({ length: nucleons }, (_, i) => {
    const a = i * 2.4, r = 3 * Math.sqrt(i) * scale;
    return <Circle key={i} cx={cx + Math.cos(a) * r} cy={cy + Math.sin(a) * r} r={4 * scale} fill={i % 2 ? c.metal : c.red} />;
  });
  const shells = e.shells.map((count, si) => {
    const R = (24 + si * 20) * scale;
    const outer = si === e.shells.length - 1;
    const n = outer ? count + gain : count;
    return (
      <G key={si}>
        <Circle cx={cx} cy={cy} r={R} stroke={c.faint} strokeWidth={1.5} fill="none" />
        {Array.from({ length: n }, (_, j) => {
          const leaving = outer && moveOut > 0 && j === 0;
          const a = t * (1.6 - si * 0.4) + (j * Math.PI * 2) / n;
          const ex = cx + Math.cos(a) * R + (leaving ? moveOut : 0);
          const ey = cy + Math.sin(a) * R * (leaving ? 1 - Math.min(1, moveOut / 60) : 1);
          return <Dot key={j} x={ex} y={ey} r={4 * scale} color={c.blue} />;
        })}
      </G>
    );
  });
  return <G>{shells}{parts}</G>;
}

export function Atom({ t, step, p, c }: WidgetProps) {
  if (step >= 1) {
    // Na gives an electron to Cl
    const k = appear(t, 1, 1.5);
    const attract = appear(t, 2.2, 0.8);
    const naX = lerp(80, 115, attract), clX = lerp(230, 200, attract);
    return (
      <G>
        <AtomDraw cx={naX} cy={110} el="Na" t={t} c={c} scale={0.75} moveOut={k < 1 ? k * (clX - naX - 50) : 0} />
        <AtomDraw cx={clX} cy={110} el="Cl" t={t} c={c} scale={0.75} gain={k >= 1 ? 1 : 0} />
        <Label x={naX} y={200} c={c} size={13} weight="700">{k >= 1 ? 'Na⁺' : 'Na (2,8,1)'}</Label>
        <Label x={clX} y={200} c={c} size={13} weight="700">{k >= 1 ? 'Cl⁻' : 'Cl (2,8,7)'}</Label>
        <Label x={W / 2} y={22} c={c} size={12} weight="700" opacity={attract}>Opposite charges attract: NaCl, table salt</Label>
      </G>
    );
  }
  const el = str(p.el, 'C');
  const e = ELEMENTS[el] ?? ELEMENTS.C;
  return (
    <G>
      <AtomDraw cx={120} cy={112} el={el} t={t} c={c} />
      <Label x={250} y={60} c={c} size={18} weight="700">{e.name}</Label>
      <Label x={250} y={88} c={c} size={12} color={c.red}>{`${e.z} protons`}</Label>
      <Label x={250} y={106} c={c} size={12} color={c.metal}>{`${e.n} neutrons`}</Label>
      <Label x={250} y={124} c={c} size={12} color={c.blue}>{`${e.z} electrons`}</Label>
      <Label x={250} y={152} c={c} size={13} weight="700">{`shells ${e.shells.join(', ')}`}</Label>
    </G>
  );
}

// ───────────────────────── Molecule rearrangement ─────────────────────────
type AtomSpec = { el: 'C' | 'H' | 'O' | 'N'; from: Pt; to: Pt };
const REACTIONS: Record<string, { left: string; right: string; atoms: AtomSpec[] }> = {
  methane: {
    left: 'CH₄ + 2O₂', right: 'CO₂ + 2H₂O',
    atoms: [
      { el: 'C', from: [50, 110], to: [190, 80] },
      { el: 'H', from: [36, 96], to: [220, 140] }, { el: 'H', from: [64, 96], to: [248, 140] },
      { el: 'H', from: [36, 124], to: [220, 180] }, { el: 'H', from: [64, 124], to: [248, 180] },
      { el: 'O', from: [100, 90], to: [174, 80] }, { el: 'O', from: [116, 90], to: [206, 80] },
      { el: 'O', from: [100, 130], to: [234, 154] }, { el: 'O', from: [116, 130], to: [234, 194] },
    ],
  },
  water: {
    left: '2H₂ + O₂', right: '2H₂O',
    atoms: [
      { el: 'H', from: [40, 90], to: [190, 90] }, { el: 'H', from: [56, 90], to: [222, 90] },
      { el: 'H', from: [40, 140], to: [190, 150] }, { el: 'H', from: [56, 140], to: [222, 150] },
      { el: 'O', from: [100, 108], to: [206, 76] }, { el: 'O', from: [116, 122], to: [206, 136] },
    ],
  },
};
const ATOM_STYLE: Record<string, { r: number; key: keyof SceneColors }> = {
  C: { r: 10, key: 'ink' }, H: { r: 6, key: 'faint' }, O: { r: 9, key: 'red' }, N: { r: 9, key: 'blue' },
};

export function Molecules({ t, p, c }: WidgetProps) {
  const rx = REACTIONS[str(p.reaction, 'methane')] ?? REACTIONS.methane;
  const k = appear(t, 1.2, 2);
  const counts: Record<string, number> = {};
  rx.atoms.forEach((a) => (counts[a.el] = (counts[a.el] ?? 0) + 1));
  return (
    <G>
      <Label x={80} y={34} c={c} size={14} weight="700">{rx.left}</Label>
      <Arrow x1={142} y1={30} x2={166} y2={30} color={c.ink} />
      <Label x={225} y={34} c={c} size={14} weight="700">{rx.right}</Label>
      {rx.atoms.map((a, i) => {
        const st = ATOM_STYLE[a.el];
        const x = lerp(a.from[0], a.to[0], k), y = lerp(a.from[1], a.to[1], k) + Math.sin(k * Math.PI) * -20;
        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={st.r} fill={c[st.key]} stroke={c.ink} strokeWidth={0.8} />
            <Label x={x} y={y + 3.5} c={c} size={8} color={a.el === 'C' ? c.paper : c.ink}>{a.el}</Label>
          </G>
        );
      })}
      <Label x={W / 2} y={212} c={c} size={12} weight="700" color={c.accent} opacity={appear(t, 3.4)}>
        {Object.entries(counts).map(([el, n]) => `${el}: ${n} = ${n}`).join('   ') + '   ✓ balanced'}
      </Label>
    </G>
  );
}

// ───────────────────────── pH scale ─────────────────────────
export function PhScale({ t, step, c }: WidgetProps) {
  if (step === 1) {
    // neutralisation: H+ meets OH-
    const pairs = Array.from({ length: 5 }, (_, i) => {
      const k = appear(t, 0.4 + i * 0.4, 1);
      const y = 50 + i * 32;
      const hx = lerp(40, 150, k), ox = lerp(280, 170, k);
      return (
        <G key={i}>
          {k < 1 ? (
            <G>
              <Circle cx={hx} cy={y} r={9} fill={c.red} />
              <Label x={hx} y={y + 4} c={c} size={9} color="#fff">H⁺</Label>
              <Circle cx={ox} cy={y} r={11} fill={c.blue} />
              <Label x={ox} y={y + 4} c={c} size={8} color="#fff">OH⁻</Label>
            </G>
          ) : (
            <G>
              <Circle cx={160} cy={y} r={12} fill={c.water} stroke={c.waterDeep} />
              <Label x={160} y={y + 4} c={c} size={9}>H₂O</Label>
            </G>
          )}
        </G>
      );
    });
    return (
      <G>
        {pairs}
        <Label x={50} y={215} c={c} size={11} color={c.red} weight="700">acid</Label>
        <Label x={270} y={215} c={c} size={11} color={c.blue} weight="700">base</Label>
        <Label x={160} y={215} c={c} size={11} weight="700">→ water + salt</Label>
      </G>
    );
  }
  if (step >= 2) {
    const sizes = [1, 10, 100];
    return (
      <G>
        {sizes.map((n, i) => {
          const side = Math.sqrt(n) * 8;
          const k = appear(t, 0.3 + i * 0.7);
          return (
            <G key={n} opacity={k}>
              <Rect x={50 + i * 90} y={170 - side} width={side} height={side} fill={c.red} opacity={0.8} />
              <Label x={50 + i * 90 + side / 2} y={190} c={c} size={12} weight="700">{`pH ${5 - i}`}</Label>
              <Label x={50 + i * 90 + side / 2} y={206} c={c} size={11} color={c.muted}>{`${n}× H⁺`}</Label>
            </G>
          );
        })}
        <Label x={W / 2} y={30} c={c} size={13} weight="700">Each pH step down = 10× more acidic</Label>
      </G>
    );
  }
  const items: [number, string][] = [[2, 'lemon'], [3, 'vinegar'], [7, 'pure water'], [8.3, 'baking soda'], [10, 'soap'], [12.5, 'bleach']];
  const cols = ['#D7263D', '#E4572E', '#F3A712', '#E8C547', '#A8C256', '#5FAD56', '#3E8E6E', '#2C7DA0', '#2A6FDB', '#3D5AFE', '#5E35B1', '#6A1B9A', '#7B1FA2', '#4A148C', '#311B92'];
  return (
    <G>
      {cols.map((col, i) => (
        <Rect key={i} x={20 + i * 19} y={100} width={19} height={26} fill={col} opacity={appear(t, i * 0.06, 0.3)} />
      ))}
      {Array.from({ length: 15 }, (_, i) => (
        <Label key={i} x={29.5 + i * 19} y={142} c={c} size={9} color={c.muted}>{String(i)}</Label>
      ))}
      {items.map(([ph, name], i) => {
        const x = 29.5 + ph * 19;
        const up = i % 2 === 0;
        return (
          <G key={name} opacity={appear(t, 1 + i * 0.35)}>
            <Line x1={x} y1={up ? 98 : 128} x2={x} y2={up ? 70 : 165} stroke={c.ink} />
            <Label x={x} y={up ? 64 : 178} c={c} size={10} weight="700">{name}</Label>
          </G>
        );
      })}
      <Label x={60} y={30} c={c} size={12} weight="700" color={c.red}>← acidic</Label>
      <Label x={160} y={30} c={c} size={12} weight="700">neutral 7</Label>
      <Label x={265} y={30} c={c} size={12} weight="700" color={c.violet}>basic →</Label>
    </G>
  );
}

// ───────────────────────── Rust ─────────────────────────
export function Rust({ t, step, c }: WidgetProps) {
  const zinc = step >= 1;
  const rustK = zinc ? 0 : clamp01(t / 6);
  const zincK = zinc ? clamp01(t / 6) : 0;
  const electrons = Array.from({ length: 6 }, (_, i) => {
    const k = loop(t, 1.6, i * 0.27);
    return <Dot key={i} x={lerp(160, 240, k)} y={150} r={3} color={c.blue} />;
  });
  return (
    <G>
      <Rect x={20} y={130} width={280} height={50} fill={c.metal} />
      <Label x={60} y={170} c={c} size={11} color="#fff" weight="700">iron</Label>
      {zinc ? <Rect x={20} y={122 + zincK * 6} width={280} height={8 - zincK * 6} fill="#B9C4CC" /> : null}
      <Path d="M100,130 Q160,60 220,130 Z" fill={c.water} opacity={0.85} />
      <Label x={160} y={104} c={c} size={10} weight="700">water drop</Label>
      {!zinc ? (
        <G>
          {electrons}
          <Label x={200} y={170} c={c} size={10} color="#fff">e⁻ flow</Label>
          {Array.from({ length: 3 }, (_, i) => {
            const k = loop(t, 2.2, i * 0.7);
            return <Dot key={i} x={160 + (i - 1) * 8} y={128 - k * 24} r={3.5} color={c.amber} opacity={1 - k * 0.5} />;
          })}
          <Label x={70} y={116} c={c} size={10} color={c.amber} weight="700">Fe²⁺</Label>
          {Array.from({ length: 2 }, (_, i) => {
            const k = loop(t, 2, i);
            return <Dot key={`o${i}`} x={lerp(250, 212, k)} y={lerp(70, 118, k)} r={3.5} color={c.red} />;
          })}
          <Label x={256} y={66} c={c} size={10} color={c.red} weight="700">O₂</Label>
          <Path d={`M110,130 Q160,${130 - 18 * rustK} 210,130 Z`} fill="#A0522D" opacity={rustK} />
          <Label x={W / 2} y={208} c={c} size={12} weight="700">Iron + oxygen + water → rust</Label>
        </G>
      ) : (
        <Label x={W / 2} y={208} c={c} size={12} weight="700">Zinc corrodes first and protects the iron</Label>
      )}
      <Label x={W / 2} y={30} c={c} size={11} color={c.muted}>{zinc ? 'galvanised steel' : 'a tiny battery forms on the metal'}</Label>
    </G>
  );
}
