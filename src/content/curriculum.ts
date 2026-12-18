import type { Subject, SubjectGroup } from './types';

/**
 * The full curriculum map. Subjects marked NEW were added beyond the original
 * brief because they connect strongly to the app's goal of understanding how
 * the world works.
 *
 * `plannedTopics` is the syllabus outline. It is shown to users so they can
 * see what each subject will cover; lessons are added through content packs.
 */
export const SUBJECTS: Subject[] = [
  // ───────────── Mathematics & Reasoning ─────────────
  {
    id: 'arithmetic',
    title: 'Arithmetic & Mental Maths',
    group: 'Mathematics & Reasoning',
    description: 'Numbers, percentages, ratios and the fast mental methods behind competitive-exam speed.',
    icon: 'calculator-outline',
    accent: 'teal',
    phase: 2,
    plannedTopics: [
      'Fractions, decimals and percentages', 'Ratios and proportions', 'Averages', 'Profit, loss and discounts',
      'Simple and compound interest', 'Mixtures and alligation', 'Time and work', 'Pipes and cisterns',
      'Speed, time and distance', 'Relative speed, trains, boats and streams', 'Races and circular tracks',
      'Vedic multiplication', 'Squares, cubes and roots', 'Divisibility rules', 'Approximation and estimation',
    ],
  },
  {
    id: 'algebra',
    title: 'Algebra',
    group: 'Mathematics & Reasoning',
    description: 'The language of unknowns: equations, functions, exponents and logarithms.',
    icon: 'git-branch-outline',
    accent: 'indigo',
    phase: 2,
    plannedTopics: [
      'Linear equations', 'Inequalities', 'Polynomials and factorisation', 'Quadratic equations',
      'Functions and graphs', 'Exponents', 'Logarithms', 'Arithmetic and geometric sequences', 'Series',
    ],
  },
  {
    id: 'geometry',
    title: 'Geometry & Mensuration',
    group: 'Mathematics & Reasoning',
    description: 'Shapes, angles, theorems, areas and volumes, with exam shortcuts.',
    icon: 'triangle-outline',
    accent: 'indigo',
    phase: 2,
    plannedTopics: [
      'Lines and angles', 'Triangle properties', 'Congruence and similarity', 'Pythagoras and triples',
      'Quadrilaterals and polygons', 'Circle theorems: chords, tangents, secants', 'Coordinate geometry',
      'Area and perimeter', 'Surface area and volume', 'Geometric constructions',
    ],
  },
  {
    id: 'trigonometry',
    title: 'Trigonometry',
    group: 'Mathematics & Reasoning',
    description: 'Ratios of triangles that let surveyors, engineers and navigators measure the unreachable.',
    icon: 'analytics-outline',
    accent: 'indigo',
    phase: 2,
    plannedTopics: [
      'The six ratios', 'Standard angle values', 'Identities', 'Compound, double and half angles',
      'Heights and distances', 'Inverse trigonometry', 'Trigonometric equations', 'Graphs', 'Surveying',
    ],
  },
  {
    id: 'advanced-math',
    title: 'Calculus, Probability & Statistics',
    group: 'Mathematics & Reasoning',
    description: 'Rates of change, accumulation, chance and data: the maths of modern science.',
    icon: 'stats-chart-outline',
    accent: 'indigo',
    phase: 5,
    plannedTopics: [
      'Limits', 'Differentiation', 'Integration', 'Matrices', 'Vectors', 'Permutations and combinations',
      'Probability', 'Statistics and distributions', 'Number theory', 'Mathematical proof',
    ],
  },
  {
    id: 'reasoning',
    title: 'Logical Reasoning',
    group: 'Mathematics & Reasoning',
    description: 'Series, syllogisms, arrangements and puzzles: structured thinking for exams and life.',
    icon: 'extension-puzzle-outline',
    accent: 'violet',
    phase: 2,
    plannedTopics: [
      'Number and letter series', 'Coding and decoding', 'Blood relations', 'Direction sense',
      'Seating arrangements', 'Syllogisms', 'Statements, assumptions and conclusions', 'Analogies',
      'Classification', 'Non-verbal reasoning', 'Constraint puzzles', 'Data interpretation',
    ],
  },
  {
    id: 'finance',
    title: 'Money Maths & Economics', // NEW
    group: 'Mathematics & Reasoning',
    description: 'Interest, inflation, loans, investing basics and how markets set prices.',
    icon: 'cash-outline',
    accent: 'green',
    phase: 4,
    plannedTopics: [
      'Compound interest and the rule of 72', 'Inflation and real returns', 'Loans and EMIs',
      'Budgeting', 'Risk and diversification', 'Supply and demand', 'GDP and national accounts',
      'Taxes', 'Scams and too-good-to-be-true returns',
    ],
  },

  // ───────────── Physical Sciences ─────────────
  {
    id: 'physics',
    title: 'Physics',
    group: 'Physical Sciences',
    description: 'Motion, forces, energy, waves, electricity and the laws that govern them.',
    icon: 'magnet-outline',
    accent: 'teal',
    phase: 3,
    plannedTopics: [
      "Motion and Newton's laws", 'Gravity, mass and weight', 'Momentum', 'Friction', 'Work, energy and power',
      'Pressure, density and buoyancy', 'Fluid mechanics and Bernoulli', 'Heat and thermodynamics',
      'Sound and waves', 'Light and optics', 'Electricity and circuits', 'Magnetism and electromagnetism',
      'Motors, generators and transformers', 'Relativity', 'Quantum physics fundamentals', 'Atomic and nuclear physics',
    ],
  },
  {
    id: 'chemistry',
    title: 'Chemistry',
    group: 'Physical Sciences',
    description: 'Atoms, bonds, reactions and the 118 elements that make up everything.',
    icon: 'flask-outline',
    accent: 'amber',
    phase: 3,
    plannedTopics: [
      'Atomic structure', 'The periodic table (all 118 elements)', 'Chemical bonding', 'Balancing equations',
      'Stoichiometry and the mole', 'Acids, bases and salts', 'Oxidation and reduction', 'Electrochemistry',
      'Organic chemistry', 'Inorganic chemistry', 'Industrial chemistry', 'Everyday compounds',
    ],
  },

  // ───────────── Life Sciences & the Human Body ─────────────
  {
    id: 'biology',
    title: 'Biology',
    group: 'Life Sciences & the Human Body',
    description: 'Cells, genes, evolution, microbes, plants and ecosystems.',
    icon: 'leaf-outline',
    accent: 'green',
    phase: 3,
    plannedTopics: [
      'Cells', 'DNA, RNA and proteins', 'Genetics and inheritance', 'Evolution', 'Microbiology: bacteria and viruses',
      'Immunity', 'Photosynthesis and respiration', 'Plants', 'Ecology and food chains', 'Biodiversity', 'Biotechnology',
    ],
  },
  {
    id: 'anatomy',
    title: 'Human Anatomy & Physiology', // EXPANDED
    group: 'Life Sciences & the Human Body',
    description: 'Every organ system: how your body is built and how its parts work together.',
    icon: 'body-outline',
    accent: 'rose',
    phase: 3,
    plannedTopics: [
      'Body organisation: cells to systems', 'Skeletal system', 'Muscular system', 'Joints and biomechanics',
      'Circulatory system and the heart', 'Blood', 'Respiratory system', 'Digestive system', 'Liver and metabolism',
      'Urinary system and kidneys', 'Nervous system', 'The brain', 'Endocrine system and hormones',
      'Lymphatic and immune system', 'Integumentary system: skin, hair, nails', 'Reproductive system',
      'The eye and vision', 'The ear, hearing and balance', 'Taste, smell and touch', 'Sleep', 'Ageing',
    ],
  },
  {
    id: 'health',
    title: 'Health, Nutrition & First Aid', // NEW
    group: 'Life Sciences & the Human Body',
    description: 'Food chemistry, exercise physiology, how medicines and vaccines work, and basic first aid.',
    icon: 'medkit-outline',
    accent: 'rose',
    phase: 4,
    plannedTopics: [
      'Macronutrients and energy', 'Vitamins and minerals', 'Hydration', 'Exercise physiology',
      'How medicines work', 'Antibiotics and resistance', 'How vaccines work', 'Hygiene and germ theory',
      'First aid fundamentals (reviewed by qualified sources)', 'Reading a nutrition label',
    ],
  },

  // ───────────── Earth & Space ─────────────
  {
    id: 'space',
    title: 'Space & Astronomy',
    group: 'Earth & Space',
    description: 'Planets, stars, galaxies, orbits, rockets and the evidence behind cosmology.',
    icon: 'planet-outline',
    accent: 'slate',
    phase: 3,
    plannedTopics: [
      'The solar system', 'Orbits and satellites', 'Rockets', 'How stars shine', 'Life cycles of stars',
      'Black holes', 'Galaxies and nebulae', 'The Big Bang and cosmology', 'Exoplanets', 'Space telescopes',
      'Why the night sky is dark', 'GPS and relativity',
    ],
  },
  {
    id: 'earth',
    title: 'Earth, Oceans & Weather',
    group: 'Earth & Space',
    description: 'Plate tectonics, volcanoes, oceans, the atmosphere and the water cycle.',
    icon: 'earth-outline',
    accent: 'teal',
    phase: 4,
    plannedTopics: [
      'Earth’s layers', 'Plate tectonics', 'Earthquakes', 'Volcanoes', 'Rocks and minerals', 'Oceans and currents',
      'Tides', 'Salinity', 'The atmosphere', 'Clouds, rain and the water cycle', 'Thunderstorms and lightning',
      'Cyclones', 'Climate', 'Maps and geography',
    ],
  },
  {
    id: 'environment',
    title: 'Environment & Sustainability', // NEW
    group: 'Earth & Space',
    description: 'Energy systems, the carbon cycle, pollution, recycling and how to weigh environmental trade-offs.',
    icon: 'sunny-outline',
    accent: 'green',
    phase: 4,
    plannedTopics: [
      'The carbon cycle', 'Greenhouse effect', 'Energy sources compared', 'Air and water pollution',
      'Recycling and the circular economy', 'Life-cycle analysis', 'Soil and land use', 'Conservation',
    ],
  },

  // ───────────── Technology & Civilization ─────────────
  {
    id: 'everyday',
    title: 'Everyday Science',
    group: 'Technology & Civilization',
    description: 'Why the sky is blue, why ice floats, why soap works: the science in ordinary moments.',
    icon: 'bulb-outline',
    accent: 'amber',
    phase: 1,
    plannedTopics: [
      'Light and colour in daily life', 'Kitchen chemistry', 'Heat and cooking', 'Water and its oddities',
      'Cleaning chemistry', 'Weather you can see', 'Sound around you',
    ],
  },
  {
    id: 'engineering',
    title: 'How the World Works: Machines & Transport',
    group: 'Technology & Civilization',
    description: 'Ships, submarines, aircraft, trains, cars, lifts and the engineering behind them.',
    icon: 'construct-outline',
    accent: 'copper',
    phase: 4,
    plannedTopics: [
      'Ships and stability', 'Submarines', 'Aircraft and lift', 'Jet engines', 'Trains and signalling',
      'Cars and engines', 'Electric vehicles', 'Bicycles and gears', 'Helicopters', 'Rockets', 'Elevators and escalators',
      'Bridges and structures', 'Simple machines',
    ],
  },
  {
    id: 'appliances',
    title: 'Electricity & Appliances',
    group: 'Technology & Civilization',
    description: 'Power plants, the grid, and how fans, fridges, microwaves and phones actually work.',
    icon: 'flash-outline',
    accent: 'amber',
    phase: 4,
    plannedTopics: [
      'Power generation', 'Solar panels', 'Wind turbines', 'The electrical grid', 'Transformers', 'Electric motors',
      'Refrigerators and air conditioners', 'Washing machines', 'Microwave ovens', 'Induction cooktops', 'LEDs',
      'Chargers and inverters', 'Batteries',
    ],
  },
  {
    id: 'technology',
    title: 'Electronics & Communication',
    group: 'Technology & Civilization',
    description: 'Semiconductors, transistors, chips, radio, Wi-Fi, GPS and the internet.',
    icon: 'hardware-chip-outline',
    accent: 'slate',
    phase: 4,
    plannedTopics: [
      'Semiconductors', 'Transistors', 'Microprocessors', 'Memory and storage', 'Sensors', 'Radio waves',
      'Wi-Fi and Bluetooth', 'Mobile networks', 'The internet', 'GPS', 'Robotics and control systems',
      'Cybersecurity fundamentals', 'Artificial intelligence fundamentals',
    ],
  },
  {
    id: 'computing',
    title: 'Computer Science & Algorithms', // NEW
    group: 'Technology & Civilization',
    description: 'Binary, logic, algorithms and how software turns instructions into action.',
    icon: 'code-slash-outline',
    accent: 'violet',
    phase: 4,
    plannedTopics: [
      'Binary and number systems', 'Logic gates', 'Algorithms and complexity', 'Sorting and searching',
      'Data structures', 'How programs run', 'Encryption basics', 'Compression',
    ],
  },
  {
    id: 'materials',
    title: 'From Raw Materials to Civilization',
    group: 'Technology & Civilization',
    description: 'How clay, limestone, ore, sand and oil become bricks, concrete, steel, glass and plastic.',
    icon: 'cube-outline',
    accent: 'copper',
    phase: 4,
    plannedTopics: [
      'Clay to brick', 'Limestone to cement', 'Cement to concrete', 'Iron ore to steel', 'Sand to glass',
      'Crude oil to plastics', 'Silicon to chips', 'Raw materials to batteries', 'Wood to paper', 'Cotton to fabric',
      'Copper, aluminium, titanium, tungsten', 'Alloys', 'Composites and carbon fibre', 'Fertilisers', 'Rubber',
    ],
  },
  {
    id: 'survival',
    title: 'First-Principles Technology', // NEW
    group: 'Technology & Civilization',
    description: 'Rebuilding from scratch: safe water, fire, tools, food preservation and the earliest technologies.',
    icon: 'flame-outline',
    accent: 'copper',
    phase: 4,
    plannedTopics: [
      'Making water safe', 'The science of fire', 'Simple machines and levers', 'Stone, bronze and iron ages',
      'Food preservation', 'Rope, wheels and pulleys', 'Telling time and direction from the sky', 'Early medicine',
    ],
  },
  {
    id: 'agriculture',
    title: 'Food & Agriculture Science', // NEW
    group: 'Technology & Civilization',
    description: 'Soil, fertiliser, crops, fermentation and how the world is fed.',
    icon: 'nutrition-outline',
    accent: 'green',
    phase: 4,
    plannedTopics: [
      'Soil science', 'The nitrogen cycle and fertilisers', 'Irrigation', 'Plant breeding', 'Fermentation',
      'Food preservation chemistry', 'Cooking chemistry: Maillard reaction and caramelisation',
    ],
  },

  // ───────────── Mind, Method & Society ─────────────
  {
    id: 'method',
    title: 'Scientific Method & Critical Thinking', // NEW
    group: 'Mind, Method & Society',
    description: 'How to test ideas, read evidence, spot bad statistics and avoid fooling yourself.',
    icon: 'search-circle-outline',
    accent: 'violet',
    phase: 2,
    plannedTopics: [
      'The scientific method', 'Controls and variables', 'Correlation versus causation', 'Reading graphs honestly',
      'Probability and risk', 'Cognitive biases', 'Logical fallacies', 'Evaluating sources', 'Fermi estimation',
    ],
  },
  {
    id: 'mind',
    title: 'Learning, Memory & the Mind', // NEW
    group: 'Mind, Method & Society',
    description: 'How memory works and the evidence-based techniques that make learning stick.',
    icon: 'sparkles-outline',
    accent: 'violet',
    phase: 2,
    plannedTopics: [
      'How memory works', 'Spaced repetition', 'Retrieval practice', 'Interleaving', 'Sleep and learning',
      'Attention and focus', 'Memory palaces', 'Problem-solving strategies', 'Habits',
    ],
  },
  {
    id: 'psychology',
    title: 'Psychology & the Brain', // NEW
    group: 'Mind, Method & Society',
    description: 'How neurons, perception, emotion and thinking shortcuts shape what we do.',
    icon: 'happy-outline',
    accent: 'rose',
    phase: 3,
    plannedTopics: [
      'Neurons and the nervous system', 'Cognitive biases', 'Perception and illusions', 'Emotion and stress',
      'Motivation and habits', 'Sleep and dreams', 'Child development', 'Personality', 'Social psychology',
      'Decision-making', 'Mental health basics', 'How therapy works',
    ],
  },
  {
    id: 'measurement',
    title: 'Units, Measurement & Estimation', // NEW
    group: 'Mind, Method & Society',
    description: 'SI units, conversions, significant figures, error and quick back-of-envelope estimates.',
    icon: 'speedometer-outline',
    accent: 'slate',
    phase: 3,
    plannedTopics: [
      'The SI system', 'Unit conversions', 'Dimensional analysis', 'Significant figures', 'Measurement error',
      'Scientific notation', 'Orders of magnitude', 'Scientific constants',
    ],
  },
  {
    id: 'history',
    title: 'History of Science & Invention', // NEW
    group: 'Mind, Method & Society',
    description: 'How key discoveries happened, who made them, and what each one made possible next.',
    icon: 'time-outline',
    accent: 'amber',
    phase: 5,
    plannedTopics: [
      'Fire, agriculture and metallurgy', 'Ancient mathematics', 'The scientific revolution', 'The industrial revolution',
      'Electricity and the modern world', 'Germ theory and medicine', 'The atomic age', 'The information age',
    ],
  },
];

export const SUBJECT_GROUPS: SubjectGroup[] = [
  'Mathematics & Reasoning',
  'Physical Sciences',
  'Life Sciences & the Human Body',
  'Earth & Space',
  'Technology & Civilization',
  'Mind, Method & Society',
];

const subjectMap = new Map(SUBJECTS.map((s) => [s.id, s]));

export function getSubject(id: string): Subject | undefined {
  return subjectMap.get(id);
}
