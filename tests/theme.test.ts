import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrast, dark, light, type Palette } from '../src/theme/tokens';

function checkPalette(name: string, p: Palette) {
  const pairs: [string, string, string, number][] = [
    ['text/background', p.text, p.background, 4.5],
    ['text/surface', p.text, p.surface, 4.5],
    ['text/surfaceAlt', p.text, p.surfaceAlt, 4.5],
    ['muted/surface', p.textMuted, p.surface, 4.5],
    ['muted/background', p.textMuted, p.background, 4.5],
    ['onPrimary/primary', p.onPrimary, p.primary, 4.5],
    ['onPrimarySoft/primarySoft', p.onPrimarySoft, p.primarySoft, 4.5],
    ['primary/surface (links, icons)', p.primary, p.surface, 4.5],
    ['success/successSoft', p.success, p.successSoft, 4.5],
    ['danger/dangerSoft', p.danger, p.dangerSoft, 4.5],
    ['danger/surface', p.danger, p.surface, 4.5],
    ['warning/surface', p.warning, p.surface, 4.5],
    ['border/surface (non-text UI)', p.border, p.surface, 1.2],
  ];
  for (const [label, fg, bg, min] of pairs) {
    const c = contrast(fg, bg);
    assert.ok(c >= min, `${name} ${label}: ${c.toFixed(2)} < ${min}`);
  }
  for (const [k, v] of Object.entries(p.accents)) {
    const c = contrast(v, p.surface);
    assert.ok(c >= 4.5, `${name} accent ${k} on surface: ${c.toFixed(2)}`);
  }
}

test('light palette meets WCAG AA contrast', () => checkPalette('light', light));
test('dark palette meets WCAG AA contrast', () => checkPalette('dark', dark));
