# Spark ⚡

**See how everything works, why it works, and how everything connects.**

Spark is an offline-first Android science app (React Native + Expo + TypeScript). Every lesson is an **animated walkthrough** narrated by **Kai**, an original young-inventor guide. A full written deep dive is there when you want it. Finish lessons to **rebuild civilization**, from clean water to the space age.

No account, no server, no ads, no internet needed for learning, ₹0 running cost.

---

## Build the APK on GitHub (updates install over the old app)

Android installs a new APK **over** the existing app, keeping all progress, only if:

1. the **package name** is the same: `com.sparkscience.app` (set in `app.json`; **never change it**),
2. it is signed with the **same key** every time,
3. its **versionCode** is higher than the installed one (the workflow does this automatically from the run number).

### One-time setup

**1. Create your permanent signing key** (do this once, on your PC). `keytool` ships with Android Studio and with any Java JDK.

Windows (PowerShell, in the project folder):

```powershell
.\scripts\create-upload-key.ps1 -Keytool "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"
```

macOS / Linux:

```bash
./scripts/create-upload-key.sh
```

It asks for a password and creates `spark-upload.jks` plus `spark-upload.jks.base64.txt`.

> ⚠️ **Back up `spark-upload.jks` and its password somewhere safe** (e.g. a password manager or cloud drive). If you lose them, you can never publish an update that installs over the existing app. Never commit them to Git; `.gitignore` already blocks them.

**2. Push the project to a GitHub repository** (private is fine):

```bash
git init && git add . && git commit -m "Spark"
git branch -M main
git remote add origin https://github.com/<you>/spark.git
git push -u origin main
```

**3. Add four secrets** in GitHub → your repo → **Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `SPARK_KEYSTORE_BASE64` | the entire contents of `spark-upload.jks.base64.txt` |
| `SPARK_KEYSTORE_PASSWORD` | the password you chose |
| `SPARK_KEY_ALIAS` | `spark` |
| `SPARK_KEY_PASSWORD` | the same password |

### Every build

Push to `main` (or open **Actions → Build Android APK → Run workflow**). In about 15–25 minutes the APK appears:

- under the run's **Artifacts**, and
- as a **GitHub Release** named `Spark build N`, which is easy to download on your phone.

Open the APK on your phone to install. Later builds install as **updates** with your progress intact.

The workflow typechecks, runs all tests, builds a release APK, then **verifies the APK is not signed with a debug key**. If the secrets are missing, it stops with a clear error rather than producing an APK that couldn't update.

*Moving to a new repository later?* Run numbers restart at 1. Set an Actions **variable** `VERSION_CODE_OFFSET` (e.g. `1000`) so version codes keep increasing.

---

## Develop locally

```bash
npm install
npm start          # scan the QR code with Expo Go on Android
npm run typecheck  # app + tests
npm test           # 53 tests
```

Tests use Node's built-in test runner and `node:sqlite`, so persistence is tested against a real SQLite database.

---

## What's inside

- **Explore anything:** search any topic in the world. Spark fetches the free Wikipedia article (Simple English first, then English), and turns it into short swipeable cards that Kai reads aloud with the phone's own voice. Each topic also gets "remember these 3 things", a memory trick (first letters of a list, or a key-word chain), three fill-in-the-blank questions, and related topics. Opened topics are kept for offline reading, and you can save favourites. This is ordinary text processing on the phone, not AI, and every article is credited to Wikipedia (CC BY-SA 4.0). Needs internet the first time you open a topic.
- **Reels (the first tab):** every lesson is a full-screen, swipeable short video. Kai explains it out loud while the animation plays and the subtitles light up word by word. Each reel ends with a question; wrong answers bring the reel back later. Tabs: For You (mixed, with reviews) plus Maths, Physics & Chem, Body & Life, Space, Tech and Mind. Tap the animation to pause.
- **Watch mode:** 49 lessons, each with 4–5 animated scenes, short captions and Kai's commentary. Tap the animation to replay it. The **Reduce motion** setting shows still frames.
- **Read mode:** the full 12-step lesson: what, analogy, how, why, formulas, examples, shortcuts, misconceptions, quiz, connections, advanced, revision.
- **Kai's quest, Rebuild Civilization:** 15 milestones unlocked by completing lessons.
- Quizzes with explanations, spaced repetition (SM-2), mistake review, Brain Gym mental maths, offline search, bookmarks, progress, light/dark themes, text size, backup and restore.
- **Exam Hall:** timed tests and mocks built from original, generated questions, with negative marking, topic analysis and full review.
- **Shortcut Lab**, **Brain Gym** (Memory Grid, Pattern Spotter, daily challenge, speed drills) and **Kai's Lab** (10 puzzles with progressive hints).
- 28 subjects mapped, including Psychology & the Brain.

### How the animations work

`src/visuals/` holds 54 hand-built SVG explainers (react-native-svg). Each one is a pure function of time and a `step`: a clock ticks about 30 times a second, and the picture is redrawn from it. That makes the animations deterministic and identical on Android, iOS and web, and easy to add. Lessons reference visuals by id in `src/content/packs/scenes.json`, and the content validator rejects unknown ids, missing scenes, or overly long captions.

### Kai's voice

Kai's voice is made with **Kokoro**, a free, open-source text-to-speech model (Apache-2.0), using the `af_heart` voice. The GitHub build turns every line Kai says into a small MP3 (`scripts/make_voice.py`) and packs them into the APK, so the app speaks fully offline with no paid service. The first build takes about 20 extra minutes to make all the clips; later builds reuse them and only voice new or changed lines. To make them on your own computer: `pip install kokoro-onnx soundfile` then `npm run voice`.

### Adding a lesson

1. Write the lesson in a pack in `src/content/packs/` (schema: `src/content/types.ts`).
2. Add ≥4 scenes to `scenes.json` using existing visuals, or add a new visual to `src/visuals/` and `ids.ts`.
3. Run `npm test`. It checks structure, equations (must balance), shortcuts, relations and scenes.

---

## Costs, honestly

| Item | Cost |
|---|---|
| Running the app | ₹0, everything is on the phone |
| GitHub Actions builds | Free for public repos; private repos get a monthly free-minutes allowance (each build uses roughly 15–25 min) |
| Google Play listing (optional) | One-time US$25 |

## Licences

App code MIT. Lesson text CC BY 4.0, checked against open references (mostly OpenStax, CC BY 4.0). Kai and the Spark logo are original artwork in this repository.
