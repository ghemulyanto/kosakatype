# Kosakatype — Type. Learn. Grow.

**Learn languages, one keystroke at a time.**

Kosakatype is a browser-based 3D keyboard experience for language learners. Press keys on your
physical keyboard, watch the matching keycap on a procedural mechanical keyboard react, and hit
the highlighted target key before the clock runs out. The interaction concept is inspired by
Rive's "Hot Keys" prototype.

The project is currently at **Phase 2 — Visual Fidelity & Gameplay Experience** plus its
**Kosakatype brand identity**. Phase 1 built the layered foundation (pure TypeScript game logic,
input manager, typed events, Threlte scene, procedural 60% ANSI keyboard, HUD, start/pause/
game-over flow). Phase 2 adds a premium mechanical-keyboard look, sculpted keycaps, studio
lighting, an improved camera, richer key visual states, difficulty presets, UI polish, and
procedural Web Audio feedback — without changing the Phase 1 architecture.

## Brand

| Element | Value |
| --- | --- |
| Name | **Kosakatype** (*kosakata* = Indonesian for "vocabulary" + *type*) |
| Tagline | **Type. Learn. Grow.** |
| Descriptor | **Learn languages, one keystroke at a time.** |
| Wordmark | lowercase `kosaka` (white) + `type` (amber) |
| Mark | keycap with amber `k` (`public/favicon.svg`) |
| Core palette | Kosakatype Ink `#070a10`, Spark Amber `#ff9a2b`/`#ffb454`, Electric Blue `#6cc4ff`, Mint `#63e6a8`, Coral `#ff6b7a` |

The brand positions the current keystroke trainer as the foundation of a vocabulary-learning
game. The full analysis, voice, usage rules, product alignment, and future language-mode
concepts live in [docs/brand-guide.md](docs/brand-guide.md).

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
│ TargetGenerator · scoring   │                     │ Layer A — App (Svelte 5)         │
│ difficulty presets          │                     │ GameStore · SoundStore → HUD     │
└─────────────────────────────┘                     │ menus · start/pause/game over    │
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

- `App.svelte` is the composition root: creates `GameEngine`, `GameStore`, and `SoundStore`;
  wires them together; lazy-loads `GameCanvas`; starts/stops the engine; unlocks audio on the
  first gesture; and passes callbacks/props to the UI.
- `GameStore` (`$state` class) mirrors controller events for the UI: status, difficulty, score,
  hits/misses/accuracy, target/last pressed key, timer, result, plus `roundId`/`feedbackId`
  counters that retrigger keyed CSS animations.
- `SoundStore` (`$state` class) owns the mute state and `SoundEngine`, listens to controller
  events, and persists the mute preference.
- `HUD` shows score, time (red under 10 s), accuracy, a large amber target tile, current
  difficulty, last pressed key, feedback pill, sound toggle, pause button, timer bar and the
  transient round-start banner.
- Screens: `StartScreen` (difficulty selector), `PauseScreen`, `GameOverScreen` (difficulty
  label), `SoundToggle`, and `AppLayout` (canvas stage + overlay snippets).

### Layer B — Game logic (plain TypeScript)

Files: `src/game/engine/**`, `src/game/logic/**`, `src/game/config/**`, `src/game/types/**`

- `GameController` owns the state machine (`idle → playing ↔ paused → gameover`), target
  generation, input validation, scoring, and the round timer. `start(config?)` accepts a round
  configuration, so difficulty is just a `GameConfig` supplied at start.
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
  `key:down`, `key:up`, `target:change`, `input:result`, `score:change` (score, delta, hits,
  misses, accuracy), `time:update`, `game:over`.
- The store updates `$state` from low-frequency events; the 3D layer and `SoundStore` subscribe
  imperatively to the same events. The controller remains the single source of truth for stats.
- `key:down`/`key:up` are emitted regardless of game status so the keyboard (and key click
  sound) still reacts on menus and while paused; validation only runs while `playing`.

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
when a round starts. The selected difficulty is kept in `GameStore` for the session.

| Difficulty | Time limit | Points per hit | Target pool |
| --- | --- | --- | --- |
| Easy | 90 s | 10 | letters `KeyA`–`KeyZ` |
| Normal (default) | 60 s | 15 | letters + digits |
| Hard | 45 s | 25 | letters + digits + symbols `- = [ ] \ ; ' , . /` |

- Target pools are derived from the shared keyboard layout, not duplicated lists.
- Target selection still never repeats the previous key.
- Score and accuracy remain controller-owned; restarts keep the currently selected difficulty.
- Flow: Start → Play → Pause (`Esc` / button / hidden tab) → Resume (`Esc` / button) → Restart
  round → Main menu → Game over → Play again. `Enter` starts/restarts when no control is
  focused; on focused buttons the native activation is used.

---

## Audio Implementation

Files: `src/audio/SoundEngine.ts` (pure Web Audio), `src/stores/sound.svelte.ts` (Svelte 5
store), `src/components/ui/SoundToggle.svelte`.

- **Synthesis, no assets**: key press = band-passed noise click + low sine thump; correct =
  two-note rising triangle chime; miss = short filtered sawtooth drop; game start = three-note
  rising arpeggio; game over = four-note descending figure.
- **Autoplay policy**: the `AudioContext` is created lazily inside the first sound-triggering
  user gesture (and also on the first window `pointerdown`/`keydown`, capture once), and
  `resume()` is called if suspended. Failures are swallowed so audio never breaks gameplay.
- **Event mapping** (`SoundStore.connect`): `key:down` → key click, `input:result` → correct or
  miss, `game:start` → start chime, `game:over` → game-over figure. The audio layer imports no
  rendering code, and the game controller knows nothing about sound.
- **Mute**: `SoundToggle` appears in the HUD and in all three menu cards; state persists in
  `localStorage` under `kosakatype:muted` (the legacy `hotkeys:muted` key is read once and
  migrated). Muting gates the master gain and prevents context creation.
- **Replacing with files**: if you later prefer recorded samples, drop them in
  `src/assets/audio/` (e.g. `key-down.mp3`, `correct.mp3`, `miss.mp3`, `start.mp3`,
  `game-over.mp3`) and swap the internals of `SoundEngine` — the store API and event wiring
  stay the same.

---

## Performance Decisions

- **Lazy 3D chunk**: `App.svelte` dynamically imports `GameCanvas.svelte`; the initial app
  chunk is ~77 kB (28 kB gzip) and the lazy 3D chunk (Three.js + Threlte + keyboard) is
  ~780 kB (200 kB gzip). Initial parse/hydration no longer blocks on Three.js, and the vendor
  chunk is cached separately. `build.chunkSizeWarningLimit` is raised to 850 kB in
  `vite.config.ts` to acknowledge this intentional lazy chunk.
- **One frame task**: a single `useTask` in `Keyboard.svelte` updates all 61 keycaps; there is
  no per-key task and no per-frame Svelte state.
- **Geometry reuse**: ~8 distinct keycap geometries (by width) shared across 61 keys; case,
  deck, plinth, LED, floor, and label geometries are created once per instance.
- **Materials**: body/deck/plinth/LED/floor materials are shared; keycaps need individual
  materials for independent animation (61 lightweight `MeshStandardMaterial`s).
- **Textures**: 61 small `CanvasTexture` legends (288 px per world unit, capped at 512), stage
  gradient texture, and one PMREM environment target. All are disposed on unmount.
- **Shadows**: one 2048² shadow map on the key light only; fill/rim lights do not cast.
- **No post-processing**: avoids full-screen passes; reflections come from the cheap PMREM
  sample and native lights.
- **Cleanup**: listeners, store subscriptions, `useTask`s, geometries, materials, textures,
  PMREM target, room environment, and the `AudioContext` are all released on destroy.

---

## Project Structure

```
src/
├── App.svelte                  # Composition root: engine, stores, sound, lazy canvas
├── main.ts                     # Svelte mount entry point
├── app.css                     # Design tokens, reset, shared button/menu styles + animations
├── audio/
│   └── SoundEngine.ts          # Procedural Web Audio synthesis (no Svelte/GOM dependencies)
├── components/
│   ├── hud/
│   │   ├── HUD.svelte          # Score, timer, accuracy, target tile, feedback, banner, sound
│   │   └── TimerBar.svelte     # Remaining-time progress bar
│   ├── menu/
│   │   ├── StartScreen.svelte  # Kosakatype wordmark, tagline, difficulty selector, start
│   │   ├── PauseScreen.svelte
│   │   └── GameOverScreen.svelte
│   ├── ui/
│   │   └── SoundToggle.svelte  # Mute/unmute button (aria-pressed)
│   └── layout/
│       └── AppLayout.svelte    # Canvas stage + UI overlay layout
├── game/
│   ├── engine/
│   │   ├── GameController.ts   # State machine, rules, scoring, timer logic
│   │   └── GameEngine.ts       # Controller + input + tick loop + visibility auto-pause
│   ├── input/
│   │   ├── InputManager.ts     # Window listener lifecycle + normalization
│   │   └── normalize.ts        # KeyboardEvent → KeyCode, native control/dialog guards
│   ├── logic/
│   │   ├── targetGenerator.ts  # Non-repeating random target selection
│   │   └── scoring.ts          # Accuracy calculation
│   ├── config/
│   │   ├── keyboardLayout.ts   # 60% ANSI layout, labels, widths, lookups
│   │   ├── difficulty.ts       # Easy/Normal/Hard presets + target pools + createGameConfig
│   │   └── gameConfig.ts       # Default config (Normal preset)
│   └── types/
│       ├── keys.ts             # KeyDefinition / KeyRow / KeyCode
│       ├── game.ts             # GameStatus, GameConfig, GameResult, InputResult
│       ├── events.ts           # GameEventMap contract
│       └── index.ts
├── three/
│   ├── GameCanvas.svelte       # Threlte <Canvas> + renderer options
│   ├── Scene.svelte            # Background/fog + PMREM environment + scene composition
│   ├── camera/Camera.svelte    # Responsive framing, state angles, portrait offset
│   ├── environment/
│   │   ├── Lighting.svelte     # Ambient, hemisphere, key (shadows), fill, rim
│   │   └── Environment.svelte  # Radial-gradient stage floor
│   ├── keyboard/
│   │   ├── Keyboard.svelte     # Case/deck/plinth/LED + keycaps + event routing
│   │   ├── Keycap.svelte       # Sculpted keycap, legend, press/target/flash animation
│   │   ├── layout.ts           # Key placements, case stack constants, world size
│   │   ├── keyGeometry.ts      # KeycapGeometryLibrary (sculpted shared geometries)
│   │   ├── keyLabel.ts         # CanvasTexture legend generation
│   │   └── types.ts            # KeycapHandle / KeyFeedback
│   └── effects/
│       └── animation.ts        # damp + stepSpring helpers
├── stores/
│   ├── game.svelte.ts          # Svelte 5 $state store bridging events → UI
│   └── sound.svelte.ts         # Mute state + engine lifecycle + event wiring
└── utils/
    ├── emitter.ts              # Typed event emitter
    ├── dom.ts                  # Interactive-element detection for UI shortcuts
    └── dialogFocus.ts          # Svelte attachment: initial focus + Tab trap for dialogs

public/
└── favicon.svg                 # Kosakatype keycap mark

docs/
├── brand-guide.md              # Brand analysis, identity, voice, product alignment
├── brand-roadmap.md            # Brand analysis recap + language-layer proposal + follow-ups
├── phase-1-foundation.md       # Phase 1 report (working title: Hot Keys)
└── phase-2-visual-fidelity.md  # Phase 2 report
```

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

---

## Manual Testing Instructions

1. Run `npm run dev` and open the printed URL (default `http://localhost:5173`).
2. **Start screen**: the Kosakatype wordmark ("kosakatype"), "Type. Learn. Grow.", and "Learn
   languages, one keystroke at a time." are visible above the difficulty selector; the 3D
   keyboard sits behind the card and the Start button is focused. Check the sound toggle.
3. **Start**: press `Enter` or click Start. Verify the camera eases to the gameplay angle, the
   "Round started" banner fades, and the HUD shows the target tile, difficulty chip, score 0,
   time matching the difficulty, accuracy `—`.
4. **Correct input**: hold the target key. The 3D keycap dips, flashes green, the next target
   glows amber, the HUD score increases by the difficulty's points, accuracy becomes 100%, and
   the feedback pill shows "Correct".
5. **Release**: the keycap springs back to rest; no key stays depressed.
6. **Incorrect input**: press a non-target key. It dips and flashes red, the HUD shows "Miss"
   and accuracy drops, and the target does not change.
7. **Pause / resume**: press `Esc` or the Pause button. The overlay appears, the timer freezes,
   and the camera eases to the menu angle. Resume with `Esc`/Enter/Space or the button.
8. **Restart / menu / game over**: pause → Restart round resets score/time; Main menu returns
   to the start screen; let the timer expire to see the game-over summary; Play again starts a
   clean round with the same difficulty; `Enter` on a focused menu button activates that
   button.
9. **Difficulty**: pick Easy (90 s, 10 pts, letters), Normal (60 s, 15 pts, letters+digits), or
   Hard (45 s, 25 pts, symbols included) and confirm the HUD/timer/pool match.
10. **Audio**: click a key or start a round with sound on; toggle sound off and confirm key
    presses are silent and the choice survives a reload.
11. **Responsive**: test 1440×900, 1280×720, 768×1024, and 430×932. The keyboard must be fully
    visible and centered (lower third on portrait), the HUD must not clip, and menus must not
    cover the keyboard on narrow screens.
12. **Console**: no errors or warnings beyond Vite's connection debug logs.

---

## Current Implementation Status

Working and verified in the browser:

- [x] Svelte 5 + TypeScript + Vite + Threlte 8 foundation, `svelte-check` clean
- [x] Multi-part mechanical keyboard body (plinth, case, deck, status LED)
- [x] Sculpted, tapered, dished keycaps with shared per-width geometry library
- [x] Offline CanvasTexture legends with measured sizing and adaptive contrast
- [x] PMREM environment reflections, key/fill/rim lighting, soft shadows, gradient stage floor
- [x] Responsive camera framing (portrait lower-third offset, menu/playing angles)
- [x] Spring press/release, crossfading target glow, correct/wrong flashes, state priority
- [x] Difficulty presets (Easy/Normal/Hard) with differing time, points, and target pools
- [x] Prominent HUD target tile, difficulty chip, animated feedback, score pop, low-time color,
      round-start banner, overlay entrance animations, reduced-motion CSS fallbacks
- [x] Procedural Web Audio feedback with lazy unlock, mute toggle, and persisted preference
- [x] Lazy-loaded 3D chunk, single frame task, instance-owned geometry disposal, full cleanup
- [x] Start/pause/resume/restart/menu/game-over/play-again flow with keyboard shortcuts
- [x] Dialog focus trap, autofocus, inert HUD, and native control activation guards

Known limitations / not implemented

- No automated test suite yet (pure-TS layers remain structured for headless tests).
- Audio is synthesized; volume is fixed and there are no separate pause/resume cues.
- 61 keycap meshes + 61 legend planes (~120 draw calls per pass); instancing and a label
  atlas are future optimizations.
- No `prefers-reduced-motion` handling inside the 3D pulse/flash animations (CSS UI animations
  honor it).
- Difficulty selection is per session; only the mute preference persists.
- Touch devices have no on-screen keyboard fallback (physical keyboard required).
- No GLB assets, pointer camera controls, levels, combos, or persistence beyond mute.
- No ESLint/Prettier/CI configuration.

---

## Suggested Phase 3 Work

1. **Language layer (brand payoff)**: vocabulary decks and word-per-round modes so keystrokes
   spell real vocabulary (e.g. Indonesian ⇄ English word + translation prompts), as outlined in
   [docs/brand-guide.md](docs/brand-guide.md).
2. **Automated tests**: Vitest for `GameController` (difficulty configs, scoring, pause/tick),
   `TargetGenerator`, `InputManager`, `Emitter`; Playwright smoke test for the canvas + flow.
3. **Gameplay depth**: combos/streaks, per-target time pressure, level progression, configurable
   round settings, high-score persistence.
4. **Audio polish**: volume slider, pause/resume cues, optional sample-based engine with
   `src/assets/audio/`, `prefers-reduced-motion`-aware feedback.
5. **Rendering scale**: instanced keycaps and a single legend atlas; consider on-demand
   rendering when idle.
6. **Assets**: Blender/GLB keyboard via `@threlte/gltf` + `@threlte/extras` while keeping the
   `KeycapHandle` contract.
7. **Accessibility & input**: on-screen key fallback for touch devices, optional pointer
   parallax in menus, full reduced-motion support in 3D.
8. **Tooling**: ESLint + Prettier, CI running `check`/`test`/`build`, and a visual regression
   smoke test.

---

## Architectural Decisions

- **Typed emitter instead of Svelte stores as the source of truth.** Game state lives in
  `GameController` (framework-free) and is mirrored into Svelte rune stores for UI; rendering
  and audio subscribe to the same events.
- **`KeyboardEvent.code` as key identity.** Layout mapping is layout-independent.
- **Imperative keycap animation.** Per-frame transform/material updates run in a single
  Threlte `useTask`; no reactive Svelte updates per frame.
- **Difficulty as config, not branching.** `GameController.start(config?)` receives a
  `GameConfig`; presets are plain data in `game/config/difficulty.ts`.
- **`untrack` for static construction props.** `Keycap.svelte` and `Keyboard.svelte` treat
  key code/geometry/status-at-init as construction-time values; the compiler enforces explicit
  intent.
- **Instance-owned geometry library.** `KeycapGeometryLibrary` is created and disposed by
  `Keyboard.svelte`, so HMR or multiple keyboards cannot dispose each other's geometry.
- **PMREM environment instead of extra dependencies.** `RoomEnvironment` is generated once at
  startup for controlled reflections; no HDR download and no post-processing library.
- **CanvasTexture legends over Troika text.** No runtime font fetch; measured layout and
  disposal with each keycap.
- **Explicit `PCFShadowMap`.** Three.js r187 removed `PCFSoftShadowMap`.
- **Lazy 3D chunk with justified warning threshold.** Keeps the initial UI shell small;
  `chunkSizeWarningLimit: 850` documents the intentional Three.js vendor chunk.
- **Audio separated from rules and rendering.** `SoundEngine` is pure Web Audio;
  `SoundStore` maps game events to sounds; context creation is gesture-driven and failures are
  non-fatal.
- **Menu shortcuts yield to controls.** Capture-phase `Enter` handlers skip focused
  interactive elements; `InputManager` skips `Enter`/`Space` on controls and `Tab` inside
  dialogs.
- **Dialog focus as a Svelte attachment.** Autofocus, Tab trap, restore focus; HUD `inert`
  behind open menus; Pause button only rendered while playing.
- **Controller is the single source of truth for stats.** `score:change` carries score, hits,
  misses, accuracy; `connect()` syncs the full snapshot.
- **Auto-pause when tab hidden.** `GameEngine` pauses on `visibilitychange`; tick baseline
  resets on resume.
- **TypeScript 7 content mapper.** Required by `svelte-check` for `.svelte` files.
