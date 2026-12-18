# Spark: Project Progress

_Last updated: 18 December 2026 · Explore update · v1.4.0_

## Explore update: what changed
- **Explore anything** removes the limit of hand-made topics. Search & Explore (and the search icon on Reels and Library) shows Spark lessons plus Wikipedia results. Opening a result builds an explainer: an intro card with the article's picture, one card per section (1–2 sentences each), "remember these 3 things", a memory trick, three fill-in-the-blank questions with sensible wrong options, and related topics.
- Kai reads each card aloud with the phone's built-in text-to-speech (free, offline voice engine) and moves on when he finishes; questions wait for you.
- If Spark has its own animated reel on the topic, Explore links straight to it.
- Topics you open are stored for offline reading (30 most recent plus everything you save). Database v3.
- Honest labelling: every explainer names its Wikipedia source and licence and says no AI wrote it.
- 67 automated tests (9 new: section parsing, sentence splitting, memory tricks, quiz building, API parsing, offline cache).
- Not yet verified: live Wikipedia responses on a phone (this build environment cannot reach Wikipedia, so tests use sample responses in the real API format).


## Reels update: what changed
- **Reels feed is now the first tab.** Every lesson plays as a full-screen vertical video: swipe up for the next one, tap to pause. Story-style progress bars, word-by-word subtitles, and a side rail with Voice, Save, Deep dive and Replay.
- **Kai talks.** 332 voice clips generated with the free open-source Kokoro model (voice af_heart), packed into the app (about 10 MB) and working offline. Kai's mouth moves while he speaks. Maths and chemistry symbols are spelled out for the voice (₹, ×, ², CO₂ and so on). A voice switch is on the reel and in You → settings.
- **Every reel ends with a question** that Kai reads out. Answers go into spaced repetition, so reels you get wrong come back in For You.
- **For You plus subject tabs.** For You mixes subjects, slips a review reel in after every three new ones, and puts finished reels last.
- **Library uses tabs** (Maths, Physics & Chem, Body & Life, Space, Tech, Mind) instead of one long list. Each lesson has a play button for its reel.
- Lesson pages have a "Watch as a reel" button. Read mode, Exam Hall, Brain Gym, Kai's Lab and backups are unchanged.
- 58 automated tests (5 new for reels, voice text and feed order).

## Phase 2: what changed
- **Exam Hall:** timed tests and full mocks (Quantitative, Reasoning or Mixed; 10/20/30/50 questions; 30/45/60 s per question or untimed; three difficulty levels; optional −0.25 negative marking). The results screen shows score, accuracy, time, per-topic bars that link to the lesson, your slowest questions and a full review. Exam answers are kept out of the spaced-repetition deck.
- **Question generators:** 26 kinds (percentages, profit and discount, interest, trains, time and work, pipes, ratio, averages, alligation, squares, Pythagoras, circles, cylinders, circle theorems, trig values, number series, coding-decoding, directions, divisibility, blood relations). Every question is original and generated from a seed, and its answer is recomputed independently in the tests (400 seeds per kind). None are presented as official exam questions.
- **8 new animated aptitude lessons** (33 scenes): Ratio & Proportion, Profit & Loss, Time & Work, Averages & Mixtures, Circle Theorems, Mensuration, Coding-Decoding, Blood Relations. They use 11 new animations.
- **Shortcut Lab:** every shortcut in the library, with when to use it, when it fails and a worked example, plus a button that opens the matching speed drill.
- **Brain Gym hub:** a daily challenge, Memory Grid (4×4 pattern recall), Pattern Spotter (10 rounds, 20 s each) and new mental-maths drills (×5, ×25, squares near 50), with best scores saved.
- **Kai's Lab:** 10 problem-solving puzzles (muddy river, cliff height, log raft, needle compass and more), each with three progressive hints, an animation, and links to the lessons behind it. Stars depend on hints used.
- Quest extended to 15 milestones. Database v2 (adds lab progress; existing data migrates automatically and stays in backups).


## Milestone 2: what changed
- **Renamed to Spark**, with an original logo, adaptive Android icon, monochrome icon and splash screen (sources in `assets/brand/`).
- **Kai**, an original young-inventor guide character, appears on Home, in every lesson, in quiz feedback, on the quest map and in About.
- **Animated lessons.** Each lesson opens in **Watch** mode: 4–5 animated scenes with one- or two-sentence captions. The full text moved to an optional **Read** tab.
  - 43 SVG explainer animations, one or more per lesson (e.g. orbit trajectories simulated with real inverse-square gravity, a beating heart with blood changing colour, atoms rearranging in balanced equations, Pythagoras squares, kiln, blast furnace, neuron firing).
  - 179 scenes across 41 lessons.
- **Psychology & the Brain** subject added, with two full lessons: Neurons and Cognitive Biases.
- **Rebuild Civilization quest**: 12 inventions, from Clean Water to the Space Age, unlocked by completing lessons.
- **Signed GitHub builds**: `.github/workflows/build-apk.yml` with a permanent package id `com.sparkscience.app`, a config plugin that signs with your key from secrets, versionCode = run number, and a signature check that rejects debug-signed APKs. Key-creation scripts for Windows and macOS/Linux.
- Reduce-motion setting; home "fascinating today" card now plays its animation.

## Verified (Phase 2)
- 53 automated tests pass; strict typecheck clean; content validator passes for 49 lessons and 212 scenes.
- Every new animation and every new screen was rendered in a browser build and reviewed; layout issues found were fixed.

## Verified (Milestone 2)
- 41 automated tests pass (engines, SQLite persistence, backup, content and scene validation, balanced equations, quest links, signing plugin, WCAG contrast); strict typecheck clean.
- `expo prebuild` generates the expected signing config, versionCode and package id.
- Every scene of every lesson was rendered in a browser build and reviewed frame by frame; layout issues found were fixed.

## Not yet verified
- A full Gradle build has not run in this environment (no Android SDK here). The first GitHub Actions run is the real test.
- Animations have not been run on a physical Android phone. They redraw about 30 times a second through React state, which should be smooth for these small drawings, but performance on low-end phones is unmeasured.
- Lesson content still needs review by independent subject experts before a public release.

## Remaining roadmap (nothing from the brief dropped)
- ~~Phase 2~~ done (see above). Still to add later: more aptitude topics (permutations, probability, data interpretation, seating, syllogisms).
- **Phase 3:** interactive periodic table (118 elements from a verified open dataset), compounds reference, Formula Explorer screen, Experiment Lab, more physics/biology/anatomy/space/psychology lessons, all animated.
- **Phase 4:** How the World Works (ships, aircraft, trains, EVs), remaining manufacturing journeys, appliance breakdowns, Reverse Engineering mode.
- **Phase 5:** visual Knowledge Tree, Ask and Understand (prewritten, clearly not AI), local revision reminders.
- **Phase 6:** device accessibility audit with TalkBack, performance tuning, polish.
