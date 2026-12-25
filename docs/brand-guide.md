# Kosakatype — Brand Guide

> **Type. Learn. Grow.**  
> Learn languages, one keystroke at a time.

This document defines the brand and explains how it maps onto the product. It is the reference
for UI copy, visual identity, and future language-learning features.

---

## 1. Brand Analysis

### Name

**Kosakatype** = *kosakata* + *type*.

- **Kosakata** is Indonesian for "vocabulary".
- **Type** is both the mechanic (typing) and the product category (a typing experience); it also
  hints at learner types and levels.
- The name is short, ownable, and alliterative (`k` / `t` sounds). It bridges an Indonesian root
  with an internationally understood suffix, which makes it distinctive without feeling generic.
- Pronunciation: *ko-sa-ka-type*.
- Capitalization: **Kosakatype** in prose and metadata; **kosakatype** (lowercase, with `type` in
  amber) in the wordmark lockup.

**Risk to manage:** non-Indonesian speakers will not know *kosakata* on first contact. Never show
the name alone — always pair it with the descriptor "Learn languages, one keystroke at a time."
The split wordmark (`kosaka` + `type`) helps the suffix read as "typing".

### Tagline

**Type. Learn. Grow.**

Three beats that mirror the learning journey:

1. **Type** — the physical act; the game is played on a real keyboard.
2. **Learn** — the content; keystrokes meet vocabulary and language.
3. **Grow** — the outcome; daily practice compounds.

It is used as the small eyebrow line above the wordmark. It should stay capitalised and punctuated
exactly like this (three sentences, three periods).

### Descriptor / Mission

**Learn languages, one keystroke at a time.**

- **Benefit**: learn languages.
- **Mechanism**: one keystroke at a time.
- **Pace**: calm, incremental, low-pressure.

This line sits directly under the wordmark as the primary statement. It is forward-compatible with
future vocabulary decks, word-per-round modes, and multi-language content.

### Audience

- Language learners who touch-type or want to improve their typing.
- Students and young professionals (initial audience: Indonesia and Southeast Asia; English-first
  UI copy).
- Casual players who enjoy short, satisfying keyboard-driven sessions.

### Voice and tone

- **Encouraging, crisp, minimal.** Short sentences and imperatives: "Type. Learn. Grow.",
  "Take a breath", "Time's up", "Round complete".
- **No gamer aggression** — misses are framed as accuracy, not punishment; restarts are instant.
- **Honest about scope** — the current build is the keystroke trainer; the mission points to the
  vocabulary layer in development. Do not claim language courses exist until they ship.

---

## 2. Visual Identity

### Color palette

The dark stage and warm spark-amber carry over from Phase 2. Amber is the color of *the next key*
— the spark of learning.

| Token | Hex | Role |
| --- | --- | --- |
| Kosakatype Ink | `#070a10` | Page background / stage base |
| Surface | `#12161f` | Keyboard case, cards |
| Deck | `#1d2330` | Key deck, keycaps (shadow range `#2a313f`–`#363f50`) |
| Spark Amber | `#ffb454` / `#ff9a2b` | Brand accent, target key, wordmark suffix |
| Ember | `#ff7a12` | Target glow / highlight emissive |
| Electric Blue | `#6cc4ff` | Rim light, focus rings, cool accents |
| Mint | `#63e6a8` | Correct feedback |
| Coral | `#ff6b7a` | Miss feedback / errors |
| Text | `#eef2fb` | Primary copy |
| Muted text | `#8d9ab4` | Secondary copy |

### Logo / mark

- **Wordmark**: `kosaka` (text color) + `type` (Spark Amber), lowercase, heavy weight, tight
  tracking. Used in `src/components/menu/StartScreen.svelte`.
- **App icon / favicon**: `public/favicon.svg` — a rounded keycap on Kosakatype Ink with an amber
  `k` stroke and a small amber status LED, echoing the in-game keyboard.

### Typography

- **Current**: system sans stack for UI; monospace for key legends, target tile, score/timer.
- **Recommendation for next pass**: self-host an open-source geometric sans (e.g. Inter or Space
  Grotesk) plus a mono (e.g. JetBrains Mono) as woff2 assets so the wordmark and CanvasTexture
  key legends are identical across operating systems. Keep fonts local/offline-safe.

### Motion

- Target key pops in, feedback pills pop, menu cards ease in, round banner fades — all fast
  (180–240 ms) and disabled under `prefers-reduced-motion` in CSS.
- 3D spring press + amber pulse + color flash follows the state priority documented in
  `docs/phase-2-visual-fidelity.md`.

### Usage rules

- Keep at least one key-height of clear space around the wordmark.
- Do not recolor `type` away from amber, do not split the name in prose ("Kosaka Type" is
  wrong), and do not translate the wordmark.
- Pair the wordmark with "Type. Learn. Grow." or the descriptor on first contact surfaces
  (landing page, start screen, social cards).
- Amber is reserved for the target/brand emphasis; keep success/error feedback mint/coral.

---

## 3. Product Alignment

The brand promise ("Learn languages, one keystroke at a time.") is now realized by the Phase 3
vocabulary typing mode:

| Brand idea | Current implementation (Phase 3) | Next step |
| --- | --- | --- |
| Type | 3D keyboard, physical key capture; type complete English words, one keycap at a time | Additional language packs and word lists |
| Learn | English word + Indonesian meaning prompt, character-level feedback, Backspace correction | Word review / spaced repetition, more language pairs |
| Grow | Difficulty presets by word length, character accuracy, per-difficulty best scores (`kosakatype:scores`) | Mastery tracking, streaks, level progression |

### How the vocabulary mode works

- Each round loads a non-repeating English word from the difficulty's curated pool (3–5, 6–7 or
  8+ letters) and displays it with its Indonesian meaning.
- The player types the word letter by letter; correct letters mark their tile typed and move the
  amber target highlight on the 3D keyboard to the next letter. Wrong input flashes red and does
  not advance; Backspace steps back without affecting accuracy; control keys are ignored.
- Completing a word awards `pointsPerLetter × word.length` once, then loads the next challenge.
- Best scores per difficulty persist locally under `kosakatype:scores` (versioned schema) and
  appear on the start screen and game-over screen.

### Future language concepts

- **Language packs**: `en → id` is live; add more pairs and a pack selector in the data layer
  (`src/game/vocabulary/`).
- **Translation Prompt**: type the Indonesian word while reading the English prompt, or the
  reverse, driven by the same vocabulary entry model.
- **Word review / pronunciation**: revisit missed words; add word-complete and pronunciation
  audio to `SoundEngine`.

### Honesty rule

Show only what ships. The start screen says "Type the English word that matches the meaning
before the clock runs out. Backspace fixes a typo." Update that line whenever gameplay changes,
and keep future language features described as future until they are implemented.

---

## 4. Implementation Map

| Surface | Where | What |
| --- | --- | --- |
| Page title / meta / OG | `index.html` | Kosakatype name, descriptor, favicon, theme color |
| Favicon | `public/favicon.svg` | Keycap mark with amber `k` |
| Start screen | `src/components/menu/StartScreen.svelte` | Tagline eyebrow, split wordmark, mission line, word-typing hint, difficulty + best scores |
| Vocabulary gameplay | `src/game/vocabulary/**`, `src/components/hud/WordChallenge.svelte` | English → Indonesian word challenges, meaning, letter tiles |
| Package name | `package.json`, `package-lock.json` | `kosakatype` |
| Sound preference key | `src/stores/sound.svelte.ts` | `kosakatype:muted` (migrates legacy `hotkeys:muted`) |
| Best scores key | `src/services/scoreStorage.ts` | `kosakatype:scores` (versioned schema) |
| Project docs | `README.md`, `docs/**` | Brand section, brand guide, phase reports |
