/**
 * Chemical-equation parsing and balance checking.
 *
 * Used by the content validator so that every equation shown in a lesson is
 * proven balanced (atoms and charge) before it ships.
 *
 * Supports: coefficients, parentheses/brackets, hydrates (· or *), unicode
 * subscripts (H₂O), state symbols ((s), (l), (g), (aq)), and simple ionic
 * charges written as ^2+ / ^- or unicode superscripts (Fe³⁺, OH⁻).
 */

export type AtomCounts = Record<string, number>;

const SUBSCRIPTS: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};
const SUPERSCRIPTS: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-',
};

export function normaliseFormula(text: string): string {
  let out = '';
  let inSuper = false;
  for (const ch of text) {
    if (SUBSCRIPTS[ch]) {
      out += SUBSCRIPTS[ch];
      inSuper = false;
    } else if (SUPERSCRIPTS[ch]) {
      if (!inSuper) out += '^';
      out += SUPERSCRIPTS[ch];
      inSuper = true;
    } else {
      out += ch;
      inSuper = false;
    }
  }
  return out;
}

function add(target: AtomCounts, src: AtomCounts, factor: number) {
  for (const [el, n] of Object.entries(src)) target[el] = (target[el] ?? 0) + n * factor;
}

/** Parses one species such as "Ca(OH)2", "CuSO4·5H2O" or "Fe^3+". Charge is returned under key "+". */
export function parseSpecies(raw: string): AtomCounts {
  let s = normaliseFormula(raw).trim().replace(/\((s|l|g|aq)\)$/i, '');
  const counts: AtomCounts = {};

  // Charge
  const chargeMatch = s.match(/\^(\d*)([+-])$/);
  if (chargeMatch) {
    const mag = chargeMatch[1] ? parseInt(chargeMatch[1], 10) : 1;
    counts['+'] = chargeMatch[2] === '+' ? mag : -mag;
    s = s.slice(0, chargeMatch.index);
  }
  // An electron written e⁻ / e^- carries charge only.
  if (s === 'e') return counts;

  // Hydrates and adducts
  const parts = s.split(/[·*]/);
  if (parts.length > 1) {
    for (const p of parts) {
      const m = p.match(/^(\d+)(.*)$/);
      const k = m ? parseInt(m[1], 10) : 1;
      add(counts, parseGroup(m ? m[2] : p), k);
    }
    return counts;
  }
  add(counts, parseGroup(s), 1);
  return counts;
}

function parseGroup(s: string): AtomCounts {
  const stack: AtomCounts[] = [{}];
  let i = 0;
  const readNum = () => {
    let j = i;
    while (j < s.length && /\d/.test(s[j])) j++;
    const n = j > i ? parseInt(s.slice(i, j), 10) : 1;
    i = j;
    return n;
  };
  while (i < s.length) {
    const ch = s[i];
    if (ch === '(' || ch === '[') {
      stack.push({});
      i++;
    } else if (ch === ')' || ch === ']') {
      i++;
      const n = readNum();
      const top = stack.pop();
      if (!top || stack.length === 0) throw new Error(`Unbalanced brackets in "${s}"`);
      add(stack[stack.length - 1], top, n);
    } else if (/[A-Z]/.test(ch)) {
      let j = i + 1;
      while (j < s.length && /[a-z]/.test(s[j])) j++;
      const el = s.slice(i, j);
      i = j;
      const n = readNum();
      const top = stack[stack.length - 1];
      top[el] = (top[el] ?? 0) + n;
    } else if (ch === ' ') {
      i++;
    } else {
      throw new Error(`Unexpected character "${ch}" in "${s}"`);
    }
  }
  if (stack.length !== 1) throw new Error(`Unbalanced brackets in "${s}"`);
  return stack[0];
}

function parseSide(side: string): AtomCounts {
  const total: AtomCounts = {};
  // Split on " + " (plus surrounded by spaces) so that ionic charges like Na^+ survive.
  for (const term of side.split(/\s\+\s/)) {
    const t = term.trim();
    if (!t) continue;
    const m = t.match(/^(\d+(?:\.\d+)?)\s*(.+)$/);
    const coef = m && !/^\d/.test(m[2]) ? parseFloat(m[1]) : 1;
    const species = m && !/^\d/.test(m[2]) ? m[2] : t;
    add(total, parseSpecies(species), coef);
  }
  return total;
}

const ARROW = /\s*(?:→|->|⟶|⇌|<=>|=)\s*/;

export interface BalanceResult {
  balanced: boolean;
  left: AtomCounts;
  right: AtomCounts;
  differences: string[];
}

/** Checks atom and charge balance. Text after the reaction in square brackets, e.g. "[heat]", is ignored. */
export function checkEquation(equation: string): BalanceResult {
  const clean = equation.replace(/\[[^\]]*\]/g, ' ');
  const sides = clean.split(ARROW);
  if (sides.length !== 2) throw new Error(`Equation must have exactly one arrow: "${equation}"`);
  const left = parseSide(sides[0]);
  const right = parseSide(sides[1]);
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  const differences: string[] = [];
  for (const k of keys) {
    const a = left[k] ?? 0;
    const b = right[k] ?? 0;
    if (Math.abs(a - b) > 1e-9) differences.push(`${k === '+' ? 'charge' : k}: ${a} vs ${b}`);
  }
  return { balanced: differences.length === 0, left, right, differences };
}
