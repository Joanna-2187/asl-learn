# AI Log

Record of changes made with Claude Code.

## 1. Setup and hosting

- Node 22 (`.nvmrc`, `engines`) and an exact MediaPipe version, with its wasm and hand model copied into `public/mediapipe/` on install, so nothing is loaded from a CDN. The loader falls back from GPU to CPU.
- `vercel.json` sets a camera-only Permissions-Policy and a strict CSP.
- Assests made automatically. 

## 2. New scorer

- Replaced the rule-based scorer with joint-angle features compared against a template per letter, plus a margin check against look-alikes (A/S/E/T/M/N, U/V/R, K/V/P, G/H, I/Y, O/C). Messages say what to change, for example "curl your index finger more".
- Templates come from the ASL-Now dataset (MIT) via `tools/evaluate.ts`. On a proxy split it passes 86.6% of correct signs (target 90%) and 2.4% of look-alikes (limit 10%). 


## 3. Reference media
- Each letter shows a swipeable slider: image, then the GIF on a black background.

## 4. v1.1 features

- J and Z are practice-only (self-graded); no motion scoring.
- Review mode (ts-fsrs, 15 cards per session), look-alike drills, ghost overlay, left-hand setting, progress download and restore, About page.
- Progress is versioned (v2) and old saves are migrated.
- Tests pass and the build works. Not tried with a camera; the left-hand setting is a manual toggle and MediaPipe's handedness label was not checked.

## 5. Cleanup

- Removed the old scorer, unused geometry helpers, per-letter finger and palm data, and unused files. Simplified the README.

## 6. Numbers

- **Kaggle dataset (rejected):** tried the Kaggle ASL hand-signs images for 0-9. They have skeletons drawn on them and look stretched; hands were found in only 17% even after cleaning, and most digits had 0-1 usable images. Nothing from it is in the app.
- **Cards for 0-10:** `src/data/numbers.ts` holds a description per number. Photos for 1-10 were cropped from a supplied sheet into `public/references/numbers/`.
- **Two reference slides:** the black-and-white drawing comes first, then the photo (`ReferenceMedia.tsx`). The drawings are cropped Enchanted Learning flashcards in `public/references/numbers/line/`, rotated upright and scaled to match the alphabet images. Check that site's terms before sharing the app publicly. 10 has no drawing; 0 has no photo. A missing slide hides itself.
- **Camera feedback:** signs are self-graded unless their data file says `scored: true`; all of 0-10 now are.
  - 1-9: rules in `src/scoring/numberScore.ts` (which fingers are up or curled, which fingertip the thumb touches, all relative to palm size), because there is no landmark dataset for digits. Hints say what to change, for example "curl your ring finger down".
  - 0: reuses the letter O template.
  - 10: thumbs-up (fingers curled, thumb out) plus a twist; the thumb direction must swing at least 30 degrees within 1.5 seconds (`createTenScorer`).
- **Tests:** `numberScore.test.ts` uses real hand landmarks taken from the reference photos (`numberFixtures.json`). Each number passes its own photo and fails every other number's.
- **Not verified:** thresholds come from one photo per number, and 10's twist from a simulated rotation. Nothing was tried with a live camera or other hands, so expect to tune the constants at the top of `numberScore.ts`.

## 7. Family and Time of Day

- **How2Sign (rejected):** sentence-level clips only (no per-word timestamps), 31 GB minimum download, research-only licence.
- **Cards:** `src/data/family.ts` (mom, dad, brother, sister, baby, aunt, uncle, grandpa, grandma) and `src/data/daytime.ts` (morning, noon, afternoon, night/evening, midnight), each with a description and handshape/palm tips. All self-graded. The "Daytime" tab is now labelled "Time of Day".
- **Reference drawings:** supplied Lifeprint black-and-white GIFs in `public/references/<category>/line/`, shown as the first slide (as numbers do). Afternoon's drawing is a best guess; one arrowed variant of it was left out. Noon and midnight have none yet.
- **Photo loops:** Lifeprint (Dr. Bill Vicars) video frames from a local `lifeprint-static/signjpegs` folder, resized to 360 px max (JPEG q85, 24-52 KB per sign) into `public/references/<category>/frames/<slug>/N.jpg`, played on a 600 ms loop when the data file sets `frames: N`. Every sign has one except Noon, which has no frames in that folder. Morning mixes two clips (arm flat, then raised), so the background shifts slightly.
- Check Lifeprint's terms before sharing the app publicly.
