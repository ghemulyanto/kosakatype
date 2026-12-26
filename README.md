# Kosakatype — Type. Learn. Grow.

**Learn languages, one keystroke at a time.**

Kosakatype is a browser-based 3D vocabulary typing game for language learners. Type the English
word that matches the Indonesian meaning, watch each keycap react on a procedural mechanical
keyboard, and complete as many words as you can before the clock runs out. The interaction
concept is inspired by Rive's "Hot Keys" prototype.

The project is currently at **Phase 3 — Vocabulary Typing Experience**, building on Phase 1
(layered foundation) and Phase 2 (mechanical keyboard visuals, game flow, difficulty presets,
procedural audio, responsive layouts). Phase 3 replaces single-character targets with complete
English vocabulary words paired with Indonesian meanings, adds character-level feedback and
Backspace correction, per-difficulty best-score persistence, and Vitest integration tests.

## Brand

| Element | Value |
| --- | --- |
| Name | **Kosakatype** (*kosakata* = Indonesian for "vocabulary" + *type*) |
| Tagline | **Type. Learn. Grow.** |
| Descriptor | **Learn languages, one keystroke at a time.** |
| Wordmark | lowercase `kosaka` (white) + `type` (amber) |
| Mark | keycap with amber `k` (`public/favicon.svg`) |
| Core palette | Kosakatype Ink `#070a10`, Spark Amber `#ff9a2b`/`#ffb454`, Electric Blue `#6cc4ff`, Mint `#63e6a8`, Coral `#ff6b7a` |

The brand promise is now realized through the vocabulary typing mode: each round pairs English
words with Indonesian meanings, one keystroke at a time. The full analysis, voice, usage rules,
product alignment, and future language-mode concepts live in
[docs/brand-guide.md](docs/brand-guide.md).

## Tech Stack

| Concern | Choice |
| --- | --- |
| UI framework | Svelte 5 (runes) |
| Build tool | Vite 8 |
| Language | TypeScript 7 (strict mode) |
| 3D rendering | Threlte 8 (`@threlte/core`) + Three.js 0.187 |
| Audio | Web Audio API (procedural synthesis, no asset files) |
| Styling | Plain CSS with custom properties |
| Type checking | `svelte-check` + `@sveltejs/ts-content-mapper` |

Deliberately **not** used:

- **React / React Three Fiber** — excluded by design.
- **`@threlte/extras`** — nothing needs it yet; keep the dependency surface small.
- **GSAP** — key animation is a frame-rate-independent spring/damp inside the Threlte task
  loop, keeping per-frame work out of Svelte.
- **Post-processing packages** — the product-render look comes from native Three.js PBR
  materials, a PMREM environment map generated from `RoomEnvironment`, and three directional
  lights. No bloom/SSAO pass is needed, so there is no full-screen post-processing cost.
- **Audio assets** — all sounds are synthesized with oscillators and a noise buffer at runtime,
  so there are no downloads and no copyright concerns.

---

## Phase 3 Implementation Summary

- **Vocabulary data model**: `src/game/vocabulary/` holds the entry type (`id`, `word`,
  `meaning`, optional `category`/`difficulty`), 72 curated English → Indonesian entries (24 per
  difficulty: 3–5, 6–7 and 8+ letters) and a non-repeating `VocabularySelector` with an
  injectable RNG.
- **Word-based gameplay**: `GameController` runs a challenge lifecycle
  (`challenge:change`, `challenge:progress`, `word:complete`) instead of single-key targets.
  Correct letters advance, wrong letters count as misses without advancing, Backspace steps back
  without affecting accuracy, control keys (Shift, Enter, Tab, modifiers) are ignored, and
  non-letter character keys count as missed attempts. `target` now means the expected next
  letter, so the 3D keyboard's target highlight works unchanged.
- **Scoring & accuracy**: points are awarded once per completed word
  (`pointsPerLetter × word.length`, preserving the existing 10/15/25 per-letter balance);
  accuracy is character-level (`correct chars / (correct + wrong attempts)`); `wordsCompleted`
  is part of the round result.
- **Challenge UI**: `WordChallenge.svelte` renders uppercase letter tiles (typed / current /
  error-shake / pending), the Indonesian meaning, category, difficulty chip and progress count.
  The HUD center panel now hosts the vocabulary challenge instead of the old single-key target
  tile; stats, pressed key, feedback pill, sound toggle and pause remain.
- **Score persistence**: `ScoreStorage` + `ScoreStore` persist per-difficulty best scores in a
  versioned `localStorage` schema. Best scores appear on the difficulty cards and on the game
  over screen ("New best score!" when beaten). Mute persistence continues to use its own key.
- **Integration tests**: Vitest 5 (`npm test`) with 24 tests covering the controller lifecycle,
  vocabulary data/selector, difficulty configuration/scoring and score storage edge cases.

---

## Phase 2 Implementation Summary

- **Mechanical keyboard body**: three-part case stack — a dark rounded plinth, a thicker
  graphite case, and an inset deck plate — plus a small status LED on the top-right rim that
  changes color/intensity with game state (`idle`, `playing`, `paused`, `gameover`).
- **Sculpted keycaps**: keycap geometry is generated once per key width by shaping a
  `RoundedBoxGeometry` (tapered sides, concave dished top), merging vertices, and recomputing
  smooth normals. A `KeycapGeometryLibrary` instance owns and disposes the cache.
- **Materials**: dark graphite case, slightly lighter deck and keycaps, subtle per-key
  variation in base color/roughness derived from a hash of the key code, controlled reflections
  via a PMREM environment map.
- **Legends**: offline `CanvasTexture` legends with measured font sizing (single characters vs.
  long labels like `Backspace`, `Shift`, `Enter`), higher resolution, anisotropy 8, and adaptive
  ink color that darkens when the key surface turns bright (amber target, green/red flash).
- **Lighting & stage**: key directional light with 2048² shadows, cool fill and blue rim
  lights, hemisphere/ambient fill, and a radial-gradient stage floor that blends into the fog.
- **Camera**: frames the full keyboard including the plinth, adapts to viewport aspect, shifts
  the keyboard to the lower third on portrait screens, and eases between a lower hero angle on
  menus and a slightly steeper gameplay angle.
- **Key interaction**: spring-driven press travel (with a subtle release overshoot), smooth
  crossfading target highlight, one-shot green/red feedback flashes, and a clear visual state
  priority (documented below).
- **Gameplay**: three difficulty presets (`Easy`, `Normal`, `Hard`) selectable on the start
  screen, a prominent target tile with change animation, score pop, low-time warning, feedback
  pills, a "Round started" banner, and animated menu cards (reduced-motion aware).
- **Audio**: procedural Web Audio `SoundEngine` for key press, correct, miss, game start, and
  game over, with a mute toggle in the HUD and menus; the mute preference persists in
  `localStorage` and audio contexts are created only on user interaction.
- **Performance**: the 3D scene is lazy-loaded as its own chunk, keeping the initial app bundle
  small; geometry/material/texture ownership and disposal live with the keyboard components.

---

## Architecture Overview

The app keeps the strict four-layer separation from Phase 1. Dependencies point inward: the
game logic and input layers are plain TypeScript and import neither Svelte, Three.js, nor audio.

```
Physical keyboard
      │  keydown / keyup
      ▼
┌─────────────────────────────┐
│ Layer D — Input             │  InputManager · normalize
│ (src/game/input)            │  event.code → layout keys, filters repeats/modifiers
└──────────────┬──────────────┘
               │  normalized KeyCode
               ▼
┌─────────────────────────────┐        typed events (Emitter<GameEventMap>)
│ Layer B — Game logic        │  ────────────────────────────────────────┐
│ (src/game/engine, logic,    │                                          │
│  config, types)             │                                          ▼
│ GameController · GameEngine │                     ┌──────────────────────────────────┐
│ VocabularySelector · scoring│                     │ Layer A — App (Svelte 5)         │
│ difficulty presets          │                     │ GameStore · SoundStore           │
│ vocabulary datasets         │                     │ ScoreStore → HUD · menus         │
└─────────────────────────────┘                     │ start/pause/game over            │
               │                                    └──────────────────────────────────┘
               │ same typed events
               ▼
┌─────────────────────────────┐        ┌─────────────────────────────┐
│ Layer C — 3D rendering      │        │ Audio (Web Audio)           │
│ (src/three)                 │        │ SoundEngine ← SoundStore    │
│ Keyboard → Keycap + case    │        │ procedural synth + mute     │
└─────────────────────────────┘        └─────────────────────────────┘
```

### Layer A — Application (Svelte 5)

Files: `src/App.svelte`, `src/components/**`, `src/stores/**`, `src/app.css`

- `App.svelte` is the composition root: creates `GameEngine`, `GameStore`, `SoundStore`, and
  `ScoreStore`; wires them together; lazy-loads `GameCanvas`; starts/stops the engine; unlocks
  audio on the first gesture; records results on `game:over`; and passes callbacks/props to the
  UI.
- `GameStore` (`$state` class) mirrors controller events for the UI: status, difficulty, score,
  hits/misses/accuracy, words completed, current vocabulary challenge and typed progress,
  pressed key, timer, result, plus `roundId`/`feedbackId` counters that retrigger keyed CSS
  animations.
- `ScoreStore` (`$state` class) wraps `ScoreStorage` and exposes best scores per difficulty plus
  the "new best" flag for the current round.
- `SoundStore` (`$state` class) owns the mute state and `SoundEngine`, listens to controller
  events, and persists the mute preference.
- `HUD` shows score, time (red under 10 s), accuracy, the vocabulary challenge panel
  (`WordChallenge`: letter tiles, meaning, category, difficulty, progress), last pressed key,
  feedback pill, sound toggle, pause button, timer bar and the transient round-start banner.
- Screens: `StartScreen` (word-typing hint, difficulty selector with best scores),
  `PauseScreen`, `GameOverScreen` (score, new-best badge, words, accuracy, best), `SoundToggle`,
  and `AppLayout` (canvas stage + overlay snippets).

### Layer B — Game logic (plain TypeScript)

Files: `src/game/engine/**`, `src/game/logic/**`, `src/game/config/**`, `src/game/vocabulary/**`,
`src/game/types/**`

- `GameController` owns the state machine (`idle → playing ↔ paused → gameover`), vocabulary
  challenge progression, key classification, scoring, accuracy, and the round timer.
  `start(config?)` accepts a round configuration (`durationMs`, `pointsPerLetter`,
  `vocabulary`), so difficulty is just data supplied at start.
- `VocabularySelector` picks the next entry without repeating the previous one; the curated
  English → Indonesian dataset lives in `src/game/vocabulary/words.ts`.
- `logic/keyInput.ts` classifies layout keys into letters, non-letter character keys and ignored
  control keys; `logic/scoring.ts` holds accuracy and per-letter word scoring helpers.
- Time is injected via `tick(deltaMs)`; `GameEngine` drives it with a 100 ms interval, wires
  `InputManager` to the controller, and pauses a running round when the tab is hidden.
- Difficulty presets live in `src/game/config/difficulty.ts`; the controller knows nothing
  about difficulty names.
- No Svelte, Three.js, or audio imports exist in this layer, so it remains headlessly testable.

### Layer C — 3D rendering (Threlte + Three.js)

Files: `src/three/**`

- `GameCanvas.svelte` mounts Threlte's `<Canvas>` (`PCFShadowMap`, DPR clamped to `[1, 2]`).
- `Scene.svelte` sets background/fog and generates the PMREM environment map from
  `RoomEnvironment` once, disposing the render target, room, and generator on destroy.
- `Camera.svelte` computes the fit distance from the outer plinth size and viewport aspect,
  tracks a damped view direction per game status, and applies a portrait look offset.
- `Environment.svelte` draws the radial-gradient stage floor (CanvasTexture, disposed on
  destroy) that receives shadows.
- `Lighting.svelte` hosts the key/fill/rim directional lights and hemisphere/ambient fill.
- `Keyboard.svelte` builds the plinth/case/deck/LED meshes, owns the `KeycapGeometryLibrary`
  and materials, subscribes to controller events (`key:down`, `key:up`, `target:change`,
  `input:result`, `state:change`), and runs a single `useTask` that updates all keycaps.
- `Keycap.svelte` is the animated keycap (spring press, target highlight, feedback flash,
  legend ink). All per-frame updates write directly to mesh/material values.
- `effects/animation.ts` provides the pure `damp` and `stepSpring` helpers.

### Layer D — Input (plain TypeScript)

Files: `src/game/input/**`

- Captures `keydown`/`keyup`/`blur` on `window` using physical `KeyboardEvent.code`.
- Ignores repeats, Ctrl/Meta/Alt combos, editable targets, keys outside the layout, and native
  activations on controls (`Enter`/`Space` on buttons, `Tab` inside dialogs) so menu keyboard
  navigation is never swallowed.
- De-duplicates held keys and releases all keys on blur/detach; `detach()`/`dispose()` remove
  every listener.

### Layer E — Shared state and communication

- `GameEventMap` (`src/game/types/events.ts`) defines: `game:start`, `state:change`,
  `key:down`, `key:up`, `challenge:change`, `challenge:progress`, `word:complete`,
  `target:change`, `input:result`, `score:change` (score, delta, hits, misses, accuracy,
  wordsCompleted), `time:update`, `game:over`.
- The store updates `$state` from low-frequency events; the 3D layer and `SoundStore` subscribe
  imperatively to the same events. The controller remains the single source of truth for stats.
- `key:down`/`key:up` are emitted regardless of game status so the keyboard (and key click
  sound) still reacts on menus and while paused; gameplay evaluation only runs while `playing`.
- `target:change` now carries the expected next-letter `KeyCode`, so the existing 3D target
  highlight and `input:result` key flashes need no changes for vocabulary gameplay.

---

## Visual Architecture

### Keyboard body

Stacked, all centered at the keyboard origin (y = 0 is the deck top surface):

| Part | Material | Placement |
| --- | --- | --- |
| Plinth | `#070a10`, roughness 0.85, metalness 0.2 | widest, bottom |
| Case | `#12161f`, roughness 0.48, metalness 0.55 | middle, rounded corners r 0.14 |
| Deck | `#1d2330`, roughness 0.42, metalness 0.5 | inset top plate where keycaps rest |
| LED | rounded bar, emissive preset per status | top-right case rim |

All dimensions are derived from the key field size and the constants in
`src/three/keyboard/layout.ts`, so changing the key unit or padding scales the whole body.

### Keycaps

- Layout: the 61-key 60% ANSI layout from `src/game/config/keyboardLayout.ts` is unchanged.
- Geometry: `KeycapGeometryLibrary` builds one geometry per distinct key width:
  `RoundedBoxGeometry` → taper x/z toward the top → concave dish on the top face → merge
  vertices → recompute smooth normals. The library is owned by `Keyboard.svelte` and disposed on
  destroy (no module-global cache).
- Material: per-key `MeshStandardMaterial` (required for independent color/emissive animation),
  base color varied subtly between `#2a313f` and `#363f50` by a hash of the key code, roughness
  varied by ±0.05, metalness 0.06, `envMapIntensity` 0.65.
- Legends: per-key `CanvasTexture` rendered offline with the system sans stack, measured to fit
  each key width (long labels get smaller type), anisotropy 8, drawn on a plane just above the
  top face. No runtime font fetch.

### Materials and lighting

- Dark graphite case + slightly lighter keycaps; environment reflections come from a single
  PMREM map generated from Three's `RoomEnvironment` at intensity 0.22 — no HDR download.
- Key directional light `#fff1dc` (intensity 2.35) casts the only shadow map (2048², ortho
  bounds ±7.5); a cool fill `#8fb4ff` (0.55) and blue rim `#6f9bff` (0.9) separate the keyboard
  from the background; hemisphere 0.32 and ambient 0.08 keep dark areas readable.
- Stage floor is a single large circle with a radial-gradient texture and receives the keyboard
  shadow. Fog (`#070a10`, 26–72) blends the floor edge into the background and is pushed far
  enough that the keyboard is not washed out by the long portrait camera distance.
- Tone mapping is Threlte's default AgX; feedback emissive intensities were tuned down so the
  colors stay saturated under AgX.

### Camera behavior

- Perspective FOV 34°, near 0.1, far 90.
- Fit distance is computed from the plinth width/depth with a 1.08 width margin and a 1.65
  height margin; the keyboard is always fully visible including the case.
- Two view directions: a lower hero angle (`MENU_DIRECTION`) for idle/paused/game-over and a
  slightly steeper angle (`PLAY_DIRECTION`) while playing. Transitions use exponential damping
  (λ 2.6) and never move during a round.
- On portrait viewports (aspect < 0.9) the look target is raised so the keyboard sits in the
  lower third of the screen, below the stacked HUD or a top-aligned menu card.
- Window resize updates the distance and look offset smoothly; the camera is re-applied every
  frame from `useTask` without any Svelte reactive per-frame state.

### Key visual states and priority

`KeycapHandle` exposes `press()`, `release()`, `setTarget(active)`, `flash(kind)`, and
`update(delta)`. States compose with a clear priority:

| Priority | State | Implementation |
| --- | --- | --- |
| 1 (highest) | Feedback flash (`correct` green / `wrong` red) | one-shot `flash = 1`, decays `e^(-8.5·dt)` (~0.35 s); overrides surface color and emissive while active |
| 2 | Press displacement | critically-ish damped spring (stiffness 760, damping 42) toward 0/1, 0.065 travel, small release overshoot clamped to ±~16% |
| 3 | Target highlight | amber surface `#ff9a2b` + pulsing emissive `#ff7a12`, crossfades at λ 10 when target changes |
| 4 | Idle | per-key base color/roughness variation |

Legend ink darkens from white toward `#20160a` as target/flash/press brightness rises, keeping
legends readable on amber, green, and red keys. Press and flash are independent of the target
weight, so a key can be target + pressed + flashing simultaneously and still resolve cleanly.

---

## Gameplay & Difficulty Configuration

Difficulties are defined once in `src/game/config/difficulty.ts`; the UI reads
`DIFFICULTY_DEFINITIONS`, and `App.svelte` builds a `GameConfig` with `createGameConfig(id)`
when a round starts. Each round receives its vocabulary pool from the curated English →
Indonesian dataset in `src/game/vocabulary/words.ts`. The selected difficulty is kept in
`GameStore` for the session.

| Difficulty | Time limit | Points per letter | Vocabulary |
| --- | --- | --- | --- |
| Easy | 90 s | 10 | 3–5-letter words |
| Normal (default) | 60 s | 15 | 6–7-letter words |
| Hard | 45 s | 25 | 8+ letter words |

### Word typing rules

- The HUD shows the English word in uppercase tiles plus its Indonesian meaning. The current
  letter is highlighted; the 3D keyboard's amber target highlight marks the same expected next
  letter.
- **Correct letter**: advances the tile, highlights the key green, increments correct-character
  hits and moves the target to the next letter. Score is not awarded per letter.
- **Wrong letter or non-letter character** (digit, symbol, Space): flashes the key and current
  tile red, increments misses, lowers accuracy, and does not advance progress.
- **Backspace**: steps back one correct letter and moves the highlight/target back. It does not
  count as a hit or a miss and does not change accuracy.
- **Ignored control keys**: Shift, Ctrl/Alt/Meta, Tab, CapsLock, Enter and similar keys animate
  the 3D key and play the key click, but never affect progress, score or accuracy. Enter cannot
  start or restart a round while typing.
- **Word completion**: when the last letter is typed, the word is scored once as
  `pointsPerLetter × word.length` (e.g. Easy `cat` = 30, Normal `banana` = 90, Hard
  `education` = 225), the next non-repeating challenge loads, and the 3D target moves to its
  first letter. Duplicate scoring for the same challenge is not possible.
- **Accuracy**: character-level `correct characters / (correct + wrong character attempts)`
  (`1` before any attempt, shown as `—` in the HUD). Backspace and ignored control keys do not
  count.
- **Scoring balance note**: the Phase 2 per-key values (10/15/25) are preserved as per-letter
  values, but points are only awarded when a complete word is typed. This keeps the existing
  difficulty balance while rewarding whole-word completion.
- Flow: Start → Play → Pause (`Esc` / button / hidden tab) → Resume (`Esc` / button) → Restart
  round → Main menu → Game over → Play again. `Enter` starts/restarts when no control is
  focused; on focused buttons the native activation is used.

### Persistence (localStorage)

| Key | Schema | Notes |
| --- | --- | --- |
| `kosakatype:scores` | `{ "version": 1, "bestScores": { "easy": 0, "normal": 0, "hard": 0 } }` | Written by `ScoreStorage` only when a round score beats the stored best; missing, malformed, outdated-version or invalid values fall back safely to zeros; storage errors are non-fatal. |
| `kosakatype:muted` | `"1"` / `"0"` | Existing sound preference; legacy `hotkeys:muted` is migrated once. |

Best scores appear on the start-screen difficulty cards (when > 0) and on the game-over screen
with a "New best score!" badge when a record is beaten.

---

## Installation

Requirements: Node.js 20.19+ (or 22.12+) and npm. Developed with Node 26.

```bash
npm install
```

> If your shell has `NODE_ENV=production`, npm skips dev dependencies. Use
> `npm install --include=dev`.

## Development Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run check` | Run `svelte-check` (fails on errors and warnings) |
| `npm test` | Run Vitest integration tests |

---

## Deployment (Cloudflare Workers static assets)

Kosakatype is a static Vite single-page app (no backend, no SSR, no client routing). The
`dist/` build is deployed to **Cloudflare** as an assets-only Worker named `kosakatype`
(`wrangler.toml` uses `[assets] directory = "./dist"`). Cloudflare Workers Builds runs
`npm run build` and then `npx wrangler deploy`, which uploads the build output.

Repo-side deployment files:

| File | Purpose |
| --- | --- |
| `.nvmrc` | Pins Node 22 (Vite 8 requires `^20.19` or `>=22.12`) |
| `wrangler.toml` | Worker name `kosakatype`, `[assets]` → `./dist`, SPA not-found handling |
| `public/_headers` | Immutable caching for hashed `/assets/*` + basic security headers (copied to `dist/`) |
| `.github/workflows/ci.yml` | CI: `npm ci`, `npm run check`, `npm test`, `npm run build` on push/PR |

### Git-connected build (recommended)

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Workers** → **Connect to Git**
   (or the existing Worker → Settings → Builds & deployments → Connect).
2. Select the `ghemulyanto/kosakatype` repository, production branch `main`.
3. Build command: `npm run build`. Deploy command: `npx wrangler deploy` (Workers Builds
   default — do not change it to `wrangler pages deploy`).
4. Worker name: `kosakatype` (must match `name` in `wrangler.toml`).
5. Node 22 is read from `.nvmrc`; if the build image ignores it, add environment variable
   `NODE_VERSION=22`. Keep the default install command so devDependencies (Vite, Svelte plugin)
   are installed.
6. Save. Every push to `main` triggers a build and deploy; the site is served at
   `https://kosakatype.<your-subdomain>.workers.dev`.

### Wrangler CLI (direct deploy from your machine)

```bash
npx wrangler login
npm run build
npx wrangler deploy
```

`wrangler deploy` creates or updates the `kosakatype` Worker with static assets from `./dist`.
Validate the config without deploying: `npx wrangler deploy --dry-run`.

### If you created a Cloudflare Pages project instead

Cloudflare Pages does not run `npx wrangler deploy`. Either clear the Pages project's
**Deploy command** so Pages uploads the output directory itself (`dist`), or set it to
`npx wrangler pages deploy dist --project-name kosakatype`. Pages uses
`pages_build_output_dir = "dist"` instead of `[assets]` in `wrangler.toml`. The committed
config targets Workers static assets because the connected Cloudflare build runs
`npx wrangler deploy`.

### Custom domain

Worker → **Settings** → **Domains & Routes** → **Add custom domain** (e.g.
`kosakatype.trimulyanto.com` or `kosakatype.com`) and follow the DNS instructions; Cloudflare
issues TLS automatically when the domain is on Cloudflare DNS.

### Notes

- `not_found_handling = "single-page-application"` makes deep links fall back to `index.html`.
- `/assets/*` files are content-hashed and served with a one-year immutable cache via
  `_headers`; `index.html` and `favicon.svg` are revalidated normally.
- Response compression and HTTP/2/3 are handled by Cloudflare's edge automatically.
- Sound preference (`kosakatype:muted`) and best scores (`kosakatype:scores`) live in the
  player's browser `localStorage`; no server-side storage, bindings or secrets are needed.

---

## Manual Testing Instructions

1. Run `npm run dev` and open the printed URL (default `http://localhost:5173`).
2. **Start screen**: the Kosakatype wordmark ("kosakatype"), "Type. Learn. Grow.", and "Learn
   languages, one keystroke at a time." are visible above the difficulty selector; the 3D
   keyboard sits behind the card and the Start button is focused. Check the sound toggle.
3. **Start**: press `Enter` or click Start. Verify the camera eases to the gameplay angle, the
   "Round started" banner fades, and the HUD shows the vocabulary challenge (word tiles +
   Indonesian meaning), difficulty chip, category, progress `0/N`, score 0, time matching the
   difficulty, accuracy `—`, and the 3D keyboard highlights the word's first letter amber.
4. **Correct letters**: type the word letter by letter. Each correct key dips and flashes green,
   its tile turns amber, the target highlight moves to the next letter, progress updates, and
   accuracy becomes 100%. Score stays 0 until the word is complete.
5. **Release**: keycaps spring back to rest; no key stays depressed.
6. **Wrong input**: press a wrong letter or a digit/symbol/Space. The current tile shakes red,
   the 3D key flashes red, the HUD shows "Miss", accuracy drops, and progress does not advance.
7. **Backspace**: press `Backspace` to step back one correct letter. Progress decreases, the
   target moves back, accuracy is unchanged, and the red error state clears.
8. **Word completion**: finish the word. Score increases by `pointsPerLetter × word.length`
   (Normal 6-letter word = 90), the next word + meaning load, progress resets to `0/N`, and the
   3D target jumps to the new first letter. Completing words never double-scores the same word.
9. **Pause / resume**: press `Esc` or the Pause button. The overlay appears, the timer freezes,
   and the camera eases to the menu angle. Resume with `Esc`/Enter/Space or the button.
10. **Restart / menu / game over**: pause → Restart round resets score/time and loads a fresh
    challenge; Main menu returns to the start screen; let the timer expire to see the game-over
    summary (score, Words, Accuracy, Best, and "New best score!" on a record); Play again starts
    a clean round with the same difficulty.
11. **Difficulty**: pick Easy (90 s, 3–5-letter words, 10 pts/letter), Normal (60 s, 6–7-letter
    words, 15 pts/letter), or Hard (45 s, 8+ letter words, 25 pts/letter) and confirm the
    HUD/timer/word lengths/scoring match.
12. **Persistence**: finish a round, return to the main menu (the difficulty card shows `Best
    N`), reload the page and confirm the best score is restored; toggle sound off, reload, and
    confirm the mute state persists. Inspect `localStorage["kosakatype:scores"]` for the
    versioned schema.
13. **Audio**: click a key or start a round with sound on; toggle sound off and confirm key
    presses are silent and the choice survives a reload.
14. **Responsive**: test 1440×900, 1280×720, 768×1024, and 430×932. The keyboard must be fully
    visible and centered (lower third on portrait), the challenge HUD must not clip even for
    long words, and menus must not cover the keyboard on narrow screens.
15. **Automated tests / console**: `npm test` passes (24 tests); the browser console has no
    errors or warnings beyond Vite's connection debug logs.

---

## Next Phase

1. **More words and languages**: expand the curated English → Indonesian deck, add additional
   language packs and a pack/language selector, and consider a word-review list for mistakes.
2. **Gameplay depth**: combos/streaks, optional per-word time pressure, level progression,
   configurable round settings, and a clearer results breakdown (correct letters, misses,
   words per minute).
3. **Audio polish**: dedicated word-complete cue, volume slider, pause/resume cues, optional
   sample-based engine with `src/assets/audio/`, `prefers-reduced-motion`-aware feedback.
4. **Rendering scale**: instanced keycaps and a single legend atlas; idle shadow updates and
   on-demand rendering when nothing is animating.
5. **Assets**: Blender/GLB keyboard via `@threlte/gltf` + `@threlte/extras` while keeping the
   `KeycapHandle` contract.
6. **Accessibility & input**: self-hosted wordmark/key fonts, on-screen key fallback for touch
   devices, radio semantics for difficulty options, full reduced-motion support in 3D, and the
   small Phase 2 follow-ups (round banner replay on resume, landscape-phone HUD density).
7. **Tooling**: ESLint + Prettier, CI running `check`/`test`/`build`, Playwright E2E smoke test
   for the 3D canvas flow, and visual regression snapshots.

