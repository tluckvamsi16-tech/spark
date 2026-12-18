/**
 * "Rebuild Civilization": Kai's quest. Each milestone is an invention that
 * unlocks when its lessons are completed, so learning science literally
 * rebuilds the modern world step by step, from clean water to the space age.
 */
export interface Milestone {
  id: string;
  title: string;
  era: string;
  icon: string; // Ionicons glyph
  kai: string;
  lessons: string[];
}

export const QUEST: Milestone[] = [
  { id: 'water', title: 'Clean Water', era: 'Survival', icon: 'water-outline', kai: 'First rule of rebuilding: nobody gets sick from the water!', lessons: ['surv-water-safe', 'sci-scientific-method'] },
  { id: 'soap', title: 'Soap & Hygiene', era: 'Survival', icon: 'hand-left-outline', kai: 'Fat plus a strong base equals the best medicine ever invented.', lessons: ['every-soap', 'chem-acids-bases'] },
  { id: 'measure', title: 'Measuring the World', era: 'Ancient', icon: 'compass-outline', kai: 'With triangles, we can measure mountains without climbing them.', lessons: ['geo-pythagoras', 'geo-triangle-angles', 'trig-heights-distances'] },
  { id: 'numbers', title: 'Number Mastery', era: 'Ancient', icon: 'calculator-outline', kai: 'Fast maths is a superpower for every inventor.', lessons: ['arith-percentages', 'arith-fast-squares', 'arith-divisibility'] },
  { id: 'chemistry', title: 'The Chemistry Set', era: 'Classical', icon: 'flask-outline', kai: 'Know your atoms, and every material becomes possible.', lessons: ['chem-atoms-elements', 'chem-balancing-equations'] },
  { id: 'iron', title: 'The Iron Age', era: 'Classical', icon: 'hammer-outline', kai: 'Strip the oxygen out of rock and you get iron. Then steel!', lessons: ['mfg-iron-steel', 'chem-rusting'] },
  { id: 'cities', title: 'Cement & Cities', era: 'Classical', icon: 'business-outline', kai: 'Limestone, fire and water: the recipe for cities.', lessons: ['mfg-cement-concrete', 'phys-pressure'] },
  { id: 'trade', title: 'Trade & Markets', era: 'Classical', icon: 'storefront-outline', kai: 'Fair shares, honest prices, good mixtures: trade needs maths!', lessons: ['arith-ratio', 'arith-profit-loss', 'arith-averages-mixtures'] },
  { id: 'builders', title: 'Master Builders', era: 'Classical', icon: 'construct-outline', kai: 'Arches, domes and water tanks: geometry you can stand inside.', lessons: ['geo-circles', 'geo-mensuration', 'arith-time-work'] },
  { id: 'ships', title: 'Ships & Trade', era: 'Exploration', icon: 'boat-outline', kai: 'Steel that floats. Time to sail!', lessons: ['phys-buoyancy', 'phys-newtons-laws', 'arith-speed-distance'] },
  { id: 'codes', title: 'Records & Codes', era: 'Exploration', icon: 'key-outline', kai: 'Secret messages and family records: logic keeps civilisation organised.', lessons: ['reason-coding-decoding', 'reason-blood-relations', 'reason-syllogisms'] },
  { id: 'medicine', title: 'Medicine', era: 'Enlightenment', icon: 'medkit-outline', kai: 'Understand the body, and you can heal it.', lessons: ['bio-cell', 'anat-heart', 'anat-lungs', 'anat-skeleton'] },
  { id: 'electricity', title: 'Electricity', era: 'Industrial', icon: 'flash-outline', kai: 'This is where things get electrifying!', lessons: ['phys-ohms-law', 'eng-electric-motor'] },
  { id: 'computers', title: 'Computers', era: 'Information', icon: 'hardware-chip-outline', kai: 'Sand that thinks. We did it!', lessons: ['tech-transistors', 'cs-binary', 'reason-number-series'] },
  { id: 'space', title: 'The Space Age', era: 'Modern', icon: 'rocket-outline', kai: 'From clean water to orbit. The whole of civilization, rebuilt by you.', lessons: ['space-orbits', 'space-stars', 'trig-standard-values'] },
];

export function milestoneProgress(m: Milestone, completed: (lessonId: string) => boolean) {
  const done = m.lessons.filter(completed).length;
  return { done, total: m.lessons.length, unlocked: done === m.lessons.length };
}
