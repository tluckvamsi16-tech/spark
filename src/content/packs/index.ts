/**
 * Registry of bundled content packs. To add a pack: drop a JSON file in this
 * folder, import it here, and run `npm test` to validate it.
 *
 * Static imports are required so the bundler includes the files in the app.
 */
import math from './math.json';
import geometryTrig from './geometry-trig.json';
import reasoning from './reasoning.json';
import physics from './physics.json';
import chemistry from './chemistry.json';
import life from './life.json';
import space from './space.json';
import tech from './tech.json';
import everyday from './everyday.json';
import materials from './materials.json';
import foundations from './foundations.json';
import psychology from './psychology.json';
import aptitude from './aptitude.json';
import scenes from './scenes.json';

export const PACKS = [
  math,
  geometryTrig,
  reasoning,
  physics,
  chemistry,
  life,
  space,
  tech,
  everyday,
  materials,
  foundations,
  psychology,
  aptitude,
];

/** Animated scene scripts, keyed by lesson id. */
export const SCENE_PACKS = [scenes];
