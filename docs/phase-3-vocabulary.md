# Phase 3 — Vocabulary Typing Experience

This document records the Phase 3 implementation of **Kosakatype**: what changed, how the
vocabulary game works, how it was verified, and what remains. It builds on
[phase-1-foundation.md](./phase-1-foundation.md) and
[phase-2-visual-fidelity.md](./phase-2-visual-fidelity.md).

For setup, structure, and the manual test checklist, see the [README](../README.md).

---

## 1. Summary of Changes

- Replaced single-character targets with complete English vocabulary words paired with
  Indonesian meanings.
- Added a dedicated vocabulary data layer (`src/game/vocabulary/`): typed entries, 72 curated
  English → Indonesian words (24 per difficulty), and a non-repeating selector.
- Reworked `GameController` into a word-typing challenge lifecycle: character progression,
  wrong-input handling, Backspace correction, key classification, word-completion scoring and
  words-completed tracking.
- Added character-level accuracy (`correct chars / (correct + wrong attempts)`); the existing
  10/15/25 per-key values became per-letter values awarded once per completed word.
- Added a `WordChallenge` HUD component (letter tiles, current/error states, meaning, category,
  progress) and kept the 3D keyboard's spring/flash/target animations unchanged — `target` now
  means the expected next letter.
- Added a versioned score persistence layer (`ScoreStorage` + `ScoreStore`) storing best scores
  per difficulty in `localStorage`, shown on difficulty cards and the game-over screen with a
  "New best score!" badge.
- Added Vitest 5 integration tests: 24 tests across four files; `npm test` script.
- Preserved the Phase 1/2 architecture: pure TypeScript game logic, typed events, Svelte 5 UI
  stores, Threlte rendering, procedural Web Audio, lazy 3D chunk.

---

## 2. New Files

| File | Purpose |
| --- | --- |
| `src/game/vocabulary/types.ts` | `VocabularyEntry` data model (id, word, meaning, optional category/difficulty) |
| `src/game/vocabulary/words.ts` | 72 curated English → Indonesian entries + `getVocabularyByDifficulty` |
| `src/game/vocabulary/VocabularySelector.ts` | Non-repeating random challenge selection with injectable RNG |
| `src/game/logic/keyInput.ts` | Letter/non-letter character/control key classification helpers |
| `src/services/scoreStorage.ts` | Versioned `localStorage` best-score persistence with safe parsing |
| `src/stores/scores.svelte.ts` | Svelte 5 rune store wrapping `ScoreStorage` + new-best flag |
| `src/components/hud/WordChallenge.svelte` | Letter tiles, meaning, typed/current/error states |
| `vitest.config.ts` | Vitest config (node environment, `src/**/*.test.ts`) |
| `src/game/engine/GameController.test.ts` | 11 controller integration tests |
| `src/game/vocabulary/vocabulary.test.ts` | 5 dataset + selector tests |
| `src/game/config/difficulty.test.ts` | 2 difficulty/scoring tests |
| `src/services/scoreStorage.test.ts` | 6 persistence edge-case tests |
| `docs/phase-3-vocabulary.md` | This report |

## 3. Modified Files

| File | Change |
| --- | --- |
| `src/game/engine/GameController.ts` | Word challenge state machine, key classification, backspace, word scoring, new event emissions, `wordsCompleted` |
| `src/game/types/game.ts` | `DifficultyId`, `GameConfig { durationMs, pointsPerLetter, vocabulary }`, `GameResult.wordsCompleted` |
| `src/game/types/events.ts` | `challenge:change`, `challenge:progress`, `word:complete`; `score:change.wordsCompleted` |
| `src/game/types/index.ts` | Re-exports `DifficultyId` |
| `src/game/config/difficulty.ts` | Presets now supply vocabulary pools and `pointsPerLetter`; descriptions updated |
| `src/game/logic/scoring.ts` | Added `calculateWordScore` |
| `src/stores/game.svelte.ts` | Challenge, typed length, words completed; new event subscriptions; clears error state on Backspace |
| `src/App.svelte` | Creates `ScoreStore`, records results on `game:over`, clears new-best on `game:start`, passes best scores/best props |
| `src/components/hud/HUD.svelte` | Center panel is now the vocabulary challenge; target tile removed |
| `src/components/menu/StartScreen.svelte` | Word-typing hint, Backspace tip, best score per difficulty card |
| `src/components/menu/GameOverScreen.svelte` | Words / Accuracy / Best summary, new-best badge, new props |
| `package.json` / `package-lock.json` | Added `vitest` devDependency and `test` script |
| `tsconfig.json` | Includes `vitest.config.ts` |
| `README.md` | Phase 3 summary, architecture, gameplay/difficulty rules, localStorage schema, manual testing, next phase |
| `docs/brand-guide.md` | Product alignment updated to the shipped vocabulary mode |

Removed: `src/game/logic/targetGenerator.ts` (replaced by `VocabularySelector`).

Untouched: the entire Three.js layer (`src/three/**`), `InputManager`/`normalize` (aside from
existing control activation rules), `SoundEngine`/`SoundStore` wiring, keyboard layout.

---

## 4. Architectural Changes

None to layer boundaries. New pure modules were added to Layer B (`game/vocabulary`,
`game/logic/keyInput`), persistence lives outside the controller and rendering
(`services/scoreStorage.ts` + `stores/scores.svelte.ts`), and the Three.js layer needed no
changes: it already consumes `key:down/up`, `target:change`, `input:result` and
`state:change`, so vocabulary typing reused the existing keycap animations unchanged.

- `GameConfig` now carries `vocabulary: VocabularyEntry[]` instead of `keyPool`. Difficulty is
  still pure data supplied to `GameController.start(config)`.
- `score:change`, `GameResult`, and new events keep the controller as the single source of truth.
- `ScoreStore` records results from `App.svelte` event wiring (`game:start` / `game:over`); the
  controller remains unaware of persistence.

---

## 5. Vocabulary Gameplay Behavior

- Each round starts with a challenge from the difficulty's pool; consecutive challenges never
  repeat the same entry.
- The HUD shows uppercase letter tiles, the Indonesian meaning, category, difficulty, and
  `typed/wordLength` progress. Typed letters turn amber; the current letter has an amber border;
  pending letters are muted; a wrong input shakes the current letter red.
- The 3D keyboard highlights the expected next letter amber (existing target highlight), plays
  the spring press/release animation for the physical key, flashes green on correct characters
  and red on wrong characters.
- **Correct letter**: advance, green flash, hits++, progress update, target moves on.
- **Wrong letter / digit / symbol / Space**: miss++, red flash + error tile, no advance.
- **Backspace**: step back one typed letter, target moves back, no hit/miss and no accuracy
  change; clears the error state.
- **Ignored control keys**: Shift, Ctrl/Alt/Meta, Tab, CapsLock, Enter, etc. animate/click but
  never affect gameplay. Enter cannot start/restart while typing.
- **Word completion**: award points once, emit `word:complete`, load the next challenge
  (progress resets, target moves to the first letter).
- Pause (`Esc`/button/tab hidden) freezes typing and the timer; resume continues; restart/menu/
  game over/play again work as before.

---

## 6. Scoring and Difficulty Changes

| Difficulty | Time | Points per letter | Vocabulary pool |
| --- | --- | --- | --- |
| Easy | 90 s | 10 | 24 words, 3–5 letters |
| Normal (default) | 60 s | 15 | 24 words, 6–7 letters |
| Hard | 45 s | 25 | 24 words, 8+ letters |

- **Word score** = `pointsPerLetter × word.length`, awarded once on completion. The Phase 2
  per-key values (10/15/25) were preserved as per-letter values; awarding on completion rather
  than per key prevents partial words from scoring and matches the word-based objective.
- **Accuracy** = `correct characters / (correct + wrong character attempts)`; `1` with no
  attempts (shown as `—`). Backspace and ignored control keys do not affect accuracy.
- **Duplicate scoring** is impossible: the word completes and advances as soon as the final
  letter is typed; subsequent keys apply to the next challenge.
- `GameResult` includes `wordsCompleted`, shown on the game-over screen.

---

## 7. LocalStorage Schema

| Key | Value | Notes |
| --- | --- | --- |
| `kosakatype:scores` | `{"version":1,"bestScores":{"easy":0,"normal":0,"hard":0}}` | Best score per difficulty. Written only when a round score is strictly higher. Missing, malformed, wrong-version or invalid entries fall back to zeros; storage exceptions are swallowed and the in-memory best still works. |
| `kosakatype:muted` | `"1"` / `"0"` | Sound preference (unchanged; legacy `hotkeys:muted` is migrated once). |

`ScoreStorage` accepts an injectable `StorageLike` so tests cover fake/missing/throwing storage.

---

## 8. Integration Test Coverage and Results

Framework: **Vitest 5.1.2** (compatible with Vite 8; node environment; no DOM/E2E framework).

| Test file | Tests | Coverage |
| --- | --- | --- |
| `src/game/engine/GameController.test.ts` | 11 | Round start/challenge/meaning/target; correct-letter progression and word completion scoring; wrong-letter behavior; no duplicate scoring; Backspace (including at zero and with misses); control-key ignoring and non-letter character misses; pause/resume timer freeze; time-limit game over with words + accuracy; reset to idle; switching round configs with different vocabulary/points |
| `src/game/vocabulary/vocabulary.test.ts` | 5 | Dataset size, unique ids, lowercase a–z words, meanings, difficulty tags; word length bands per pool; selector empty-pool error, non-repeat with full coverage, reset |
| `src/game/config/difficulty.test.ts` | 2 | Preset durations/points/pool association; word score and accuracy helpers |
| `src/services/scoreStorage.test.ts` | 6 | Versioned payload save/restore; only higher scores update; per-difficulty independence; malformed/outdated/invalid storage data; throwing/missing storage; invalid score input sanitizing |

Result: **4 files, 24 tests passed** (`npm test`, ~140 ms).

---

## 9. Performance Observations

- Initial app chunk: 88.86 kB (31.29 kB gzip); lazy 3D chunk unchanged at 779.88 kB
  (200.29 kB gzip); CSS 13.69 kB (3.46 kB gzip). Vitest is a dev-only dependency.
- Vocabulary selection is a small array filter per completed word; the dataset is 72 entries.
- No changes to geometry/material/texture creation or the rendering loop; the 3D layer still
  uses one `useTask`, shared keycap geometry cache, and full disposal.
- Reactive updates remain event-driven; `challenge:progress`/`score:change` fire per keypress
  (not per frame), and timer updates remain at the existing 10 Hz.

---

## 10. Verification

- `npm test`: **24 passed** (4 files).
- `npm run check`: **0 errors, 0 warnings**.
- `npm run build`: **successful** (no warnings; 223 modules).
- Browser manual testing (headless Chromium against the dev server):
  - Start screen copy, word-typing hint, Backspace tip, difficulty descriptions.
  - Normal start: BANANA / pisang challenge; typed letters amber, current tile highlighted, 3D
    target highlight follows the next letter; wrong `x` shows red tile shake + key flash +
    Miss + accuracy 75%; Backspace steps back and clears the error without changing accuracy;
    completing the word scores 90 (6 × 15), loads SCHOOL / sekolah, accuracy 88% (7/8).
  - Hard: EDUCATION completed for 225 (9 × 25), next RESPONSIBLE / bertanggung jawab; error
    state on wrong key, Backspace clears it; pause freezes timer at 43 s and resume continues;
    round expiry shows "ROUND COMPLETE · HARD", 225 pts, "NEW BEST SCORE!", Words 1, Accuracy
    90%, Best 225; Play again restarts with Hard and a fresh challenge.
  - Persistence: `kosakatype:scores` stored as `{"version":1,"bestScores":{"easy":0,"normal":0,"hard":225}}`;
    Hard card shows `Best 225` after reload; mute toggle still persists after reload.
  - Easy: RICE (4 letters) completed for 40 (4 × 10), next DOG.
  - Responsive: 1440×900, 1280×720, 768×1024, 430×932 with a 9-letter Hard word — challenge
    panel fits without horizontal overflow and the keyboard remains visible.
  - Console: no errors (Vite debug logs only).

---

## 11. Remaining Issues and Recommendations for Phase 4

- **Dataset size**: 24 words per difficulty is a solid start but will repeat across rounds;
  expand the curated deck and add more language pairs/pack selection.
- **Word completion feedback**: score updates on completion, but there is no dedicated
  word-complete sound/celebration beyond the final letter's flash; add a distinct cue/effect.
- **Results detail**: game over shows words/accuracy/best; consider correct characters, misses,
  WPM and a review list of missed words.
- **Carried-over Phase 2 follow-ups**: round-start banner replays after pause → resume;
  landscape-phone HUD density (844×390); 3D reduced-motion support; self-hosted fonts.
- **Testing**: no browser/E2E test yet; controller and persistence are covered by Vitest.
- **Tooling**: no ESLint/Prettier or CI workflow yet; add `check`/`test`/`build` CI.
- Dev server was left running for manual testing; no commit was made as part of this phase
  unless requested.
