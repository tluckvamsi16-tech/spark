/**
 * Mental-maths shortcuts implemented as code, plus a problem generator for
 * the Brain Gym sprint. Each shortcut function computes the answer *the way
 * the shortcut does*; tests check them against ordinary arithmetic across
 * their whole stated range of validity.
 */

/** 35² → 3×4 = 12, append 25 → 1225. Valid for any non-negative integer ending in 5. */
export function squareEndingIn5(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n % 10 !== 5) throw new Error('Number must end in 5');
  const head = (n - 5) / 10;
  return head * (head + 1) * 100 + 25;
}

/**
 * Square of a number near a base (10, 100, 1000…): (base + d)² = (n + d)·base + d².
 * e.g. 97² → 97 − 3 = 94 | 3² = 09 → 9409.
 */
export function squareNearBase(n: number, base = 100): number {
  const d = n - base;
  return (n + d) * base + d * d;
}

/** 2-digit × 11: write the digits and put their sum between them, carrying if needed. 47×11 → 4 (4+7) 7 → 517. */
export function times11TwoDigit(n: number): number {
  if (!Number.isInteger(n) || n < 10 || n > 99) throw new Error('Two-digit numbers only');
  const a = Math.floor(n / 10);
  const b = n % 10;
  const mid = a + b;
  return (a + Math.floor(mid / 10)) * 100 + (mid % 10) * 10 + b;
}

/** × 5 = × 10 ÷ 2. 368 × 5 → 3680 ÷ 2 = 1840. */
export const times5 = (n: number) => (n * 10) / 2;
/** × 25 = × 100 ÷ 4. 48 × 25 → 4800 ÷ 4 = 1200. */
export const times25 = (n: number) => (n * 100) / 4;
/** Squares near 50: (50 + d)² = (25 + d) hundreds + d². 53² → 28 | 09 → 2809. */
export function squareNear50(n: number): number {
  const d = n - 50;
  return (25 + d) * 100 + d * d;
}

export function digitSum(n: number): number {
  return String(Math.abs(Math.trunc(n)))
    .split('')
    .reduce((s, d) => s + Number(d), 0);
}

/** Repeated digit sum (digital root). */
export function digitalRoot(n: number): number {
  let x = Math.abs(Math.trunc(n));
  while (x >= 10) x = digitSum(x);
  return x;
}

export const divisibleBy3 = (n: number) => digitSum(n) % 3 === 0;
export const divisibleBy9 = (n: number) => digitSum(n) % 9 === 0;
export const divisibleBy4 = (n: number) => Math.abs(n) % 100 % 4 === 0;
export const divisibleBy8 = (n: number) => Math.abs(n) % 1000 % 8 === 0;

/** Alternating digit sum from the right; divisible by 11 iff the result is. */
export function divisibleBy11(n: number): boolean {
  const digits = String(Math.abs(Math.trunc(n))).split('').reverse().map(Number);
  const alt = digits.reduce((s, d, i) => s + (i % 2 === 0 ? d : -d), 0);
  return alt % 11 === 0;
}

/** Double the last digit and subtract from the rest; repeat. 7 | n iff 7 | result. */
export function divisibleBy7(n: number): boolean {
  let x = Math.abs(Math.trunc(n));
  while (x >= 70) {
    x = Math.abs(Math.floor(x / 10) - 2 * (x % 10));
  }
  return x % 7 === 0;
}

/** Successive percentage changes a% then b% equal one change of a + b + ab/100 percent. */
export function successivePercent(a: number, b: number): number {
  return a + b + (a * b) / 100;
}

/** Average speed over two equal distances at speeds a and b (harmonic mean). */
export function averageSpeedEqualDistances(a: number, b: number): number {
  return (2 * a * b) / (a + b);
}

/** km/h → m/s. */
export const kmhToMs = (v: number) => (v * 5) / 18;

// ───────────── Brain Gym generator ─────────────

export type DrillKind = 'add' | 'subtract' | 'times11' | 'square5' | 'nearBase' | 'percent' | 'kmh' | 'times5' | 'times25' | 'near50';

export interface Drill {
  kind: DrillKind;
  prompt: string;
  answer: number;
  tip: string;
}

export const DRILL_INFO: Record<DrillKind, { label: string; tip: string }> = {
  add: { label: 'Addition', tip: 'Add tens first, then units: 47 + 38 = 70 + 15 = 85.' },
  subtract: { label: 'Subtraction', tip: 'Subtract to a round number, then adjust: 213 − 58 = 213 − 60 + 2.' },
  times11: { label: '× 11', tip: 'Put the sum of the two digits between them; carry if the sum is 10 or more.' },
  square5: { label: 'Squares ending in 5', tip: 'n5² = n × (n + 1), then write 25.' },
  nearBase: { label: 'Squares near 100', tip: '(100 + d)² = (n + d) hundreds + d². Write d² as two digits.' },
  percent: { label: 'Percentages', tip: 'Use fraction equivalents: 12.5% = 1/8, 25% = 1/4, 20% = 1/5.' },
  kmh: { label: 'km/h → m/s', tip: 'Multiply km/h by 5/18. 72 km/h = 72 × 5 / 18 = 20 m/s.' },
  times5: { label: '× 5', tip: '× 5 is × 10 then halve: 368 × 5 = 3680 ÷ 2 = 1840.' },
  times25: { label: '× 25', tip: '× 25 is × 100 then ÷ 4: 48 × 25 = 4800 ÷ 4 = 1200.' },
  near50: { label: 'Squares near 50', tip: '(50 + d)² = (25 + d) hundreds + d². 53² = 28 | 09 = 2809.' },
};

export function makeRng(seed: number) {
  // Scramble the seed and discard a few values so small or similar seeds
  // (1, 2, 3…) still give well-mixed sequences.
  let s = (Math.imul(Math.abs(Math.floor(seed)) ^ 0x5bd1e995, 2654435761) >>> 0) % 2147483647 || 1;
  for (let i = 0; i < 4; i++) s = (s * 16807) % 2147483647;
  return {
    next: () => (s = (s * 16807) % 2147483647) / 2147483647,
    int(min: number, max: number) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    pick<T>(arr: readonly T[]): T {
      return arr[Math.floor(this.next() * arr.length)];
    },
  };
}

export function generateDrill(kind: DrillKind, rng: ReturnType<typeof makeRng>): Drill {
  const tip = DRILL_INFO[kind].tip;
  switch (kind) {
    case 'add': {
      const a = rng.int(12, 89), b = rng.int(12, 89);
      return { kind, prompt: `${a} + ${b}`, answer: a + b, tip };
    }
    case 'subtract': {
      const a = rng.int(120, 999), b = rng.int(15, 99);
      return { kind, prompt: `${a} − ${b}`, answer: a - b, tip };
    }
    case 'times11': {
      const a = rng.int(12, 99);
      return { kind, prompt: `${a} × 11`, answer: times11TwoDigit(a), tip };
    }
    case 'square5': {
      const n = rng.int(1, 12) * 10 + 5;
      return { kind, prompt: `${n}²`, answer: squareEndingIn5(n), tip };
    }
    case 'nearBase': {
      let n = rng.int(91, 109);
      if (n === 100) n = 103;
      return { kind, prompt: `${n}²`, answer: squareNearBase(n, 100), tip };
    }
    case 'percent': {
      const [pct, denom] = rng.pick([[10, 10], [20, 5], [25, 4], [50, 2], [12.5, 8], [5, 20], [75, 4 / 3]] as const);
      // Choose a base that makes the answer a whole number.
      const unit = pct === 75 ? 4 : denom;
      const base = unit * rng.int(2, 40);
      return { kind, prompt: `${pct}% of ${base}`, answer: (pct * base) / 100, tip };
    }
    case 'times5': {
      const a = rng.int(13, 999);
      return { kind, prompt: `${a} × 5`, answer: times5(a), tip };
    }
    case 'times25': {
      const a = 4 * rng.int(3, 60) + rng.pick([0, 0, 2]);
      return { kind, prompt: `${a} × 25`, answer: times25(a), tip };
    }
    case 'near50': {
      let n = rng.int(41, 59);
      if (n === 50) n = 54;
      return { kind, prompt: `${n}²`, answer: squareNear50(n), tip };
    }
    case 'kmh': {
      const v = 18 * rng.int(1, 8);
      return { kind, prompt: `${v} km/h in m/s`, answer: kmhToMs(v), tip };
    }
  }
}

export function generateSprint(kinds: DrillKind[], count: number, seed: number): Drill[] {
  const rng = makeRng(seed);
  return Array.from({ length: count }, (_, i) => generateDrill(kinds[i % kinds.length], rng));
}
