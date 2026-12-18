import React from 'react';
import { G, Rect, Circle, Line, Path, Ellipse, Polygon } from 'react-native-svg';
import { Arrow, Dot, Label, W, H, appear, clamp01, lerp, loop, num, osc, str, polyPath, type WidgetProps } from './kit';

type Pt = [number, number];

// ───────────────────────── Balance scale (fake coin) ─────────────────────────
export function Balance({ t, c }: WidgetProps) {
  const T = t % 8;
  const second = T > 4;
  const tilt = second ? 0 : appear(T, 1, 0.8) * 10; // degrees; right side (lighter) rises
  const a = (tilt * Math.PI) / 180;
  const cx = 160, cy = 70, L = 100;
  const lx = cx - Math.cos(a) * L, ly = cy + Math.sin(a) * L;
  const rx = cx + Math.cos(a) * L, ry = cy - Math.sin(a) * L;
  const coins = (x: number, y: number, n: number, col: string) => Array.from({ length: n }, (_, i) => <Circle key={i} cx={x - (n - 1) * 9 + i * 18} cy={y - 8} r={8} fill={col} stroke={c.ink} strokeWidth={0.8} />);
  return (
    <G>
      <Line x1={cx} y1={cy} x2={cx} y2={190} stroke={c.metal} strokeWidth={6} />
      <Rect x={cx - 40} y={186} width={80} height={10} rx={4} fill={c.metal} />
      <Line x1={lx} y1={ly} x2={rx} y2={ry} stroke={c.ink} strokeWidth={4} />
      <Polygon points={`${cx - 8},${cy + 8} ${cx + 8},${cy + 8} ${cx},${cy - 4}`} fill={c.ink} />
      {[[lx, ly], [rx, ry]].map(([x, y], i) => (
        <G key={i}>
          <Line x1={x} y1={y} x2={x - 26} y2={y + 40} stroke={c.muted} />
          <Line x1={x} y1={y} x2={x + 26} y2={y + 40} stroke={c.muted} />
          <Path d={`M${x - 34},${y + 40} Q${x},${y + 56} ${x + 34},${y + 40} Z`} fill={c.faint} stroke={c.muted} />
        </G>
      ))}
      {second ? (
        <G>
          {coins(lx, ly + 42, 1, c.amber)}
          {coins(rx, ry + 42, 1, c.amber)}
          <Circle cx={160} cy={212} r={8} fill={c.rose} />
          <Label x={W / 2} y={22} c={c} size={12} weight="700">Weighing 2: 1 vs 1 → balanced</Label>
          <Label x={W / 2} y={40} c={c} size={11} color={c.rose} weight="700" opacity={appear(T, 5.2)}>so the coin left over is the fake!</Label>
        </G>
      ) : (
        <G>
          {coins(lx, ly + 42, 3, c.amber)}
          {coins(rx, ry + 42, 3, c.amber)}
          {coins(160, 218, 3, c.faint)}
          <Label x={W / 2} y={22} c={c} size={12} weight="700">Weighing 1: 3 vs 3</Label>
          <Label x={W / 2} y={40} c={c} size={11} color={c.rose} weight="700" opacity={appear(T, 2)}>right side rises → the fake is among those 3</Label>
        </G>
      )}
    </G>
  );
}

// ───────────────────────── Seating puzzle ─────────────────────────
export function Seating({ t, c }: WidgetProps) {
  const seats = ['Asha', 'Chen', 'Bilal', 'Devi', 'Eli'];
  const order = [0, 2, 1, 4, 3]; // clue order: Asha, Bilal, Chen, Eli, Devi
  const clues = ['Asha: left end', 'Bilal: middle', 'Chen: next to Asha', 'Eli: not next to Bilal', 'Devi: the last seat'];
  const step = Math.min(5, Math.floor(t / 1.1));
  return (
    <G>
      <Rect x={30} y={110} width={260} height={14} rx={6} fill={c.amber} opacity={0.8} />
      {seats.map((name, i) => {
        const x = 56 + i * 52;
        const shown = order.slice(0, step).includes(i);
        return (
          <G key={name}>
            <Label x={x} y={142} c={c} size={10} color={c.muted}>{String(i + 1)}</Label>
            <Circle cx={x} cy={88} r={16} fill={shown ? c.accent : c.faint} opacity={shown ? 1 : 0.5} />
            <Label x={x} y={92} c={c} size={10} weight="700" color={shown ? '#fff' : c.muted}>{shown ? name[0] : '?'}</Label>
            {shown ? <Label x={x} y={60} c={c} size={10} weight="700">{name}</Label> : null}
          </G>
        );
      })}
      {step >= 4 && step < 5 ? <Label x={56 + 3 * 52} y={60} c={c} size={14} weight="700" color={c.red}>✗ Eli</Label> : null}
      {Array.from({ length: 5 }, (_, i) => {
        const k = loop(t, 0.7, i * 0.13);
        return <Ellipse key={i} cx={160 + (i - 2) * 8} cy={200 - k * 26} rx={6 * (1 - k) + 2} ry={9 * (1 - k) + 2} fill={i % 2 ? c.fire : c.amber} opacity={1 - k} />;
      })}
      <Label x={W / 2} y={24} c={c} size={12} weight="700" color={c.accent}>{step > 0 ? clues[step - 1] : 'Place one clue at a time'}</Label>
    </G>
  );
}

// ───────────────────────── Floating needle compass ─────────────────────────
export function Compass({ t, c }: WidgetProps) {
  const ang = 70 * Math.exp(-t / 1.6) * Math.cos(t * 2.6); // degrees from north, damped
  const a = (ang * Math.PI) / 180;
  const cx = 160, cy = 120, L = 50;
  const nx = cx + Math.sin(a) * L, ny = cy - Math.cos(a) * L;
  const sx = cx - Math.sin(a) * L, sy = cy + Math.cos(a) * L;
  return (
    <G>
      <Ellipse cx={cx} cy={cy} rx={110} ry={86} fill={c.water} opacity={0.6} stroke={c.waterDeep} strokeWidth={2} />
      <Ellipse cx={cx} cy={cy} rx={30} ry={18} fill={c.green} opacity={0.85} transform={`rotate(${ang} ${cx} ${cy})`} />
      <Line x1={sx} y1={sy} x2={cx} y2={cy} stroke={c.metal} strokeWidth={3} />
      <Line x1={cx} y1={cy} x2={nx} y2={ny} stroke={c.red} strokeWidth={3} />
      <Circle cx={nx} cy={ny} r={3} fill={c.red} />
      <Label x={cx} y={22} c={c} size={14} weight="700" color={c.red}>N</Label>
      <Label x={cx} y={218} c={c} size={11} color={c.muted}>S</Label>
      <Label x={W - 30} y={60} c={c} size={11} weight="700" anchor="end" opacity={appear(t, 3)}>settles along Earth’s</Label>
      <Label x={W - 30} y={76} c={c} size={11} weight="700" anchor="end" opacity={appear(t, 3)}>magnetic field</Label>
    </G>
  );
}

// ───────────────────────── Ratio bar model ─────────────────────────
export function RatioBars({ t, p, c }: WidgetProps) {
  const a = num(p.a, 2), b = num(p.b, 3), total = num(p.total, 1000);
  const n = a + b, part = total / n;
  const bw = Math.min(46, 260 / n);
  const x0 = W / 2 - (n * bw) / 2;
  return (
    <G>
      <Label x={W / 2} y={36} c={c} size={14} weight="700">{`Total ₹${total.toLocaleString('en-IN')} in the ratio ${a} : ${b}`}</Label>
      {Array.from({ length: n }, (_, i) => {
        const k = appear(t, 0.3 + i * 0.25, 0.4);
        const mine = i < a;
        return (
          <G key={i} opacity={k}>
            <Rect x={x0 + i * bw} y={80} width={bw - 4} height={46} rx={6} fill={mine ? c.blue : c.amber} />
            <Label x={x0 + i * bw + bw / 2 - 2} y={108} c={c} size={10} weight="700" color="#fff" opacity={appear(t, 0.6 + n * 0.25)}>{`₹${Math.round(part)}`}</Label>
          </G>
        );
      })}
      <G opacity={appear(t, 1 + n * 0.25)}>
        <Label x={W / 2} y={152} c={c} size={12} color={c.muted}>{`1 part = ${total} ÷ ${n} = ₹${Math.round(part * 100) / 100}`}</Label>
        <Label x={90} y={188} c={c} size={13} weight="700" color={c.blue}>{`${a} parts = ₹${Math.round(a * part)}`}</Label>
        <Label x={230} y={188} c={c} size={13} weight="700" color={c.amber}>{`${b} parts = ₹${Math.round(b * part)}`}</Label>
      </G>
    </G>
  );
}

// ───────────────────────── Profit, loss, discount ─────────────────────────
export function Profit({ t, step, p, c }: WidgetProps) {
  const bar = (x: number, v: number, max: number, label: string, col: string, d: number) => {
    const h = (v / max) * 130 * appear(t, d, 0.6);
    return (
      <G opacity={appear(t, d, 0.3)}>
        <Rect x={x} y={190 - h} width={60} height={h} rx={6} fill={col} />
        <Label x={x + 30} y={182 - h} c={c} size={13} weight="700">{`₹${Math.round(v)}`}</Label>
        <Label x={x + 30} y={208} c={c} size={11} color={c.muted}>{label}</Label>
      </G>
    );
  };
  if (step >= 1) {
    const mp = num(p.mp, 1500), d = num(p.d, 20), cp = num(p.cp, 1000);
    const sp = mp * (1 - d / 100);
    const prof = ((sp - cp) / cp) * 100;
    return (
      <G>
        {bar(30, cp, mp, 'cost price', c.metal, 0.2)}
        {bar(130, mp, mp, 'marked price', c.blue, 0.8)}
        {bar(230, sp, mp, `after ${d}% off`, c.green, 1.6)}
        <Arrow x1={192} y1={50} x2={226} y2={70} color={c.rose} opacity={appear(t, 1.8)} />
        <Label x={W / 2} y={24} c={c} size={12} weight="700" opacity={appear(t, 2.4)} color={prof >= 0 ? c.green : c.red}>
          {`Profit = ${Math.round(sp - cp)} on ${cp} = ${Math.round(prof * 10) / 10}%  (always on cost price)`}
        </Label>
      </G>
    );
  }
  const cp = num(p.cp, 800), pr = num(p.p, 25);
  const sp = cp * (1 + pr / 100);
  return (
    <G>
      {bar(70, cp, Math.max(cp, sp), 'cost price (CP)', c.metal, 0.2)}
      {bar(190, sp, Math.max(cp, sp), 'selling price (SP)', pr >= 0 ? c.green : c.red, 0.9)}
      <Label x={W / 2} y={24} c={c} size={13} weight="700" opacity={appear(t, 1.7)} color={pr >= 0 ? c.green : c.red}>
        {`${pr >= 0 ? 'Profit' : 'Loss'} ${Math.abs(pr)}% of CP = ₹${Math.abs(Math.round(sp - cp))}`}
      </Label>
    </G>
  );
}

// ───────────────────────── Time & work tank ─────────────────────────
export function WorkTank({ t, step, p, c }: WidgetProps) {
  const a = num(p.a, 10), b = num(p.b, 15);
  const leak = step >= 1;
  const rate = leak ? 1 / a - 1 / b : 1 / a + 1 / b;
  const days = 1 / rate;
  const k = clamp01(t / 3.4);
  const day = Math.min(days, k * days);
  return (
    <G>
      <Rect x={110} y={50} width={100} height={140} rx={6} fill="none" stroke={c.ink} strokeWidth={2} />
      <Rect x={112} y={188 - 136 * k} width={96} height={136 * k} fill={c.water} />
      <Path d="M60,40 L120,40 L120,56" stroke={c.blue} strokeWidth={6} fill="none" />
      <Label x={60} y={30} c={c} size={11} weight="700" anchor="start" color={c.blue}>{leak ? `fills in ${a} h` : `A: ${a} days`}</Label>
      {!leak ? (
        <G>
          <Path d="M260,40 L200,40 L200,56" stroke={c.green} strokeWidth={6} fill="none" />
          <Label x={260} y={30} c={c} size={11} weight="700" anchor="end" color={c.green}>{`B: ${b} days`}</Label>
        </G>
      ) : (
        <G>
          <Path d="M208,176 L250,176 L250,200" stroke={c.red} strokeWidth={6} fill="none" />
          <Label x={256} y={170} c={c} size={11} weight="700" anchor="start" color={c.red}>{`leak: ${b} h`}</Label>
          {Array.from({ length: 3 }, (_, i) => <Dot key={i} x={250} y={200 + loop(t, 0.6, i * 0.2) * 18} r={2.5} color={c.water} />)}
        </G>
      )}
      {Array.from({ length: 4 }, (_, i) => k < 1 ? <Dot key={i} x={120} y={58 + loop(t, 0.5, i * 0.12) * (130 - 136 * k)} r={2.5} color={c.blue} /> : null)}
      <Label x={160} y={120} c={c} size={14} weight="700">{`${Math.round(day * 10) / 10} ${leak ? 'h' : 'days'}`}</Label>
      <Label x={W / 2} y={214} c={c} size={11} weight="700" color={c.accent} opacity={appear(t, 3.5)}>
        {leak ? `1/${a} − 1/${b} per hour → ${Math.round(days * 100) / 100} h` : `1/${a} + 1/${b} per day → ab/(a+b) = ${Math.round(days * 100) / 100} days`}
      </Label>
    </G>
  );
}

// ───────────────────────── Mixtures & alligation ─────────────────────────
export function Mixture({ t, step, p, c }: WidgetProps) {
  const c1 = num(p.c1, 40), c2 = num(p.c2, 70), m = num(p.m, 50);
  const x = c2 - m, y = m - c1;
  if (step >= 1) {
    const k = appear(t, 0.3, 1.5);
    return (
      <G>
        <Label x={80} y={40} c={c} size={18} weight="700" color={c.blue}>{`₹${c1}`}</Label>
        <Label x={240} y={40} c={c} size={18} weight="700" color={c.amber}>{`₹${c2}`}</Label>
        <Label x={160} y={110} c={c} size={18} weight="700">{`₹${m}`}</Label>
        <Label x={160} y={128} c={c} size={10} color={c.muted}>mean</Label>
        <Line x1={95} y1={50} x2={225} y2={170} stroke={c.rose} strokeWidth={2} opacity={k} />
        <Line x1={225} y1={50} x2={95} y2={170} stroke={c.rose} strokeWidth={2} opacity={k} />
        <Label x={80} y={190} c={c} size={16} weight="700" color={c.blue} opacity={appear(t, 1.5)}>{`${c2} − ${m} = ${x}`}</Label>
        <Label x={240} y={190} c={c} size={16} weight="700" color={c.amber} opacity={appear(t, 1.8)}>{`${m} − ${c1} = ${y}`}</Label>
        <Label x={W / 2} y={214} c={c} size={12} weight="700" opacity={appear(t, 2.4)}>{`cheap : dear = ${x} : ${y}`}</Label>
      </G>
    );
  }
  const pour = loop(t, 3);
  const level = clamp01(t / 3);
  const beaker = (bx: number, col: string, label: string, fill: number) => (
    <G>
      <Rect x={bx} y={70} width={56} height={80} rx={4} fill="none" stroke={c.ink} strokeWidth={2} />
      <Rect x={bx + 2} y={148 - 76 * fill} width={52} height={76 * fill} fill={col} opacity={0.8} />
      <Label x={bx + 28} y={168} c={c} size={11} weight="700">{label}</Label>
    </G>
  );
  return (
    <G>
      {beaker(30, c.blue, `₹${c1}/kg`, 1 - level * 0.6)}
      {beaker(234, c.amber, `₹${c2}/kg`, 1 - level * 0.4)}
      <Rect x={122} y={110} width={76} height={90} rx={4} fill="none" stroke={c.ink} strokeWidth={2} />
      <Rect x={124} y={198 - 86 * level} width={72} height={86 * level} fill={c.green} opacity={0.75} />
      {level < 1 ? <Dot x={lerp(80, 150, pour)} y={lerp(70, 120, pour)} r={4} color={c.blue} /> : null}
      {level < 1 ? <Dot x={lerp(240, 170, pour)} y={lerp(70, 120, pour)} r={4} color={c.amber} /> : null}
      <Label x={160} y={214} c={c} size={12} weight="700">{`mixture worth ₹${m}/kg`}</Label>
      <Label x={W / 2} y={30} c={c} size={11} color={c.muted}>more of the cheap one, because ₹{m} is closer to ₹{c1}</Label>
    </G>
  );
}

// ───────────────────────── Circle theorems ─────────────────────────
export function CircleTheorem({ t, step, c }: WidgetProps) {
  const cx = 115, cy = 115, R = 80;
  const pt = (deg: number): Pt => [cx + R * Math.cos((deg * Math.PI) / 180), cy + R * Math.sin((deg * Math.PI) / 180)];
  if (step >= 2) {
    const T = pt(-60);
    const dir: Pt = [Math.cos((30 * Math.PI) / 180), Math.sin((30 * Math.PI) / 180)];
    return (
      <G>
        <Circle cx={cx} cy={cy} r={R} stroke={c.ink} strokeWidth={2} fill="none" />
        <Line x1={cx} y1={cy} x2={T[0]} y2={T[1]} stroke={c.blue} strokeWidth={2.5} />
        <Line x1={T[0] - dir[0] * 90} y1={T[1] - dir[1] * 90} x2={T[0] + dir[0] * 90} y2={T[1] + dir[1] * 90} stroke={c.rose} strokeWidth={2.5} />
        <Rect x={T[0] - 4} y={T[1]} width={10} height={10} fill="none" stroke={c.ink} transform={`rotate(${30} ${T[0]} ${T[1]})`} />
        <Dot x={cx} y={cy} r={4} color={c.ink} />
        <Label x={W - 20} y={200} c={c} size={12} weight="700" anchor="end">Tangent ⟂ radius: 90°</Label>
      </G>
    );
  }
  const semi = step === 1;
  const A = semi ? pt(180) : pt(150), B = semi ? pt(0) : pt(30);
  const pdeg = lerp(200, 340, osc(t, 5));
  const P = pt(pdeg);
  const ang = (u: Pt, v: Pt, w: Pt) => {
    const a1 = Math.atan2(u[1] - v[1], u[0] - v[0]), a2 = Math.atan2(w[1] - v[1], w[0] - v[0]);
    let d = Math.abs(a1 - a2);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return Math.round((d * 180) / Math.PI);
  };
  const atP = ang(A, P, B);
  const atO = ang(A, [cx, cy], B);
  return (
    <G>
      <Circle cx={cx} cy={cy} r={R} stroke={c.ink} strokeWidth={2} fill="none" />
      <Line x1={A[0]} y1={A[1]} x2={P[0]} y2={P[1]} stroke={c.amber} strokeWidth={2.5} />
      <Line x1={B[0]} y1={B[1]} x2={P[0]} y2={P[1]} stroke={c.amber} strokeWidth={2.5} />
      {!semi ? (
        <G>
          <Line x1={A[0]} y1={A[1]} x2={cx} y2={cy} stroke={c.blue} strokeWidth={2.5} />
          <Line x1={B[0]} y1={B[1]} x2={cx} y2={cy} stroke={c.blue} strokeWidth={2.5} />
        </G>
      ) : (
        <Line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke={c.blue} strokeWidth={2.5} />
      )}
      <Dot x={P[0]} y={P[1]} r={5} color={c.amber} />
      <Dot x={cx} y={cy} r={4} color={c.ink} />
      <Label x={262} y={70} c={c} size={13} weight="700" color={c.amber}>{`at P: ${atP}°`}</Label>
      {!semi ? <Label x={262} y={96} c={c} size={13} weight="700" color={c.blue}>{`at centre: ${atO}°`}</Label> : null}
      <Label x={262} y={130} c={c} size={11} weight="700">{semi ? 'angle in a' : 'centre angle'}</Label>
      <Label x={262} y={146} c={c} size={11} weight="700">{semi ? 'semicircle = 90°' : '= 2 × angle at P'}</Label>
      <Label x={262} y={174} c={c} size={10} color={c.muted}>P moves; the</Label>
      <Label x={262} y={188} c={c} size={10} color={c.muted}>angle stays put</Label>
    </G>
  );
}

// ───────────────────────── Mensuration ─────────────────────────
export function Mensuration({ t, step, c }: WidgetProps) {
  if (step === 0) {
    const cells = [];
    const k = Math.min(24, Math.floor(t * 10));
    for (let i = 0; i < 24; i++) {
      const r = Math.floor(i / 6), col = i % 6;
      cells.push(<Rect key={i} x={60 + col * 26} y={50 + r * 26} width={24} height={24} rx={3} fill={i < k ? c.accent : c.faint} />);
    }
    return (
      <G>
        {cells}
        <Label x={138} y={172} c={c} size={11} color={c.muted}>6 cm</Label>
        <Label x={46} y={106} c={c} size={11} color={c.muted} anchor="end">4 cm</Label>
        <Label x={262} y={100} c={c} size={16} weight="700">{`${k} cm²`}</Label>
        <Label x={262} y={124} c={c} size={11} color={c.muted}>area = l × b</Label>
        <Label x={W / 2} y={206} c={c} size={12} weight="700">Area counts unit squares</Label>
      </G>
    );
  }
  if (step === 1) {
    // circle → slices → near-rectangle (cross-fade and slide)
    const n = 12, R = 50;
    const k = appear(t, 0.6, 1.8);
    const cx = 80, cy = 110;
    const sArc = (2 * Math.PI * R) / n;
    const x0 = 150 + (1 - k) * 40;
    const circle = Array.from({ length: n }, (_, i) => {
      const a0 = (i * 2 * Math.PI) / n, a1 = ((i + 1) * 2 * Math.PI) / n;
      return <Path key={`c${i}`} d={`M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 0 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`} fill={i % 2 ? c.accent : c.blue} opacity={0.85} />;
    });
    const strip = Array.from({ length: n }, (_, i) => {
      const j = Math.floor(i / 2);
      if (i % 2 === 0) {
        const ax = x0 + j * sArc + sArc / 2;
        return <Path key={`s${i}`} d={`M${ax},85 L${x0 + j * sArc},133 A${R},${R} 0 0 0 ${x0 + (j + 1) * sArc},133 Z`} fill={c.blue} opacity={0.85 * k} />;
      }
      const bx = x0 + (j + 1) * sArc;
      return <Path key={`s${i}`} d={`M${bx},135 L${bx + sArc / 2},87 A${R},${R} 0 0 0 ${bx - sArc / 2},87 Z`} fill={c.accent} opacity={0.85 * k} />;
    });
    return (
      <G>
        {circle}
        {strip}
        <Label x={x0 + 3 * sArc} y={78} c={c} size={10} color={c.muted} opacity={k}>half the circumference = πr</Label>
        <Label x={x0 - 8} y={112} c={c} size={10} color={c.muted} anchor="end" opacity={k}>r</Label>
        <Label x={W / 2} y={190} c={c} size={12} weight="700" opacity={appear(t, 2.4)}>≈ rectangle: πr × r = πr²</Label>
        <Label x={W / 2} y={24} c={c} size={12} weight="700">Cut a circle into slices and rearrange them…</Label>
      </G>
    );
  }
  // cylinder: base × height
  const fill = clamp01(t / 3);
  return (
    <G>
      <Ellipse cx={110} cy={180} rx={60} ry={16} fill={c.water} stroke={c.ink} strokeWidth={2} />
      <Rect x={50} y={180 - 120 * fill} width={120} height={120 * fill} fill={c.water} opacity={0.8} />
      <Ellipse cx={110} cy={180 - 120 * fill} rx={60} ry={16} fill={c.waterDeep} opacity={0.6} />
      <Line x1={50} y1={60} x2={50} y2={180} stroke={c.ink} strokeWidth={2} />
      <Line x1={170} y1={60} x2={170} y2={180} stroke={c.ink} strokeWidth={2} />
      <Ellipse cx={110} cy={60} rx={60} ry={16} fill="none" stroke={c.ink} strokeWidth={2} />
      <Label x={250} y={80} c={c} size={14} weight="700">V = πr²h</Label>
      <Label x={250} y={104} c={c} size={11} color={c.muted}>base area × height</Label>
      <Label x={250} y={140} c={c} size={14} weight="700" color={c.accent}>CSA = 2πrh</Label>
      <Label x={250} y={164} c={c} size={11} color={c.muted}>unrolls to a rectangle</Label>
    </G>
  );
}

// ───────────────────────── Coding wheel ─────────────────────────
export function CodeWheel({ t, p, c }: WidgetProps) {
  const word = str(p.word, 'STONE');
  const k = num(p.k, 2);
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const slide = appear(t, 0.3, 1.2);
  const cw = 11.5;
  const x0 = 10;
  const encoded = word.split('').map((ch) => alpha[(alpha.indexOf(ch) + k + 26) % 26]);
  const active = Math.min(word.length, Math.max(0, Math.floor((t - 1.8) / 0.6) + 1));
  return (
    <G>
      {alpha.map((ch, i) => {
        const hit = word.slice(0, active).includes(ch);
        return <Label key={`a${ch}`} x={x0 + i * cw + cw / 2} y={60} c={c} size={10} weight={hit ? '700' : '400'} color={hit ? c.blue : c.ink}>{ch}</Label>;
      })}
      {alpha.map((ch, i) => {
        const target = (i + k + 26) % 26;
        const hit = encoded.slice(0, active).includes(alpha[target]);
        return (
          <Label key={`b${ch}`} x={x0 + i * cw + cw / 2} y={86} c={c} size={10} weight={hit ? '700' : '400'} color={hit ? c.rose : c.muted}>
            {alpha[(i + Math.round(k * slide) + 26) % 26]}
          </Label>
        );
      })}
      <Label x={W / 2} y={30} c={c} size={12} weight="700">{`Shift every letter ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'}`}</Label>
      {word.split('').map((ch, i) => {
        const x = W / 2 - (word.length - 1) * 22 + i * 44;
        const show = i < active;
        return (
          <G key={i}>
            <Label x={x} y={138} c={c} size={20} weight="700" color={c.blue}>{ch}</Label>
            <Arrow x1={x} y1={146} x2={x} y2={168} color={c.muted} width={1.5} head={5} opacity={show ? 1 : 0.2} />
            <Label x={x} y={194} c={c} size={20} weight="700" color={c.rose} opacity={show ? 1 : 0.15}>{encoded[i]}</Label>
          </G>
        );
      })}
    </G>
  );
}

// ───────────────────────── Family tree ─────────────────────────
export function FamilyTree({ t, step, c }: WidgetProps) {
  const nodes: Record<string, { x: number; y: number; label: string; f: boolean }> = {
    gf: { x: 110, y: 34, label: 'Grandpa', f: false }, gm: { x: 210, y: 34, label: 'Grandma', f: true },
    dad: { x: 90, y: 100, label: 'Father', f: false }, mom: { x: 30, y: 100, label: 'Mother', f: true },
    uncle: { x: 200, y: 100, label: 'Uncle', f: false }, aunt: { x: 285, y: 100, label: 'Aunt', f: true },
    you: { x: 60, y: 166, label: 'You', f: false }, sis: { x: 130, y: 166, label: 'Sister', f: true },
    cousin: { x: 245, y: 166, label: 'Cousin', f: false },
  };
  const paths: string[][] = [['you', 'dad', 'gf'], ['you', 'dad', 'gf', 'uncle'], ['you', 'dad', 'gf', 'uncle', 'cousin']];
  const path = paths[Math.min(step, 2)];
  const reveal = Math.min(path.length, 1 + Math.floor(t / 0.8));
  const captions = ["Your father's father = grandfather", "Your father's brother = uncle", "Your uncle's son = cousin"];
  const edges: [string, string][] = [['gf', 'dad'], ['gf', 'uncle'], ['dad', 'you'], ['dad', 'sis'], ['uncle', 'cousin']];
  const marriages: [string, string][] = [['gf', 'gm'], ['dad', 'mom'], ['uncle', 'aunt']];
  const on = (a: string, b: string) => {
    const i = path.indexOf(a), j = path.indexOf(b);
    return i >= 0 && j >= 0 && Math.abs(i - j) === 1 && Math.max(i, j) < reveal;
  };
  return (
    <G>
      {marriages.map(([a, b]) => <Line key={a + b} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke={c.faint} strokeWidth={2} strokeDasharray="4 3" />)}
      {edges.map(([a, b]) => (
        <Line key={a + b} x1={nodes[a].x} y1={nodes[a].y + 12} x2={nodes[b].x} y2={nodes[b].y - 12} stroke={on(a, b) || on(b, a) ? c.rose : c.faint} strokeWidth={on(a, b) || on(b, a) ? 3.5 : 2} />
      ))}
      {Object.entries(nodes).map(([id, n]) => {
        const lit = path.slice(0, reveal).includes(id);
        return (
          <G key={id}>
            <Circle cx={n.x} cy={n.y} r={13} fill={lit ? c.rose : n.f ? c.violet : c.blue} opacity={lit ? 1 : 0.5} />
            <Label x={n.x} y={n.y + 26} c={c} size={9} weight="700">{n.label}</Label>
          </G>
        );
      })}
      <Label x={W / 2} y={214} c={c} size={12} weight="700" color={c.rose} opacity={reveal >= path.length ? 1 : 0.3}>{captions[Math.min(step, 2)]}</Label>
    </G>
  );
}
