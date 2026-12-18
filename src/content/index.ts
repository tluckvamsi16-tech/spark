import type { ContentPack } from './types';
import { Library, type ScenePack } from './library';
import { PACKS, SCENE_PACKS } from './packs';

/** The single content library used by the app, built from bundled packs. */
export const library = new Library(PACKS as ContentPack[], SCENE_PACKS as unknown as ScenePack[]);
