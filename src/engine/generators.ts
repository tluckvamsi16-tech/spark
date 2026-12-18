/**
 * Procedural aptitude questions for the Exam Hall.
 *
 * Every question is generated from random parameters and its answer is
 * COMPUTED, never typed in, so the bank is effectively unlimited and every
 * answer is correct by construction. Explanations show the working.
 * `tests/generators.test.ts` re-derives each answer independently.
 *
 * These are original practice questions, not official exam questions.
 */
import type { McqQuestion, NumericQuestion, Question } from '../content/types';
import { makeRng, squareEndingIn5, squareNearBase } from './mentalMath';

export type Rng = ReturnType<typeof makeRng>;
export type Section = 'quant' | 'reasoning';

export interface GenQuestion {
  question: Question;
  kind: string;
  topic: string;
  subjectId: string;
  /** Lesson that teaches this topic. */
  lessonId: string;
}

interface Generator {
  kind: string;
  topic: string;
  section: Section;
  subjectId: string;
  lessonId: string;
  difficulty: 1 | 2 | 3;
  make: (rng: Rng, id: string) => Question;
}

const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString('en-IN') : String(Math.round(n * 100) / 100));
const rupee = (n: number) => `₹${fmt(n)}`;

function numeric(id: string, prompt: string, answer: number, explanation: string, difficulty: 1 | 2 | 3, unit?: string, tolerance?: number): NumericQuestion {
  return { id, type: 'numeric', prompt, answer, explanation, difficulty, unit, tolerance };
}

/** Builds a 4-option MCQ from the correct value and plausible wrong values. */
export function mcq(id: string, prompt: string, correct: string, wrongs: string[], explanation: string, difficulty: 1 | 2 | 3, rng: Rng): McqQuestion {
  const unique = [...new Set(wrongs.filter((w) => w !== correct))].slice(0, 3);
  let extra = 1;
  while (unique.length < 3) unique.push(`${correct} (${extra++})`); // fallback; generators supply enough distractors
  const options = [correct, ...unique];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { id, type: 'mcq', prompt, options, answer: options.indexOf(correct), explanation, difficulty };
}

const MALE = ['Ravi', 'Arjun', 'Kabir', 'Dev', 'Omar', 'Vikram'];
const FEMALE = ['Asha', 'Meena', 'Isha', 'Nila', 'Tara', 'Zoya'];
const NAMES = [...MALE, ...FEMALE];
function names(rng: Rng, n: number): string[] {
  const pool = NAMES.slice();
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  return out;
}

// ───────────────────────────── Quant ─────────────────────────────
const GENERATORS: Generator[] = [
  {
    kind: 'percentOf', topic: 'Percentages', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-percentages', difficulty: 1,
    make: (rng, id) => {
      // [percentage, smallest whole number it divides evenly]
      const [p, unit] = rng.pick([[12.5, 8], [25, 4], [20, 5], [37.5, 8], [62.5, 8], [15, 20], [16, 25], [35, 20]] as const);
      const N = unit * rng.int(3, 30);
      const ans = (p * N) / 100;
      return numeric(id, `What is ${p}% of ${fmt(N)}?`, ans, `${p}% of ${fmt(N)} = ${fmt(N)} × ${p} ÷ 100 = ${fmt(ans)}.`, 1);
    },
  },
  {
    kind: 'percentChange', topic: 'Percentages', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-percentages', difficulty: 1,
    make: (rng, id) => {
      const old = rng.pick([200, 400, 500, 800, 1000, 1200, 1600, 2000]);
      const p = rng.pick([5, 10, 12.5, 15, 20, 25, 30, 40]);
      const up = rng.next() > 0.5;
      const nw = old * (1 + ((up ? 1 : -1) * p) / 100);
      return numeric(id, `A price changes from ${rupee(old)} to ${rupee(nw)}. What is the percentage ${up ? 'increase' : 'decrease'}?`, p,
        `Change = ${rupee(Math.abs(nw - old))}. ${fmt(Math.abs(nw - old))} ÷ ${fmt(old)} × 100 = ${p}%. Always divide by the original value.`, 1, '%');
    },
  },
  {
    kind: 'successive', topic: 'Percentages', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-percentages', difficulty: 2,
    make: (rng, id) => {
      const a = rng.pick([10, 20, 25, 30, 40, 50]);
      const b = -rng.pick([10, 20, 25, 30, 40, 50]);
      const net = a + b + (a * b) / 100;
      const show = (x: number) => `${x > 0 ? '+' : ''}${fmt(x)}%`;
      return mcq(id, `A value rises by ${a}% and then falls by ${-b}%. What is the overall change?`, show(net),
        [show(a + b), show(a + b - (a * b) / 100), show(-net), show(net - 2), show(net + 5), show(a)],
        `Net = a + b + ab/100 = ${a} + (${b}) + (${a} × ${b})/100 = ${fmt(net)}%.`, 2, rng);
    },
  },
  {
    kind: 'profitSP', topic: 'Profit & loss', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-profit-loss', difficulty: 1,
    make: (rng, id) => {
      const cp = 100 * rng.int(2, 40);
      const p = rng.pick([5, 10, 15, 20, 25, -10, -20]);
      const sp = cp * (1 + p / 100);
      return numeric(id, `An item bought for ${rupee(cp)} is sold at a ${Math.abs(p)}% ${p >= 0 ? 'profit' : 'loss'}. What is the selling price, in rupees?`, sp,
        `SP = CP × (1 ${p >= 0 ? '+' : '−'} ${Math.abs(p)}/100) = ${fmt(cp)} × ${fmt(1 + p / 100)} = ${rupee(sp)}.`, 1, '₹');
    },
  },
  {
    kind: 'discountCP', topic: 'Profit & loss', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-profit-loss', difficulty: 3,
    make: (rng, id) => {
      for (;;) {
        const cp = 100 * rng.int(4, 30);
        const p = rng.pick([10, 20, 25, 50]);
        const d = rng.pick([10, 20, 25]);
        const mp = (cp * (1 + p / 100)) / (1 - d / 100);
        if (!Number.isInteger(mp)) continue;
        return numeric(id, `A shop marks an item at ${rupee(mp)}, gives a ${d}% discount and still makes a ${p}% profit. What did the item cost the shop, in rupees?`, cp,
          `SP = ${fmt(mp)} × ${fmt(1 - d / 100)} = ${fmt(mp * (1 - d / 100))}. CP = SP ÷ ${fmt(1 + p / 100)} = ${rupee(cp)}.`, 3, '₹');
      }
    },
  },
  {
    kind: 'simpleInterest', topic: 'Interest', section: 'quant', subjectId: 'finance', lessonId: 'finance-compound-interest', difficulty: 1,
    make: (rng, id) => {
      const P = 1000 * rng.int(1, 20), r = rng.pick([4, 5, 6, 8, 10, 12]), t = rng.int(2, 5);
      const si = (P * r * t) / 100;
      return numeric(id, `Find the simple interest on ${rupee(P)} at ${r}% per year for ${t} years, in rupees.`, si, `SI = P × r × t ÷ 100 = ${fmt(P)} × ${r} × ${t} ÷ 100 = ${rupee(si)}.`, 1, '₹');
    },
  },
  {
    kind: 'compoundAmount', topic: 'Interest', section: 'quant', subjectId: 'finance', lessonId: 'finance-compound-interest', difficulty: 2,
    make: (rng, id) => {
      const P = 1000 * rng.pick([5, 8, 10, 12, 15, 20]), r = rng.pick([5, 10, 20]);
      const A = Math.round(P * (1 + r / 100) ** 2 * 100) / 100;
      return numeric(id, `${rupee(P)} is invested at ${r}% per year, compounded yearly. What is the amount after 2 years, in rupees?`, A,
        `A = P(1 + r/100)² = ${fmt(P)} × ${fmt(1 + r / 100)}² = ${rupee(A)}.`, 2, '₹');
    },
  },
  {
    kind: 'ciMinusSi', topic: 'Interest', section: 'quant', subjectId: 'finance', lessonId: 'finance-compound-interest', difficulty: 2,
    make: (rng, id) => {
      const P = 1000 * rng.pick([5, 10, 15, 20, 25]), r = rng.pick([4, 5, 10, 20]);
      const d = (P * r * r) / 10000;
      return numeric(id, `Find the difference between compound and simple interest on ${rupee(P)} at ${r}% for 2 years (compounded yearly), in rupees.`, d,
        `Shortcut: CI − SI = P(r/100)² = ${fmt(P)} × ${fmt((r / 100) ** 2)} = ${rupee(d)}.`, 2, '₹');
    },
  },
  {
    kind: 'trainPlatform', topic: 'Speed & distance', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-speed-distance', difficulty: 2,
    make: (rng, id) => {
      const v = 18 * rng.int(2, 6); // km/h, converts to whole m/s
      const ms = (v * 5) / 18;
      for (;;) {
        const L = 50 * rng.int(2, 6), P = 50 * rng.int(2, 10);
        if ((L + P) % ms !== 0) continue;
        const tm = (L + P) / ms;
        return numeric(id, `A ${L} m train at ${v} km/h crosses a ${P} m platform. How many seconds does it take?`, tm,
          `Speed = ${v} × 5/18 = ${ms} m/s. Distance = ${L} + ${P} = ${L + P} m. Time = ${L + P} ÷ ${ms} = ${tm} s.`, 2, 's');
      }
    },
  },
  {
    kind: 'relativeSpeed', topic: 'Speed & distance', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-speed-distance', difficulty: 3,
    make: (rng, id) => {
      for (;;) {
        const v1 = 18 * rng.int(2, 5), v2 = 18 * rng.int(1, 4);
        const opp = rng.next() > 0.5;
        if (!opp && v1 === v2) continue;
        const rel = ((opp ? v1 + v2 : Math.abs(v1 - v2)) * 5) / 18;
        const L1 = 50 * rng.int(2, 5), L2 = 50 * rng.int(2, 5);
        if ((L1 + L2) % rel !== 0) continue;
        const tm = (L1 + L2) / rel;
        return numeric(id, `Trains of ${L1} m and ${L2} m run ${opp ? 'towards each other' : 'in the same direction'} at ${v1} km/h and ${v2} km/h. How long, in seconds, do they take to pass each other completely?`, tm,
          `Relative speed = ${opp ? `${v1} + ${v2}` : `${Math.max(v1, v2)} − ${Math.min(v1, v2)}`} km/h = ${rel} m/s. Distance = ${L1 + L2} m. Time = ${tm} s.`, 3, 's');
      }
    },
  },
  {
    kind: 'timeWork', topic: 'Time & work', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-time-work', difficulty: 2,
    make: (rng, id) => {
      const [a, b] = rng.pick([[10, 15], [12, 24], [20, 30], [6, 12], [15, 30], [18, 36], [4, 12], [10, 40], [12, 36], [30, 60]] as const);
      const [p, q] = names(rng, 2);
      const t = (a * b) / (a + b);
      return numeric(id, `${p} can finish a job in ${a} days and ${q} in ${b} days. How many days do they take working together?`, t,
        `Per day: 1/${a} + 1/${b} = ${a + b}/${a * b}. Time = ${a * b}/${a + b} = ${fmt(t)} days (shortcut: ab ÷ (a + b)).`, 2, 'days');
    },
  },
  {
    kind: 'pipes', topic: 'Time & work', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-time-work', difficulty: 3,
    make: (rng, id) => {
      const [a, b] = rng.pick([[3, 6], [4, 12], [6, 10], [10, 15], [12, 20], [6, 9], [8, 24]] as const);
      const t = (a * b) / (b - a);
      return numeric(id, `A pipe fills a tank in ${a} hours; a leak empties the full tank in ${b} hours. With both working, how many hours does the tank take to fill?`, t,
        `Net per hour = 1/${a} − 1/${b} = ${b - a}/${a * b}. Time = ${a * b}/${b - a} = ${fmt(t)} hours.`, 3, 'hours');
    },
  },
  {
    kind: 'ratioShare', topic: 'Ratio & proportion', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-ratio', difficulty: 1,
    make: (rng, id) => {
      const [a, b] = rng.pick([[2, 3], [3, 5], [4, 7], [5, 3], [1, 4], [7, 2], [3, 4]] as const);
      const N = (a + b) * 100 * rng.int(1, 12);
      const [p, q] = names(rng, 2);
      const share = (N * Math.max(a, b)) / (a + b);
      return numeric(id, `${rupee(N)} is shared between ${p} and ${q} in the ratio ${a} : ${b}. What is the larger share, in rupees?`, share,
        `Total parts = ${a + b}. One part = ${fmt(N)} ÷ ${a + b} = ${fmt(N / (a + b))}. Larger share = ${Math.max(a, b)} parts = ${rupee(share)}.`, 1, '₹');
    },
  },
  {
    kind: 'averageReplace', topic: 'Averages', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-averages-mixtures', difficulty: 2,
    make: (rng, id) => {
      const n = rng.int(5, 10), avg = rng.int(20, 60);
      const out = rng.int(10, 90);
      const total = n * avg;
      const newAvg = (total - out) / (n - 1);
      if (!Number.isInteger(newAvg)) {
        // adjust the removed value so the new average is whole
        const fixedOut = total - (n - 1) * Math.round(newAvg);
        return numeric(id, `The average of ${n} numbers is ${avg}. If the number ${fixedOut} is removed, what is the new average?`, Math.round(newAvg),
          `Total = ${n} × ${avg} = ${total}. New total = ${total} − ${fixedOut} = ${total - fixedOut}. New average = ${total - fixedOut} ÷ ${n - 1} = ${Math.round(newAvg)}.`, 2);
      }
      return numeric(id, `The average of ${n} numbers is ${avg}. If the number ${out} is removed, what is the new average?`, newAvg,
        `Total = ${n} × ${avg} = ${total}. New total = ${total - out}. New average = ${total - out} ÷ ${n - 1} = ${newAvg}.`, 2);
    },
  },
  {
    kind: 'alligation', topic: 'Mixtures', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-averages-mixtures', difficulty: 3,
    make: (rng, id) => {
      for (;;) {
        const c1 = 10 * rng.int(2, 6), c2 = 10 * rng.int(7, 12);
        const m = 5 * rng.int(Math.ceil((c1 + 5) / 5), Math.floor((c2 - 5) / 5));
        const x = c2 - m, y = m - c1; // cheap : dear
        const g = gcd(x, y);
        const ans = `${x / g} : ${y / g}`;
        if (x / g > 9 || y / g > 9) continue;
        return mcq(id, `Rice at ₹${c1}/kg is mixed with rice at ₹${c2}/kg to make a mixture worth ₹${m}/kg. In what ratio (cheap : dear) must they be mixed?`, ans,
          [`${y / g} : ${x / g}`, `${x / g + 1} : ${y / g}`, `1 : 1`, `${c1 / 10} : ${c2 / 10}`, `${x / g} : ${y / g + 1}`, `${x / g + 2} : ${y / g + 1}`],
          `Alligation: cheap : dear = (dear − mean) : (mean − cheap) = (${c2} − ${m}) : (${m} − ${c1}) = ${x} : ${y} = ${ans}.`, 3, rng);
      }
    },
  },
  {
    kind: 'squares', topic: 'Mental maths', section: 'quant', subjectId: 'arithmetic', lessonId: 'arith-fast-squares', difficulty: 1,
    make: (rng, id) => {
      if (rng.next() > 0.5) {
        const n = rng.int(2, 15) * 10 + 5;
        return numeric(id, `Calculate ${n}².`, squareEndingIn5(n), `${(n - 5) / 10} × ${(n + 5) / 10} = ${((n - 5) / 10) * ((n + 5) / 10)}, then write 25 → ${squareEndingIn5(n)}.`, 1);
      }
      let n = rng.int(88, 112);
      if (n === 100) n = 107;
      const d = n - 100;
      return numeric(id, `Calculate ${n}².`, squareNearBase(n), `d = ${d}. ${n} ${d >= 0 ? '+' : '−'} ${Math.abs(d)} = ${n + d} hundreds, plus d² = ${d * d} → ${squareNearBase(n)}.`, 1);
    },
  },
  {
    kind: 'pythagoras', topic: 'Geometry', section: 'quant', subjectId: 'geometry', lessonId: 'geo-pythagoras', difficulty: 2,
    make: (rng, id) => {
      const [a, b, c] = rng.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]] as const);
      const k = rng.int(1, 4);
      const findLeg = rng.next() > 0.5;
      if (findLeg) return numeric(id, `A right triangle has hypotenuse ${c * k} cm and one leg ${a * k} cm. Find the other leg, in cm.`, b * k,
        `${c * k}² − ${a * k}² = ${(c * k) ** 2 - (a * k) ** 2} = ${b * k}². It is ${k} × (${a}, ${b}, ${c}).`, 2, 'cm');
      return numeric(id, `The legs of a right triangle are ${a * k} cm and ${b * k} cm. Find the hypotenuse, in cm.`, c * k,
        `√(${(a * k) ** 2} + ${(b * k) ** 2}) = √${(c * k) ** 2} = ${c * k}. It is ${k} × (${a}, ${b}, ${c}).`, 2, 'cm');
    },
  },
  {
    kind: 'circleArea', topic: 'Mensuration', section: 'quant', subjectId: 'geometry', lessonId: 'geo-mensuration', difficulty: 2,
    make: (rng, id) => {
      const r = 7 * rng.int(1, 6);
      const area = (22 / 7) * r * r;
      return numeric(id, `Find the area of a circle of radius ${r} cm, taking π = 22/7. (in cm²)`, area, `A = πr² = 22/7 × ${r} × ${r} = ${fmt(area)} cm².`, 2, 'cm²');
    },
  },
  {
    kind: 'cylinderVolume', topic: 'Mensuration', section: 'quant', subjectId: 'geometry', lessonId: 'geo-mensuration', difficulty: 2,
    make: (rng, id) => {
      const r = 7 * rng.int(1, 3), h = rng.int(2, 10) * 5;
      const v = (22 / 7) * r * r * h;
      return numeric(id, `Find the volume of a cylinder with radius ${r} cm and height ${h} cm, taking π = 22/7. (in cm³)`, v,
        `V = πr²h = 22/7 × ${r}² × ${h} = ${fmt(v)} cm³.`, 2, 'cm³');
    },
  },
  {
    kind: 'inscribedAngle', topic: 'Geometry', section: 'quant', subjectId: 'geometry', lessonId: 'geo-circles', difficulty: 2,
    make: (rng, id) => {
      const centre = 2 * rng.int(20, 80);
      return numeric(id, `An arc subtends an angle of ${centre}° at the centre of a circle. What angle does it subtend at any point on the remaining part of the circle?`, centre / 2,
        `The angle at the centre is twice the angle at the circumference: ${centre} ÷ 2 = ${centre / 2}°.`, 2, '°');
    },
  },
  {
    kind: 'trigValue', topic: 'Trigonometry', section: 'quant', subjectId: 'trigonometry', lessonId: 'trig-standard-values', difficulty: 2,
    make: (rng, id) => {
      const bank: [string, number, string][] = [
        ['sin²30° + cos²30°', 1, 'Pythagorean identity: always 1.'],
        ['sin 30° × cos 60°', 0.25, 'sin 30° = ½ and cos 60° = ½, so ½ × ½ = ¼ = 0.25.'],
        ['tan 45° + sin 90°', 2, 'tan 45° = 1 and sin 90° = 1, so the sum is 2.'],
        ['2 sin 30° cos 30°', Math.sqrt(3) / 2, '2 × ½ × √3/2 = √3/2 = sin 60° ≈ 0.866.'],
        ['cos²45°', 0.5, 'cos 45° = √2/2, and (√2/2)² = 2/4 = ½.'],
        ['sin 60° ÷ cos 60°', Math.sqrt(3), 'That is tan 60° = √3 ≈ 1.732.'],
        ['sec²45° − tan²45°', 1, 'Identity: sec²θ − tan²θ = 1.'],
      ];
      const [expr, val, why] = rng.pick(bank);
      return numeric(id, `Evaluate ${expr} (to 3 decimal places if needed).`, Math.round(val * 1000) / 1000, why, 2, undefined, 0.002);
    },
  },

  // ───────────────────────────── Reasoning ─────────────────────────────
  {
    kind: 'series', topic: 'Number series', section: 'reasoning', subjectId: 'reasoning', lessonId: 'reason-number-series', difficulty: 2,
    make: (rng, id) => {
      const s = makeSeries(rng);
      return numeric(id, `Find the next term: ${s.terms.join(', ')}, ?`, s.next, s.rule, s.difficulty);
    },
  },
  {
    kind: 'coding', topic: 'Coding & decoding', section: 'reasoning', subjectId: 'reasoning', lessonId: 'reason-coding-decoding', difficulty: 2,
    make: (rng, id) => {
      const words = ['STONE', 'LIGHT', 'METAL', 'PLANT', 'WATER', 'SPARK', 'BRAIN', 'CLOUD', 'GLASS', 'ORBIT'];
      const k = rng.pick([1, 2, 3, -1, -2]);
      const [w1, w2] = (() => { const a = rng.pick(words); let b = rng.pick(words); while (b === a) b = rng.pick(words); return [a, b]; })();
      const ans = shiftWord(w2, k);
      return mcq(id, `In a code, ${w1} is written as ${shiftWord(w1, k)}. How is ${w2} written?`, ans,
        [shiftWord(w2, k + 1), shiftWord(w2, -k), shiftWord(w2, k).split('').reverse().join(''), shiftWord(w2, k - 1)],
        `Each letter moves ${Math.abs(k)} place${Math.abs(k) > 1 ? 's' : ''} ${k > 0 ? 'forward' : 'back'} in the alphabet (${w1[0]} → ${shiftWord(w1[0], k)}). So ${w2} → ${ans}.`, 2, rng);
    },
  },
  {
    kind: 'direction', topic: 'Direction sense', section: 'reasoning', subjectId: 'reasoning', lessonId: 'reason-direction-sense', difficulty: 2,
    make: (rng, id) => {
      const [a, b, c] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]] as const);
      const [p] = names(rng, 1);
      const first = rng.pick(['north', 'south'] as const);
      const turn = rng.pick(['right', 'left'] as const);
      return numeric(id, `${p} walks ${a} km ${first}, turns ${turn} and walks ${b} km. How far, in km, is ${p} from the starting point?`, c,
        `The two legs are at right angles: √(${a}² + ${b}²) = √${c * c} = ${c} km.`, 2, 'km');
    },
  },
  {
    kind: 'divisible', topic: 'Divisibility', section: 'reasoning', subjectId: 'arithmetic', lessonId: 'arith-divisibility', difficulty: 2,
    make: (rng, id) => {
      const d = rng.pick([3, 4, 8, 9, 11]);
      const good = d * rng.int(120, 1100);
      const bad: string[] = [];
      while (bad.length < 3) {
        const x = rng.int(300, 9999);
        if (x % d !== 0 && !bad.includes(fmt(x))) bad.push(fmt(x));
      }
      const rule = { 3: 'digit sum divisible by 3', 4: 'last two digits divisible by 4', 8: 'last three digits divisible by 8', 9: 'digit sum divisible by 9', 11: 'alternating digit sum divisible by 11' }[d];
      return mcq(id, `Which number is divisible by ${d}?`, fmt(good), bad, `Rule for ${d}: ${rule}. ${fmt(good)} = ${d} × ${good / d}.`, 2, rng);
    },
  },
  {
    kind: 'bloodRelation', topic: 'Blood relations', section: 'reasoning', subjectId: 'reasoning', lessonId: 'reason-blood-relations', difficulty: 2,
    make: (rng, id) => {
      // Names match the genders the relations imply (M = male, F = female, X = either).
      const pickName = (g: 'M' | 'F' | 'X', used: string[]) => {
        const pool = (g === 'M' ? MALE : g === 'F' ? FEMALE : [...MALE, ...FEMALE]).filter((n) => !used.includes(n));
        const n = rng.pick(pool);
        used.push(n);
        return n;
      };
      const pattern = rng.int(0, 4);
      const genders: ('M' | 'F' | 'X')[][] = [['M', 'M', 'X'], ['F', 'M', 'X'], ['F', 'M', 'X'], ['M', 'F', 'X'], ['X', 'X', 'X']];
      const used: string[] = [];
      const [a, b, c] = genders[pattern].map((g) => pickName(g, used));
      const bank: [string, string, string[], string][] = [
        [`${a} is the father of ${b}. ${b} is the brother of ${c}. How is ${a} related to ${c}?`, 'Father', ['Uncle', 'Brother', 'Grandfather'], `${b} and ${c} are siblings, so ${b}'s father is also ${c}'s father.`],
        [`${a} is the mother of ${b}. ${b} is the father of ${c}. How is ${a} related to ${c}?`, 'Grandmother', ['Mother', 'Aunt', 'Sister'], `${a} is the mother of ${c}'s father: a grandmother.`],
        [`${a} is the sister of ${b}. ${b} is the son of ${c}. How is ${a} related to ${c}?`, 'Daughter', ['Sister', 'Niece', 'Mother'], `${a} is a sibling of ${c}'s son, so ${a} is also ${c}'s child, and female: daughter.`],
        [`${a} is the brother of ${b}. ${b} is the mother of ${c}. How is ${a} related to ${c}?`, 'Uncle (maternal)', ['Father', 'Cousin', 'Grandfather'], `${a} is the brother of ${c}'s mother: a maternal uncle.`],
        [`${a}'s father is ${b}'s only son. ${b} has no daughters. How is ${b} related to ${a}?`, 'Grandparent', ['Parent', 'Uncle or aunt', 'Sibling'], `${b}'s only son is ${a}'s father, so ${b} is ${a}'s grandparent.`],
      ];
      const [q, ans, wrong, why] = bank[pattern];
      return mcq(id, q, ans, wrong, why, 2, rng);
    },
  },
];

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

export function shiftWord(w: string, k: number): string {
  return w
    .split('')
    .map((ch) => String.fromCharCode(((((ch.charCodeAt(0) - 65 + k) % 26) + 26) % 26) + 65))
    .join('');
}

export function makeSeries(rng: Rng): { terms: number[]; next: number; rule: string; difficulty: 1 | 2 | 3 } {
  const type = rng.int(0, 5);
  const len = 5;
  const terms: number[] = [];
  switch (type) {
    case 0: {
      const a = rng.int(2, 30), d = rng.int(3, 15);
      for (let i = 0; i <= len; i++) terms.push(a + i * d);
      return { terms: terms.slice(0, len), next: terms[len], rule: `Add ${d} each time.`, difficulty: 1 };
    }
    case 1: {
      const k = rng.int(-3, 5), s = rng.int(1, 4);
      for (let i = 0; i <= len; i++) terms.push((s + i) ** 2 + k);
      return { terms: terms.slice(0, len), next: terms[len], rule: `Squares ${k >= 0 ? '+' : '−'} ${Math.abs(k)}: ${s}², ${s + 1}², … ${k !== 0 ? `${k > 0 ? 'plus' : 'minus'} ${Math.abs(k)}` : ''}. Differences rise by 2.`, difficulty: 2 };
    }
    case 2: {
      const a = rng.int(1, 6), r = rng.pick([2, 3]);
      for (let i = 0; i <= len; i++) terms.push(a * r ** i);
      return { terms: terms.slice(0, len), next: terms[len], rule: `Multiply by ${r} each time.`, difficulty: 1 };
    }
    case 3: {
      const a = rng.int(1, 6), m = 2, c = rng.pick([1, 2, 3, -1]);
      terms.push(a);
      for (let i = 1; i <= len; i++) terms.push(terms[i - 1] * m + c);
      return { terms: terms.slice(0, len), next: terms[len], rule: `Each term × ${m} ${c >= 0 ? '+' : '−'} ${Math.abs(c)}.`, difficulty: 3 };
    }
    case 4: {
      const a = rng.int(1, 5), b = rng.int(1, 6);
      terms.push(a, b);
      for (let i = 2; i <= len; i++) terms.push(terms[i - 1] + terms[i - 2]);
      return { terms: terms.slice(0, len), next: terms[len], rule: 'Each term is the sum of the previous two.', difficulty: 2 };
    }
    default: {
      const s = rng.int(1, 5);
      for (let i = 0; i <= len; i++) terms.push((s + i) * (s + i + 1));
      return { terms: terms.slice(0, len), next: terms[len], rule: `n × (n + 1): ${s}×${s + 1}, ${s + 1}×${s + 2}, …`, difficulty: 2 };
    }
  }
}

export const GENERATOR_KINDS = GENERATORS.map((g) => ({ kind: g.kind, topic: g.topic, section: g.section, lessonId: g.lessonId, subjectId: g.subjectId, difficulty: g.difficulty }));

export interface TestOptions {
  section: Section | 'mixed';
  count: number;
  difficulty?: 1 | 2 | 3 | 'mixed';
  seed: number;
}

/** Builds a varied practice test: spreads questions across topics, never repeats a kind back-to-back. */
export function generateTest(opts: TestOptions): GenQuestion[] {
  const rng = makeRng(opts.seed);
  let pool = GENERATORS.filter((g) => opts.section === 'mixed' || g.section === opts.section);
  if (opts.difficulty && opts.difficulty !== 'mixed') {
    const filtered = pool.filter((g) => g.difficulty === opts.difficulty);
    if (filtered.length >= 3) pool = filtered;
  }
  const out: GenQuestion[] = [];
  let bag: Generator[] = [];
  let last = '';
  for (let i = 0; i < opts.count; i++) {
    if (bag.length === 0) bag = pool.slice().sort(() => rng.next() - 0.5);
    let gi = bag.findIndex((g) => g.kind !== last);
    if (gi < 0) gi = 0;
    const g = bag.splice(gi, 1)[0];
    last = g.kind;
    const question = g.make(rng, `gen:${g.kind}:${opts.seed}:${i}`);
    out.push({ question, kind: g.kind, topic: g.topic, subjectId: g.subjectId, lessonId: g.lessonId });
  }
  return out;
}

/** One question of a given kind (used by tests and topic practice). */
export function generateOne(kind: string, seed: number): GenQuestion {
  const g = GENERATORS.find((x) => x.kind === kind);
  if (!g) throw new Error(`Unknown generator ${kind}`);
  const rng = makeRng(seed);
  return { question: g.make(rng, `gen:${kind}:${seed}`), kind, topic: g.topic, subjectId: g.subjectId, lessonId: g.lessonId };
}
