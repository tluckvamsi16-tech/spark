import type { AccentKey } from '../content/types';

/**
 * Design tokens. Colour pairs were chosen so body text and controls meet
 * WCAG 2.2 AA contrast (4.5:1 for text, 3:1 for UI components) on their
 * intended backgrounds; `tests/theme.test.ts` checks the key pairs.
 */
export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  focus: string;
  accents: Record<AccentKey, string>;
}

export const light: Palette = {
  background: '#F6F7F5',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF1F0',
  border: '#D5DCDB',
  text: '#0F1B2D',
  textMuted: '#4A5568',
  primary: '#2A6B67',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDEDEA',
  onPrimarySoft: '#1D4D4A',
  success: '#276B43',
  successSoft: '#DFF0E5',
  danger: '#B03A34',
  dangerSoft: '#F8E3E1',
  warning: '#86650F',
  focus: '#2A6B67',
  accents: {
    teal: '#2A6B67',
    indigo: '#4655A0',
    amber: '#8A6214',
    rose: '#A0435A',
    green: '#3B774A',
    violet: '#684D9A',
    slate: '#3E5876',
    copper: '#975831',
  },
};

export const dark: Palette = {
  background: '#0B1422',
  surface: '#121E30',
  surfaceAlt: '#1A2840',
  border: '#2A3B55',
  text: '#E8ECEF',
  textMuted: '#A7B2C1',
  primary: '#5FB3AB',
  onPrimary: '#0B1422',
  primarySoft: '#17383A',
  onPrimarySoft: '#BFE5E0',
  success: '#62BF8A',
  successSoft: '#163A28',
  danger: '#E8857D',
  dangerSoft: '#40201F',
  warning: '#D9B45A',
  focus: '#8FD3CC',
  accents: {
    teal: '#5FB3AB',
    indigo: '#929DE3',
    amber: '#D9AE5B',
    rose: '#E392A5',
    green: '#7FC491',
    violet: '#B7A0E3',
    slate: '#94AECD',
    copper: '#DB9E76',
  },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Maximum width for reading content: about 65–75 characters per line at body size. */
export const READING_WIDTH = 680;

export const typeScale = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 25, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 25, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  mono: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
} as const;

export type TypeVariant = keyof typeof typeScale;

// ───── WCAG contrast helpers (used in tests and available for future theming) ─────
function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
