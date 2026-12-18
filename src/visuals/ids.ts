/**
 * Every animated visual available to lesson scenes. Pure data so the content
 * validator (which runs in Node) can check scene references without loading
 * React Native. The registry in ./index.tsx must implement every id; the
 * TypeScript compiler enforces that.
 */
export const VISUAL_IDS = [
  'formula',
  'percentGrid', 'percentBars', 'squareSplit', 'digitSum', 'trains', 'growth',
  'pythagoras', 'angleSum', 'unitCircle', 'elevation',
  'venn', 'series', 'walk',
  'newton', 'buoyancy', 'circuit', 'pressure',
  'atom', 'molecules', 'phScale', 'rust',
  'cell', 'photosynthesis', 'heart', 'lungs', 'lever', 'eye',
  'orbit', 'fusion',
  'motor', 'transistor', 'binary',
  'sky', 'ice', 'soap',
  'cement', 'furnace',
  'methodCycle', 'forgetting', 'water',
  'neuron', 'bias',
  'balance', 'seating', 'compass',
  'ratioBars', 'profit', 'workTank', 'mixture', 'circleTheorem', 'mensuration', 'codeWheel', 'familyTree',
] as const;

export type VisualId = (typeof VISUAL_IDS)[number];

export function isVisualId(x: string): x is VisualId {
  return (VISUAL_IDS as readonly string[]).includes(x);
}
