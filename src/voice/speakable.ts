/**
 * Turns on-screen text (which uses maths and chemistry symbols) into words a
 * text-to-speech voice reads naturally. Used only when generating Kai's voice
 * clips at build time; captions on screen keep their symbols.
 */

const SUB: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };

const WORDS: [RegExp, string][] = [
  [/[“”]/g, '"'],
  [/[‘’]/g, "'"],
  [/…/g, '...'],
  // money: ₹1,200 → 1200 rupees
  [/₹\s?([\d,]+(?:\.\d+)?)/g, '$1 rupees'],
  [/(\d),(\d{3})/g, '$1$2'],
  [/(\d),(\d{3})/g, '$1$2'],
  [/½/g, ' a half'],
  [/¼/g, ' a quarter'],
  [/¾/g, ' three quarters'],
  // chemistry ions, e.g. H⁺ OH⁻
  [/⁺/g, ' plus'],
  [/⁻/g, ' minus'],
  [/²/g, ' squared'],
  [/³/g, ' cubed'],
  [/√\s?(\d+)/g, 'root $1'],
  [/√/g, 'root '],
  [/π/g, ' pi '],
  [/θ/g, ' theta '],
  [/Ω/g, ' ohms'],
  [/(\d)\s?°C/g, '$1 degrees Celsius'],
  [/°/g, ' degrees'],
  [/≈/g, ' about '],
  [/~\s?(?=\d)/g, 'about '],
  [/→|⇒/g, ', gives, '],
  [/↔/g, ' pairs with '],
  [/×/g, ' times '],
  [/÷/g, ' divided by '],
  [/−/g, ' minus '],
  [/(\d)\s?-\s?(\d)/g, '$1 minus $2'],
  [/\+/g, ' plus '],
  [/≥/g, ' at least '],
  [/≤/g, ' at most '],
  [/=/g, ' equals '],
  [/(\d)\s?%/g, '$1 percent'],
  [/%/g, ' percent'],
  [/(\d)\s?:\s?(\d)/g, '$1 to $2'],
  [/(\d)\s?:\s?(\d)/g, '$1 to $2'],
  [/(\d)\s?\/\s?(\d)/g, '$1 over $2'],
  [/\be\.g\./gi, 'for example'],
  [/\bi\.e\./gi, 'that is'],
  [/\bvs\.?\b/gi, 'versus'],
  [/\bkm\/h\b/g, 'kilometres per hour'],
  [/\bm\/s\b/g, 'metres per second'],
];

export function speakable(text: string): string {
  let s = text;
  // chemical formulas: CO₂ → C O 2, H₂O → H 2 O
  s = s.replace(/[A-Z][A-Za-z₀-₉]*[₀-₉][A-Za-z₀-₉]*/g, (tok: string) =>
    (tok.match(/[A-Z][a-z]?|[₀-₉]+/g) ?? [tok]).map((p) => [...p].map((c) => SUB[c] ?? c).join('')).join(' ') + ' ',
  );
  for (const [re, w] of WORDS) s = s.replace(re, w);
  return s.replace(/\s+([,.!?;])/g, '$1').replace(/\s{2,}/g, ' ').trim();
}

/** File-safe key for a voice clip. */
export function voiceKey(...parts: (string | number)[]): string {
  return parts.join('-').replace(/[^a-zA-Z0-9-]/g, '_');
}
