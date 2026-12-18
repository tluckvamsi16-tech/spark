// Writes every line Kai speaks to .voice/script.json for scripts/make_voice.py.
import { mkdirSync, writeFileSync } from 'node:fs';
import { library } from '../src/content/index';
import { voiceLines } from '../src/voice/script';

const lines = voiceLines(library.lessons);
mkdirSync('.voice', { recursive: true });
writeFileSync('.voice/script.json', JSON.stringify(lines, null, 1));
console.log(`Wrote ${lines.length} voice lines to .voice/script.json`);
