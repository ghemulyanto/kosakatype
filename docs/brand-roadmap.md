# Kosakatype — Brand Analysis & Suggested Roadmap

> Companion to [brand-guide.md](./brand-guide.md). This document records the brand analysis
> behind the Kosakatype identity and the concrete suggestions for the next phase of the product.

---

## 1. Brand Analysis

### 1.1 Name — Kosakatype

- **Construction**: `kosakata` (Indonesian: *vocabulary*) + `type`.
- **Why it works**:
  - Ties the learning subject (vocabulary) directly to the mechanic (typing).
  - "Type" also nods to learner types and levels, so the suffix carries two meanings.
  - Distinctive, short, alliterative (`k` / `t` sounds), easy to spell in lowercase.
- **Pronunciation**: *ko-sa-ka-type* (5 syllables).
- **Capitalization**: **Kosakatype** in prose and metadata; `kosakatype` in the lowercase
  wordmark, with `type` in amber.
- **Risk**: non-Indonesian speakers will not recognize *kosakata* on first contact.
  - Mitigation: never show the name alone — always pair it with the descriptor
    "Learn languages, one keystroke at a time."
  - The split wordmark (`kosaka` + `type`) helps the suffix read as "typing".
- **Do not**: write it as "Kosaka Type", translate the wordmark, or recolor `type` away from
    the amber brand accent.

### 1.2 Tagline — Type. Learn. Grow.

- Three beats mirroring the learning journey:
  1. **Type** — the physical act; the game is played on a real keyboard.
  2. **Learn** — the content; keystrokes meet vocabulary and language.
  3. **Grow** — the outcome; daily practice compounds.
- Used as the small eyebrow above the wordmark; keep the three periods exactly.

### 1.3 Descriptor — Learn languages, one keystroke at a time.

- **Benefit**: learn languages.
- **Mechanism**: one keystroke at a time.
- **Pace**: calm, incremental, low-pressure.
- Forward-compatible with vocabulary decks, word-per-round modes, and multi-language content.

### 1.4 Voice and tone

- Encouraging, crisp, minimal. Short imperatives: "Type. Learn. Grow.", "Take a breath",
  "Time's up", "Round complete".
- No gamer aggression: misses affect accuracy, not punishment; restart is instant.
- Honest about scope: the current build is the keystroke trainer. Keep the gameplay line
  ("Hit the glowing key before the clock runs out.") until a vocabulary mode ships.

### 1.5 Visual identity summary

| Element | Value |
| --- | --- |
| Kosakatype Ink | `#070a10` — page/stage base |
| Surface / case | `#12161f` |
| Deck / keycaps | `#1d2330` / `#2a313f`–`#363f50` |
| Spark Amber | `#ffb454` / `#ff9a2b` — brand accent, target key, `type` |
| Ember | `#ff7a12` — target glow |
| Electric Blue | `#6cc4ff` — rim light, focus rings |
| Mint / Coral | `#63e6a8` / `#ff6b7a` — correct / miss feedback |
| Wordmark | `kosaka` (text color) + `type` (amber), lowercase heavy weight |
| Mark | keycap with amber `k` and status LED (`public/favicon.svg`) |

---

## 2. Suggested Next Phase — The Language Layer

The brand promise ("Learn languages, one keystroke at a time.") becomes real when a round teaches
vocabulary instead of random keys. Suggested implementation, ordered:

### 2.1 Core gameplay concept — Word Sprint

- **Prompt**: show a vocabulary word with its meaning (e.g. `rumah` — *house*).
- **Target key**: the next letter of the word.
- **Loop**: correct key advances to the next letter; completing the word scores the word and
  loads the next one; wrong key counts as a miss and keeps the current letter.
- **HUD addition**: a compact word/translation prompt card (current word, progress dots or
  underlined typed prefix, meaning) above or beside the target tile; target tile shows the next
  letter in amber as today.
- **Why it fits the architecture**: `TargetGenerator` and the keycap states already operate on
  `KeyCode`s. A new pure-TS `WordSession` / `VocabularySequencer` can sit between prompt data
  and the controller, then emit the same `target:change` / `input:result` / `score:change`
  events. Rendering and audio need almost no changes.

### 2.2 Content model

- **Language packs**: `WordPack { id, sourceLang, targetLang, name, words: WordEntry[] }`.
- `WordEntry { term, translation, romanization?, example? }`.
- Start with **Indonesian → English** (matches the brand root) and **English → Indonesian**;
  the pack list is data, not code.
- Difficulty maps to word length and/or time:
  - Easy: 3–4 letter words, 90 s
  - Normal: 5–6 letter words, 60 s
  - Hard: 7+ letter words, 45 s (or include accented characters if a pack needs them)
- Keep the existing target-pool difficulty presets as a "Key Drill" mode so Phase 2 gameplay
  remains available.

### 2.3 Prompt & UI surfaces

- Start screen: add a **Mode** selector above difficulty — `Key Drill` (current) and
  `Word Sprint` (new), plus a **Language pack** selector when a language mode is active.
- HUD: prompt card with the word, translation, and typed progress; target tile keeps the amber
  next-letter display.
- Game over: summarize words completed in addition to score/hits/misses/accuracy.
- Audio: a soft completion chime when a word is finished (extend `SoundEngine`).

### 2.4 Data flow sketch

```
WordPack (config/data)
   └─ WordSession (pure TS)
        ├─ current word / letter index / translation
        ├─ nextKey(): KeyCode            → controller target
        └─ submitKey(code): advance|miss → score:change / input:result / word:complete
```

- Everything stays framework-free in `src/game/**` and is unit-testable headlessly.
- New events: `word:change`, `word:complete`, `word:progress` added to `GameEventMap`; the store
  mirrors them into the Svelte UI; the 3D layer keeps consuming `target:change` / `input:result`.

### 2.5 Open questions to decide before building

1. Should the player type the source word (`rumah`) or the translation (`house`)?
   Recommendation: type the **target-language word** while reading the source prompt, so each
   round reinforces spelling in the language being learned.
2. Is a translation shown immediately, or revealed after the word is typed (recall mode)?
   Recommendation: show the meaning as a hint; offer a "recall" variant later.
3. Should case matter? Recommendation: lowercase-only words in v1; shift keys are not part of
   the target pool.
4. Accented characters (é, ñ, ü) — skip in v1 (ANSI layout only); include a romanized fallback in
   the data model for future layouts.
5. Word source: curated JSON bundles with attribution, stored in `src/content/words/`.

---

## 3. Brand Polish Suggestions

1. **Self-host a font**: bundle an open-source geometric sans (e.g. Inter or Space Grotesk) and
   a mono (e.g. JetBrains Mono) as woff2 assets; wait for `document.fonts.load()` before drawing
   CanvasTexture legends so keycaps and wordmark are identical across OSes and offline-safe.
2. **Social / share assets**: add an `og-image` (1200×630) with the wordmark, tagline, and a
   screenshot of the 3D keyboard; the OG meta tags are already in `index.html`.
3. **Wordmark refinement**: consider a slightly custom `k` ligature/keycap motif in the wordmark
   once a bundled font is in place; keep the lowercase split and amber `type`.
4. **App icon set**: current favicon is SVG; add `favicon-32.png` / `apple-touch-icon.png` for
   older platforms if the game is distributed as a PWA.
5. **Copy consistency**: use "Kosakatype" in `<title>`/docs, "kosakatype" in the wordmark;
   keep "Type. Learn. Grow." and the descriptor together on first-contact surfaces.
6. **Landing / about**: a short "Why Kosakatype" panel later can tell the *kosakata* origin story
   — it makes the name memorable for non-Indonesian audiences.

---

## 4. Technical Follow-Ups (from Phase 2 review)

Recommended fixes before or alongside the language layer:

1. **Round-start banner replays on pause → resume** (`HUD.svelte`): render the banner keyed by
   `roundId` outside the `status === 'playing'` conditional so it only plays when a round
   actually starts.
2. **Landscape-phone layout**: the HUD stacks on `max-width: 920px` and menu cards top-align on
   `max-width: 820px`; on short-landscape viewports (e.g. 844×390) the stacked HUD can cover the
   keyboard and the start card scrolls. Add short-height media queries / compact HUD.
3. **Strict `KeyCode` union**: make `KEYBOARD_LAYOUT` `as const` and derive
   `type KeyCode = (typeof KEYBOARD_LAYOUT)[number][number]['code']`; this also strengthens the
   vocabulary layer's key types.
4. **Reduced motion in 3D**: honor `prefers-reduced-motion` for the amber pulse, camera angle
   easing, and flashes (CSS animations already honor it).
5. **Automated tests + CI + lint**: Vitest for `GameController`, `TargetGenerator`,
   `InputManager`, `Emitter`, and the future `WordSession`; Playwright smoke test; ESLint +
   Prettier; GitHub Actions running `check`, `test`, `build`.
6. **Loading polish**: the lazy 3D chunk is imported immediately in `App.svelte`; add a `.catch`
   fallback message and a short fade-in for the canvas instead of an abrupt pop-in.
7. **Idle rendering**: disable shadow map auto-update unless keys are animating and consider
   skipping `Keycap.update` for settled keys.
8. **Texture/geometry scaling**: label atlas + shared label planes in preparation for more
   keys/word prompts; consider instanced keycaps when the scene grows.
9. **Audio**: verify the first-gesture start chime in a manual test, add a volume control, and a
   word-complete cue for the vocabulary layer.
10. **Focus order re-check**: after moving the sound toggle to the menu corner, re-verify
    Tab/Shift+Tab/Enter order; consider radio semantics for the difficulty selector.
11. **Accessibility**: single polite live region for target + feedback; optional on-screen key
    fallback for touch devices.
12. **Test coverage for the current brand/UI**: title, meta, favicon, wordmark text, storage-key
    migration (`hotkeys:muted` → `kosakatype:muted`).

---

## 5. Suggested Order of Work

1. Fix the Phase 2 review items that affect current UX (banner replay, landscape HUD, focus
   re-check, loading fallback).
2. Add automated tests + lint/CI so the language layer lands on a safety net.
3. Build the **Word Sprint** language layer (data model → `WordSession` → HUD prompt card →
   start-screen mode/language selectors → audio cue).
4. Brand polish: self-host fonts, OG image, icon set, copy pass.
5. Rendering/performance scale: label atlas, shadow updates, idle rendering.
