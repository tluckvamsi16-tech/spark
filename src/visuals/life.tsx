import React from 'react';
import { G, Rect, Circle, Line, Path, Ellipse, Polygon } from 'react-native-svg';
import { Arrow, Dot, Label, W, appear, lerp, loop, num, osc, along, polyPath, type WidgetProps } from './kit';

type Pt = [number, number];

// ───────────────────────── Cell ─────────────────────────
export function Cell({ t, step, c }: WidgetProps) {
  if (step >= 2) {
    // surface area to volume
    const cube = (x: number, s: number, label: string, ratio: string, d: number) => (
      <G opacity={appear(t, d)}>
        <Polygon points={`${x},${170 - s} ${x + s},${170 - s} ${x + s},170 ${x},170`} fill={c.accent} opacity={0.8} />
        <Polygon points={`${x},${170 - s} ${x + s * 0.4},${170 - s * 1.4} ${x + s * 1.4},${170 - s * 1.4} ${x + s},${170 - s}`} fill={c.accent} opacity={0.5} />
        <Polygon points={`${x + s},${170 - s} ${x + s * 1.4},${170 - s * 1.4} ${x + s * 1.4},${170 - s * 0.4} ${x + s},170`} fill={c.accent} opacity={0.65} />
        <Label x={x + s / 2} y={190} c={c} size={11}>{label}</Label>
        <Label x={x + s / 2} y={208} c={c} size={12} weight="700" color={c.rose}>{ratio}</Label>
      </G>
    );
    return (
      <G>
        {cube(40, 30, 'side 1', 'SA:V = 6', 0.2)}
        {cube(150, 70, 'side 2 (drawn smaller)', 'SA:V = 3', 1)}
        <Label x={W / 2} y={28} c={c} size={12} weight="700" opacity={appear(t, 1.8)}>Bigger = less surface per volume</Label>
        <Label x={W / 2} y={46} c={c} size={11} color={c.muted} opacity={appear(t, 2.3)}>so cells stay small</Label>
      </G>
    );
  }
  const plant = step === 1;
  const parts = [
    { d: 0.3, el: <Ellipse key="n" cx={150} cy={112} rx={30} ry={24} fill={c.violet} opacity={0.75} />, label: ['nucleus (DNA)', 150, 116] as [string, number, number] },
    { d: 1, el: <G key="m">{[[90, 80], [215, 150], [100, 150]].map(([x, y], i) => <Ellipse key={i} cx={x} cy={y} rx={16} ry={8} fill={c.fire} opacity={0.85} />)}</G>, label: ['mitochondria', 90, 70] as [string, number, number] },
    { d: 1.6, el: <G key="r">{Array.from({ length: 14 }, (_, i) => <Dot key={i} x={120 + Math.cos(i * 1.9) * 70} y={112 + Math.sin(i * 1.9) * 45} r={2} color={c.ink} />)}</G>, label: ['ribosomes', 230, 70] as [string, number, number] },
  ];
  return (
    <G>
      {plant ? <Rect x={44} y={36} width={232} height={154} rx={14} fill="none" stroke={c.green} strokeWidth={6} opacity={appear(t, 0.2)} /> : null}
      {plant ? (
        <Rect x={50} y={42} width={220} height={142} rx={10} fill={c.green} opacity={0.12} stroke={c.accent} strokeWidth={2} />
      ) : (
        <Ellipse cx={160} cy={112} rx={115 + osc(t, 3) * 3} ry={75 + osc(t, 3, 1) * 3} fill={c.accent} opacity={0.12} stroke={c.accent} strokeWidth={2} />
      )}
      {plant ? <Rect x={180} y={60} width={70} height={100} rx={18} fill={c.water} opacity={0.6 * appear(t, 0.6)} /> : null}
      {plant ? <G opacity={appear(t, 1.1)}>{[[90, 60], [80, 160], [235, 175]].map(([x, y], i) => <Ellipse key={i} cx={x} cy={y} rx={14} ry={8} fill={c.green} />)}</G> : null}
      {parts.map((p) => <G key={p.label[0]} opacity={appear(t, p.d)}>{p.el}</G>)}
      {parts.map((p) => (
        <Label key={`l${p.label[0]}`} x={p.label[1]} y={p.label[2]} c={c} size={10} weight="700" opacity={appear(t, p.d + 0.3)}>{p.label[0]}</Label>
      ))}
      <Label x={W / 2} y={24} c={c} size={12} weight="700">{plant ? 'Plant cell: + wall, chloroplasts, vacuole' : 'Animal cell'}</Label>
      {plant ? <Label x={215} y={114} c={c} size={10} weight="700" opacity={appear(t, 0.8)}>vacuole</Label> : null}
      <Label x={W / 2} y={208} c={c} size={10} color={c.muted}>membrane controls what gets in and out</Label>
    </G>
  );
}

// ───────────────────────── Photosynthesis ─────────────────────────
export function Photosynthesis({ t, c }: WidgetProps) {
  const leaf = 'M80,120 C110,50 220,50 250,120 C220,190 110,190 80,120 Z';
  const flow = (from: Pt, to: Pt, label: string, color: string, phase: number, lx: number, ly: number) => {
    const k = loop(t, 2.4, phase);
    return (
      <G>
        <Dot x={lerp(from[0], to[0], k)} y={lerp(from[1], to[1], k)} r={5} color={color} opacity={1 - Math.abs(k - 0.5)} />
        <Label x={lx} y={ly} c={c} size={12} weight="700" color={color}>{label}</Label>
      </G>
    );
  };
  return (
    <G>
      <Circle cx={36} cy={34} r={16 + osc(t, 2) * 2} fill={c.amber} />
      {[0, 1, 2].map((i) => (
        <Line key={i} x1={55 + i * 8} y1={48 + i * 2} x2={lerp(55, 150, loop(t, 1.2, i * 0.4))} y2={lerp(48, 110, loop(t, 1.2, i * 0.4))} stroke={c.amber} strokeWidth={2} opacity={0.7} />
      ))}
      <Path d={leaf} fill={c.green} opacity={0.85} />
      <Line x1={80} y1={120} x2={250} y2={120} stroke={c.paper} strokeWidth={2} opacity={0.6} />
      <Line x1={165} y1={160} x2={165} y2={215} stroke={c.green} strokeWidth={6} />
      {flow([20, 150], [120, 125], 'CO₂ in', c.muted, 0, 34, 176)}
      {flow([165, 210], [165, 140], 'H₂O from roots', c.waterDeep, 0.8, 225, 205)}
      {flow([230, 110], [305, 60], 'O₂ out', c.blue, 1.4, 292, 40)}
      <Polygon points="165,96 175,102 175,114 165,120 155,114 155,102" fill={c.paper} opacity={0.4 + osc(t, 2) * 0.6} />
      <Label x={165} y={140} c={c} size={10} weight="700" color={c.paper}>glucose</Label>
      <Label x={W / 2} y={214} c={c} size={10} color={c.muted} opacity={0}>.</Label>
    </G>
  );
}

// ───────────────────────── Heart ─────────────────────────
export function Heart({ t, c }: WidgetProps) {
  const beat = 1 + Math.max(0, Math.sin(t * Math.PI * 2 * 1.1)) * 0.04;
  // circuit: body → RA → RV → lungs → LA → LV → body
  // body → RA → RV → pulmonary artery → lungs → LA → LV → aorta → body
  const path: Pt[] = [[40, 200], [40, 94], [106, 94], [106, 146], [150, 146], [150, 40], [170, 40], [170, 94], [216, 94], [216, 150], [280, 150], [280, 200], [40, 200]];
  const seg: number[] = [0];
  for (let j = 1; j < path.length; j++) seg.push(seg[j - 1] + Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]));
  const total = seg[seg.length - 1];
  const kLungs = (seg[5] + seg[6]) / 2 / total; // middle of the lungs
  const kBody = (seg[11] + seg[12]) / 2 / total; // middle of the body
  const dots = Array.from({ length: 18 }, (_, i) => {
    const k = (t * 0.1 + i / 18) % 1;
    const [x, y] = along(path, k);
    const oxygenated = k > kLungs && k < kBody;
    return <Dot key={i} x={x} y={y} r={4} color={oxygenated ? c.red : c.blue} />;
  });
  const chamber = (x: number, y: number, w: number, h: number, label: string, col: string) => (
    <G>
      <Rect x={x + (w - w * beat) / 2} y={y + (h - h * beat) / 2} width={w * beat} height={h * beat} rx={12} fill={col} opacity={0.25} stroke={col} strokeWidth={2} />
      <Label x={x + w / 2} y={y + 13} c={c} size={9} weight="700">{label}</Label>
    </G>
  );
  return (
    <G>
      <Path d={polyPath(path)} stroke={c.faint} strokeWidth={8} fill="none" strokeLinejoin="round" />
      {chamber(78, 72, 56, 44, 'R atrium', c.blue)}
      {chamber(78, 122, 56, 48, 'R ventricle', c.blue)}
      {chamber(188, 72, 56, 44, 'L atrium', c.red)}
      {chamber(188, 122, 56, 54, 'L ventricle', c.red)}
      {dots}
      <Ellipse cx={160} cy={34} rx={40} ry={14} fill={c.rose} opacity={0.35} />
      <Label x={160} y={38} c={c} size={11} weight="700">lungs</Label>
      <Label x={160} y={212} c={c} size={11} weight="700">body</Label>
      <Label x={20} y={150} c={c} size={9} color={c.blue} anchor="start">O₂-poor</Label>
      <Label x={300} y={150} c={c} size={9} color={c.red} anchor="end">O₂-rich</Label>
    </G>
  );
}

// ───────────────────────── Lungs ─────────────────────────
export function Lungs({ t, step, c }: WidgetProps) {
  if (step >= 1) {
    // alveolus gas exchange
    const o2 = Array.from({ length: 5 }, (_, i) => {
      const k = loop(t, 2.5, i * 0.5);
      return <Dot key={`o${i}`} x={lerp(120, 200, k)} y={70 + i * 18} r={4} color={c.red} />;
    });
    const co2 = Array.from({ length: 4 }, (_, i) => {
      const k = loop(t, 2.5, i * 0.6 + 0.3);
      return <Dot key={`c${i}`} x={lerp(200, 120, k)} y={80 + i * 20} r={4} color={c.muted} />;
    });
    return (
      <G>
        <Circle cx={95} cy={112} r={70} fill={c.water} opacity={0.4} stroke={c.waterDeep} strokeWidth={2} />
        <Label x={80} y={112} c={c} size={11} weight="700">air sac</Label>
        <Rect x={175} y={40} width={60} height={150} rx={30} fill={c.rose} opacity={0.35} stroke={c.red} strokeWidth={2} />
        <Label x={205} y={205} c={c} size={11} weight="700">capillary</Label>
        {o2}
        {co2}
        <Label x={270} y={80} c={c} size={11} weight="700" color={c.red} anchor="start">O₂ →</Label>
        <Label x={270} y={140} c={c} size={11} weight="700" color={c.muted} anchor="start">← CO₂</Label>
        <Label x={W / 2} y={22} c={c} size={12} weight="700">Diffusion across a wall thinner than a micrometre</Label>
      </G>
    );
  }
  const k = osc(t, 4);
  const lung = (cx: number, flip: number) => (
    <Ellipse cx={cx} cy={112} rx={28 + k * 7} ry={44 + k * 9} fill={c.rose} opacity={0.7} transform={`rotate(${flip * 8} ${cx} 110)`} />
  );
  const dy = k * 18;
  return (
    <G>
      <Path d="M70,30 Q160,10 250,30 L262,190 Q160,210 58,190 Z" fill="none" stroke={c.faint} strokeWidth={3} />
      <Line x1={160} y1={20} x2={160} y2={70} stroke={c.muted} strokeWidth={8} />
      {lung(118, -1)}
      {lung(202, 1)}
      <Path d={`M62,${178 + dy * 0.2} Q160,${140 + dy} 258,${178 + dy * 0.2}`} stroke={c.accent} strokeWidth={5} fill="none" />
      <Label x={160} y={200} c={c} size={10} weight="700" color={c.accent}>diaphragm</Label>
      <Arrow x1={160} y1={k > 0.5 ? 2 : 30} x2={160} y2={k > 0.5 ? 30 : 2} color={c.blue} opacity={Math.abs(k - 0.5) * 2} />
      <Label x={312} y={22} c={c} size={11} weight="700" anchor="end">{k > 0.5 ? 'breathing in' : 'breathing out'}</Label>
      <Label x={312} y={38} c={c} size={10} color={c.muted} anchor="end">{k > 0.5 ? 'volume ↑ pressure ↓' : 'volume ↓ pressure ↑'}</Label>
    </G>
  );
}

// ───────────────────────── Lever (forearm) ─────────────────────────
export function Lever({ t, step, c }: WidgetProps) {
  const ang = -0.35 * osc(t, 3);
  const elbow: Pt = [70, 150];
  const L = 190, ins = 27;
  const hand: Pt = [elbow[0] + Math.cos(ang) * L, elbow[1] + Math.sin(ang) * L];
  const att: Pt = [elbow[0] + Math.cos(ang) * ins, elbow[1] + Math.sin(ang) * ins];
  return (
    <G>
      <Line x1={elbow[0]} y1={elbow[1]} x2={elbow[0] - 10} y2={40} stroke={c.metal} strokeWidth={14} strokeLinecap="round" />
      <Path d={`M${elbow[0] - 6},60 Q${elbow[0] + 24},${(60 + att[1]) / 2} ${att[0]},${att[1]}`} stroke={c.red} strokeWidth={10} fill="none" opacity={0.8} />
      <Line x1={elbow[0]} y1={elbow[1]} x2={hand[0]} y2={hand[1]} stroke={c.metal} strokeWidth={12} strokeLinecap="round" />
      <Circle cx={elbow[0]} cy={elbow[1]} r={8} fill={c.ink} />
      <Line x1={hand[0]} y1={hand[1]} x2={hand[0]} y2={hand[1] + 20} stroke={c.ink} />
      <Rect x={hand[0] - 14} y={hand[1] + 20} width={28} height={22} rx={4} fill={c.ink} />
      <Label x={hand[0]} y={hand[1] + 35} c={c} size={9} color={c.paper}>50 N</Label>
      <Arrow x1={att[0] + 8} y1={att[1] + 34} x2={att[0] + 8} y2={att[1] - 34} color={c.red} width={4} />
      <Label x={att[0] + 16} y={att[1] - 20} c={c} size={11} weight="700" anchor="start" color={c.red}>biceps 350 N</Label>
      <Label x={elbow[0]} y={elbow[1] + 24} c={c} size={10}>pivot</Label>
      <Label x={(elbow[0] + att[0]) / 2} y={elbow[1] + 44} c={c} size={10} color={c.muted}>5 cm</Label>
      <Label x={(elbow[0] + hand[0]) / 2 + 30} y={elbow[1] + 44} c={c} size={10} color={c.muted}>35 cm</Label>
      {step >= 1 ? (
        <G opacity={appear(t, 0.5)}>
          <Rect x={150} y={16} width={160} height={46} rx={10} fill={c.paper} stroke={c.accent} />
          <Label x={230} y={34} c={c} size={11} weight="700">F × 5 = 50 × 35</Label>
          <Label x={230} y={52} c={c} size={11} weight="700" color={c.accent}>F = 350 N, 7× the load</Label>
        </G>
      ) : null}
    </G>
  );
}

// ───────────────────────── Eye ─────────────────────────
export function Eye({ t, step, c }: WidgetProps) {
  const myopic = step >= 1;
  const corrected = step >= 2;
  const cx = myopic ? 185 : 175;
  const rx = myopic ? 85 : 70;
  const retinaX = cx + rx - 4;
  const lensX = cx - rx + 22;
  const focusX = corrected ? retinaX : myopic ? retinaX - 34 : retinaX;
  const k = appear(t, 0.3, 1.4);
  const rays = [-26, 0, 26].map((dy, i) => {
    const startX = corrected ? 40 : 20;
    const midY = 112 + dy * (corrected ? 1.25 : 1);
    const pts: Pt[] = corrected
      ? [[20, 112 + dy], [62, 112 + dy], [lensX, midY], [focusX, 112]]
      : [[startX, 112 + dy], [lensX, 112 + dy], [focusX, 112]];
    if (!corrected && myopic) pts.push([retinaX, 112 - dy * 0.35]);
    const total = pts.length;
    const visible = pts.slice(0, Math.max(2, Math.ceil(k * total)));
    return <Path key={i} d={polyPath(visible)} stroke={c.amber} strokeWidth={2} fill="none" opacity={0.9} />;
  });
  return (
    <G>
      <Ellipse cx={cx} cy={112} rx={rx} ry={62} fill={c.paper} stroke={c.ink} strokeWidth={2} />
      <Path d={`M${retinaX - 10},64 Q${retinaX + 6},112 ${retinaX - 10},160`} stroke={c.rose} strokeWidth={5} fill="none" />
      <Label x={retinaX + 4} y={178} c={c} size={10} weight="700" color={c.rose}>retina</Label>
      <Ellipse cx={lensX} cy={112} rx={8} ry={24} fill={c.water} stroke={c.waterDeep} />
      <Label x={lensX} y={150} c={c} size={10}>lens</Label>
      <Path d={`M${cx - rx + 6},82 Q${cx - rx - 10},112 ${cx - rx + 6},142`} stroke={c.blue} strokeWidth={3} fill="none" />
      {corrected ? (
        <G>
          <Path d="M56,82 Q64,112 56,142 L70,142 Q62,112 70,82 Z" fill={c.water} stroke={c.waterDeep} />
          <Label x={63} y={160} c={c} size={10} weight="700" color={c.waterDeep}>concave lens</Label>
        </G>
      ) : null}
      {rays}
      <Dot x={focusX} y={112} r={4} color={c.red} opacity={k} />
      <Label x={W / 2} y={24} c={c} size={12} weight="700">
        {corrected ? 'A diverging lens moves the focus back onto the retina' : myopic ? 'Short sight: eyeball too long, focus falls short' : 'Cornea and lens focus light on the retina'}
      </Label>
    </G>
  );
}

// ───────────────────────── Neuron ─────────────────────────
export function Neuron({ t, step, c }: WidgetProps) {
  if (step >= 1) {
    const vesicles = Array.from({ length: 8 }, (_, i) => {
      const k = loop(t, 2, i * 0.25);
      return <Dot key={i} x={110 + (i % 4) * 14} y={lerp(100, 160, k)} r={3} color={c.violet} opacity={k < 0.9 ? 1 : 0} />;
    });
    return (
      <G>
        <Path d="M60,20 L60,90 Q60,110 100,110 L180,110 Q220,110 220,90 L220,20 Z" fill={c.accent} opacity={0.25} stroke={c.accent} strokeWidth={2} />
        <Label x={140} y={50} c={c} size={11} weight="700">axon terminal</Label>
        {vesicles}
        <Rect x={60} y={165} width={180} height={40} rx={10} fill={c.rose} opacity={0.25} stroke={c.rose} strokeWidth={2} />
        {[90, 130, 170, 210].map((x) => <Rect key={x} x={x - 6} y={161} width={12} height={8} rx={2} fill={c.rose} />)}
        <Label x={150} y={192} c={c} size={11} weight="700">next neuron (receptors)</Label>
        <Label x={265} y={140} c={c} size={10} color={c.muted} anchor="middle">synapse gap</Label>
      </G>
    );
  }
  const axon: Pt[] = [[95, 110], [140, 110], [190, 112], [240, 110], [290, 112]];
  const k = loop(t, 2);
  const [px, py] = along(axon, k);
  return (
    <G>
      {Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI * 0.55 + (i * Math.PI * 0.9) / 6;
        return <Line key={i} x1={70} y1={110} x2={70 + Math.cos(a) * 55} y2={110 + Math.sin(a) * 55} stroke={c.accent} strokeWidth={3} />;
      })}
      <Circle cx={70} cy={110} r={22} fill={c.accent} />
      <Label x={70} y={114} c={c} size={9} color={c.paper} weight="700">cell body</Label>
      <Path d={polyPath(axon)} stroke={c.accent} strokeWidth={4} fill="none" />
      {[120, 165, 210, 255].map((x) => <Rect key={x} x={x - 14} y={104} width={28} height={13} rx={6} fill={c.amber} opacity={0.8} />)}
      {[-1, 0, 1].map((d) => <Line key={d} x1={290} y1={112} x2={308} y2={112 + d * 16} stroke={c.accent} strokeWidth={3} />)}
      <Circle cx={px} cy={py} r={9} fill={c.fire} opacity={0.9} />
      <Label x={190} y={92} c={c} size={10} color={c.amber} weight="700">myelin speeds the signal</Label>
      <Label x={W / 2} y={190} c={c} size={12} weight="700">An electrical pulse races down the axon</Label>
      <Label x={W / 2} y={208} c={c} size={10} color={c.muted}>up to ~100 m/s in insulated nerves</Label>
    </G>
  );
}
