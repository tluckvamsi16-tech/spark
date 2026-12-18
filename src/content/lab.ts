/**
 * Kai's Lab: science-reasoning puzzles set in a "rebuild from scratch"
 * story. Each puzzle follows observe → question → hypothesise → reason,
 * with three progressive hints so learners can reason it out themselves.
 *
 * Every activity described is safe; nothing here involves hazardous
 * chemicals, open-flame instructions or dangerous procedures.
 */
export interface LabPuzzle {
  id: string;
  title: string;
  skill: string;
  story: string;
  question: string;
  options: string[];
  answer: number;
  hints: [string, string, string];
  explanation: string;
  visual: { visual: string; step?: number; params?: Record<string, string | number | boolean> };
  lessons: string[];
}

export const LAB: LabPuzzle[] = [
  {
    id: 'lab-muddy-river',
    title: 'The Muddy River',
    skill: 'Process design',
    story: 'Your camp is beside a brown, muddy river. You have a cooking pot, a fire, some clean cloth, sand and gravel.',
    question: 'Which order gives you the safest drinking water?',
    options: ['Boil, then let it settle, then filter', 'Let it settle, filter it, then boil it', 'Filter it and drink it', 'Boil it and drink it straight away, mud and all'],
    answer: 1,
    hints: ['Which step actually kills germs?', 'Germs hide inside mud particles, which protect them and make water harder to treat.', 'Remove the big stuff first, then destroy what is left.'],
    explanation: 'Settling and filtering remove mud that can shelter germs; boiling last kills the microbes that get through. Filtering alone is not enough, because many germs pass through cloth and sand.',
    visual: { visual: 'water', step: 1 },
    lessons: ['surv-water-safe'],
  },
  {
    id: 'lab-cliff-height',
    title: 'How Tall Is the Cliff?',
    skill: 'Trigonometry',
    story: 'You need rope long enough to climb a cliff. You pace 30 m from its base, and the top appears at exactly 45° above level. Your eyes are 1.5 m above the ground.',
    question: 'About how tall is the cliff?',
    options: ['30 m', '31.5 m', '45 m', '21.2 m'],
    answer: 1,
    hints: ['At 45°, the rise equals the run.', 'That gives the height above your eyes.', 'Don’t forget the height of your eyes above the ground.'],
    explanation: 'tan 45° = 1, so the height above eye level equals the 30 m distance. Add 1.5 m for eye height: 31.5 m.',
    visual: { visual: 'elevation', step: 1, params: { deg: 45, d: 30 } },
    lessons: ['trig-heights-distances'],
  },
  {
    id: 'lab-log-raft',
    title: 'Will the Raft Hold?',
    skill: 'Buoyancy',
    story: 'You lash together logs with a total volume of 0.5 m³. The wood’s density is 600 kg/m³. Three friends, about 70 kg each, want to cross the lake.',
    question: 'Can the raft carry all three without sinking?',
    options: ['Yes, easily', 'No: it can support only about 200 kg extra', 'Yes, wood always floats whatever the load', 'No: wood is denser than water'],
    answer: 1,
    hints: ['Fully submerged, the raft displaces 0.5 m³ of water. What does that water weigh?', '0.5 m³ of water has a mass of 500 kg. The raft itself is 0.5 × 600 = 300 kg.', 'Extra load possible = 500 − 300 kg. Compare with 3 × 70 kg.'],
    explanation: 'Maximum buoyancy = 1000 × 0.5 = 500 kg of water displaced. The logs weigh 300 kg, leaving 200 kg of carrying capacity, less than the 210 kg of passengers, with no safety margin. Two trips, or more logs!',
    visual: { visual: 'buoyancy', step: 1 },
    lessons: ['phys-buoyancy'],
  },
  {
    id: 'lab-needle-compass',
    title: 'A Compass from a Needle',
    skill: 'Magnetism',
    story: 'You stroke a steel sewing needle many times in one direction with a magnet, rest it on a small leaf floating in a still bowl of water, and it slowly turns and settles.',
    question: 'Why does the needle settle pointing roughly north–south?',
    options: ['Water currents push it', 'The magnetised needle lines up with Earth’s magnetic field', 'The Sun’s heat turns it', 'Leaves always point north'],
    answer: 1,
    hints: ['Stroking with a magnet changes the needle itself.', 'A magnetised needle is a tiny magnet with its own north and south ends.', 'Earth itself behaves like a giant magnet.'],
    explanation: 'Stroking aligns magnetic regions in the steel, making the needle a weak magnet. Floating lets it turn freely, so it aligns with Earth’s magnetic field, pointing roughly towards magnetic north (which differs slightly from true north).',
    visual: { visual: 'compass' },
    lessons: ['eng-electric-motor'],
  },
  {
    id: 'lab-which-rock',
    title: 'Finding Limestone',
    skill: 'Chemistry',
    story: 'To start making cement, you need limestone. You have three grey rocks that look alike, and a little vinegar.',
    question: 'How can you identify the limestone?',
    options: ['It is the heaviest', 'A drop of vinegar makes it fizz', 'It floats in water', 'It sticks to a magnet'],
    answer: 1,
    hints: ['Limestone is mostly calcium carbonate.', 'What happens when an acid meets a carbonate?', 'Vinegar contains acetic acid. Watch for bubbles.'],
    explanation: 'Acid + carbonate → salt + water + carbon dioxide. Vinegar fizzes on limestone as CO₂ is released. Geologists use exactly this test, usually with dilute acid.',
    visual: { visual: 'formula', params: { expr: 'acid + CaCO₃ → CO₂ fizz', vars: 'limestone=fizzes;granite=no reaction' } },
    lessons: ['chem-acids-bases', 'mfg-cement-concrete'],
  },
  {
    id: 'lab-rusty-tools',
    title: 'Saving the Tools',
    skill: 'Corrosion',
    story: 'Your precious iron tools are rusting in the damp, salty sea air at camp.',
    question: 'Which is the best simple way to protect them?',
    options: ['Leave them in the sun to stay warm', 'Wipe them dry and coat them with oil or grease', 'Rinse them with sea water every evening', 'Wrap them in wet cloth'],
    answer: 1,
    hints: ['Rust needs two things together.', 'Iron needs both oxygen and water to rust; salt speeds it up.', 'Can you put a barrier between the iron and the air and water?'],
    explanation: 'A film of oil or grease keeps water and oxygen off the metal. Salt water makes rusting faster, so rinsing in sea water is the worst choice.',
    visual: { visual: 'rust', step: 0 },
    lessons: ['chem-rusting'],
  },
  {
    id: 'lab-mountain-rice',
    title: 'Rice on the Mountain',
    skill: 'Pressure',
    story: 'High in the mountains, your rice is still hard after boiling for the usual time, even though the water is bubbling hard.',
    question: 'What is the best explanation?',
    options: ['The water is boiling below 100 °C because air pressure is lower', 'Mountain water contains more salt', 'The fire is colder at altitude', 'Rice grows differently up there'],
    answer: 0,
    hints: ['Bubbling hard doesn’t mean the water is hot enough.', 'What decides the temperature at which water boils?', 'There is less air pressing down at high altitude.'],
    explanation: 'Water boils when its vapour pressure equals the surrounding air pressure. Lower pressure at altitude means boiling happens at a lower temperature, so food cooks slowly. A pressure cooker fixes this.',
    visual: { visual: 'pressure', step: 2 },
    lessons: ['phys-pressure'],
  },
  {
    id: 'lab-lemon-battery',
    title: 'The Lemon Battery',
    skill: 'Electrochemistry',
    story: 'You want to light a tiny LED using lemons. You can push two metal strips into each lemon and wire several lemons in a chain.',
    question: 'Which pair of metal strips will produce a voltage?',
    options: ['Two copper strips', 'Two zinc strips', 'One copper strip and one zinc strip', 'Two plastic strips'],
    answer: 2,
    hints: ['A battery needs a difference between its two terminals.', 'Different metals give up electrons with different eagerness.', 'Identical strips have no difference at all.'],
    explanation: 'Zinc gives up electrons more readily than copper. With the lemon juice as an electrolyte, electrons flow from zinc to copper through the wire. One lemon makes roughly 0.9 V; chaining a few in series can light a small LED.',
    visual: { visual: 'circuit', params: { v: 3, r: 100 } },
    lessons: ['phys-ohms-law', 'chem-rusting'],
  },
  {
    id: 'lab-fake-coin',
    title: 'The Fake Coin',
    skill: 'Logical reasoning',
    story: 'One of 9 identical-looking coins is fake and slightly lighter. You have a simple balance scale with no weights.',
    question: 'What is the fewest weighings that always finds the fake?',
    options: ['1', '2', '3', '4'],
    answer: 1,
    hints: ['Each weighing has three possible outcomes: left heavier, right heavier, or balanced.', 'Split the coins into three groups of three.', 'Weigh group A against group B. Whichever result you see, you know which group of 3 holds the fake.'],
    explanation: 'Weigh 3 vs 3. If one side is lighter, the fake is there; if balanced, it is in the remaining 3. Then weigh 1 vs 1 from that group: the lighter one is fake, or if balanced, it is the third. Two weighings, because 3 × 3 = 9 outcomes.',
    visual: { visual: 'balance' },
    lessons: ['reason-syllogisms'],
  },
  {
    id: 'lab-campfire-seating',
    title: 'Seats by the Campfire',
    skill: 'Arrangements',
    story: 'Five friends (Asha, Bilal, Chen, Devi and Eli) sit on one long bench facing the fire. Bilal sits exactly in the middle. Asha sits at the left end. Chen sits next to Asha. Eli does not sit next to Bilal.',
    question: 'Who sits at the right end?',
    options: ['Chen', 'Devi', 'Eli', 'Bilal'],
    answer: 2,
    hints: ['Number the seats 1 to 5 from the left.', 'Asha is in seat 1, Bilal in seat 3, so Chen must be in seat 2.', 'Devi and Eli take seats 4 and 5, and Eli can’t be next to Bilal.'],
    explanation: 'Seats: Asha 1, Chen 2, Bilal 3. Seats 4 and 5 remain for Devi and Eli. Seat 4 is next to Bilal, so Eli takes seat 5: the right end.',
    visual: { visual: 'seating' },
    lessons: ['reason-syllogisms'],
  },
];
