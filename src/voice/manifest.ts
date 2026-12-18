// Placeholder. The build replaces this file with the list of Kai's voice clips
// (see scripts/make_voice.py). Without clips, reels still play silently with
// captions, timed from the text.
export interface Clip {
  src: number;
  ms: number;
}
export const VOICE: Record<string, Clip> = {};
