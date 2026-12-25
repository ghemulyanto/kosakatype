# Phase 1 — Technical Foundation

> Historical note: this report was written under the prototype working title "Hot Keys". The
> product is now branded **Kosakatype** (see [brand-guide.md](./brand-guide.md)).

This document summarizes the phase 1 foundation of **Hot Keys**: what was built, where the
important files live, how the layers communicate, what was verified in a real browser, and
what remains for later phases.

For the full project overview, architecture reference, and setup instructions, see the
[README](../README.md).

---

## 1. Scope Delivered

A working browser application with:

- A clean Svelte 5 + TypeScript + Vite architecture
- A functional Threlte / Three.js rendering layer
- A visible procedural 3D keyboard with individual keycaps
- Physical keyboard input detection
- Matching 3D key press animations and target key highlighting
- A basic reactive Svelte HUD plus start, pause, and game-over screens
- Clear separation of responsibilities between input, game logic, application, and rendering
- Cleanup of event listeners, geometries, materials, and textures

---

## 2. Technology Stack

| Concern | Choice |
| --- | --- |
| UI framework | Svelte 5 (runes) |
| Build tool | Vite 8.4 |
| Language | TypeScript 7.1 (strict mode) |
| 3D rendering | Threlte 8 (`@threlte/core`) + Three.js 0.187 |
| Styling | Plain CSS with custom properties |
| Type checking | `svelte-check` + `@sveltejs/ts-content-mapper` |

Deliberately not used in this phase:

- **React / React Three Fiber** — excluded by design.
- **`@threlte/extras`** — nothing in this phase needs it; added later for controls, loaders,
  etc.
- **GSAP** — key press animation is a frame-rate-independent damped update inside Threlte's
  frame loop, keeping per-frame work out of Svelte.
- **GLB assets** — the keyboard is procedural (`RoundedBoxGeometry` keycaps, shared cached
  geometries, per-key `CanvasTexture` legends). No network fetch for fonts or models.

Note: TypeScript 7 requires `@sveltejs/ts-content-mapper` and a `contentMappers` entry in
`tsconfig.json` for `svelte-check` to type-check `.svelte` files.

---

## 3. Layer Responsibilities

### Layer A — Application (Svelte 5)

Files: `src/App.svelte`, `src/components/**`, `src/stores/game.svelte.ts`, `src/app.css`

- `App.svelte` is the composition root: it creates the `GameEngine` and `GameStore`, connects
  them, starts the engine on mount, and disconnects/destroys everything on destroy.
- `GameStore` is a Svelte 5 rune-based class (`$state` fields) that subscribes to controller
  events and exposes reactive UI state: status, score, timer, target key, last pressed key,
  accuracy, and final result.
- Components read the store and invoke controller commands through callbacks. They never see a
  Three.js object.
- Screens: `StartScreen`, `PauseScreen`, `GameOverScreen`, `HUD` (with `TimerBar`) and
  `AppLayout` (stage + overlay snippets).

### Layer B — Game Logic (plain TypeScript)

Files: `src/game/engine/**`, `src/game/logic/**`, `src/game/config/**`, `src/game/types/**`

- `GameController` owns the state machine (`idle → playing ↔ paused → gameover`), target key
  generation, input validation, score/accuracy, and round timing.
- Time is injected via `tick(deltaMs)`; the controller does not own a timer. `GameEngine`
  drives it with a 100 ms `setInterval` and wires `InputManager` to the controller.
- `TargetGenerator` picks random keys from the configured pool without repeating the previous
  key and accepts an injectable RNG for deterministic tests.
- No Svelte or Three.js imports exist anywhere in this layer, so game rules can be tested
  headlessly.

### Layer C — 3D Rendering (Threlte + Three.js)

Files: `src/three/**`

- `GameCanvas.svelte` mounts Threlte's `<Canvas>` (shadows via explicit `PCFShadowMap`, DPR
  clamped to `[1, 2]`).
- `Scene.svelte` sets background/fog and composes `Camera`, `Lighting`, `Environment`, and
  `Keyboard`.
- `Camera.svelte` frames the keyboard and recalculates its distance on viewport size changes
  so the whole board stays visible in landscape and portrait.
- `keyboard/layout.ts` converts the shared 60% keyboard layout definition into world-space
  placements; `keyGeometry.ts` caches shared `RoundedBoxGeometry` instances per key width;
  `keyLabel.ts` draws legends into `CanvasTexture`s.
- `Keycap.svelte` exposes an imperative `KeycapHandle` (`press`, `release`, `setTarget`,
  `update`). Press travel, glow, and color blending are damped per frame inside `update`,
  writing directly to mesh `position.y` and material colors — no Svelte reactive state is
  touched during animation.
- `Keyboard.svelte` subscribes to controller events (`key:down`, `key:up`, `target:change`),
  routes them to the matching `KeycapHandle`, and runs a single `useTask` that updates all
  keycaps. It disposes the base geometry and shared keycap geometry cache on destroy; each
  keycap disposes its own material and label texture/geometry.

### Layer D — Input (plain TypeScript)

Files: `src/game/input/InputManager.ts`, `src/game/input/normalize.ts`

- Attaches `keydown`, `keyup`, and `blur` listeners to `window`.
- Uses physical `KeyboardEvent.code`, making input independent of OS keyboard layout and visual
  mapping.
- Ignores repeat events, Ctrl/Meta/Alt combos, editable targets, and keys outside the layout.
- Prevents default browser behavior for captured keys, de-duplicates held keys, and releases
  all held keys on window blur or detach so keycaps never stick pressed.
- `detach()` / `dispose()` remove every listener.

### Layer E — Shared State and Communication

- `src/utils/emitter.ts` — a tiny typed `Emitter<Events>`.
- `src/game/types/events.ts` — the `GameEventMap` contract: `game:start`, `state:change`,
  `key:down`, `key:up`, `target:change`, `input:result`, `score:change`, `time:update`,
  `game:over`.
- The UI-facing store updates `$state` only from low-frequency events; the 3D layer subscribes
  imperatively and animates outside Svelte's reactivity.
- `key:down` / `key:up` are emitted regardless of game status so the keyboard gives visual
  feedback on menus and while paused. Validation only runs while `playing`.
- `Escape` toggles pause/resume inside the controller and is also animated on the 3D `Esc` key.

### Communication Flow

1. **Input → Logic** — `InputManager` normalizes a physical key event to a layout `KeyCode`
   and calls listeners registered by `GameEngine`, which forwards to
   `GameController.handleKeyDown/handleKeyUp`.
2. **Logic → Everyone (events)** — `GameController` emits typed events through its `Emitter`.
   - `GameStore.connect(controller)` mirrors relevant values into `$state`; Svelte templates
     (HUD, menus) read those values.
   - `Keyboard.svelte` subscribes directly to `key:down`, `key:up`, and `target:change` and
     calls the matching `KeycapHandle`. One `useTask` in `Keyboard.svelte` calls
     `Keycap.update` for each keycap every frame.
3. **UI → Logic (commands)** — Buttons call controller methods (`start`, `pause`, `resume`,
   `reset`) via callbacks passed from `App.svelte`.

Timing is deliberately isolated: `GameController` advances only when `GameEngine` calls
`tick(deltaMs)`, so the rendering loop is never coupled to game time.

---

## 4. Important Files

| File | Purpose |
| --- | --- |
| `src/App.svelte` | Composition root: engine + store wiring, lifecycle |
| `src/main.ts` | Svelte `mount` entry point |
| `src/app.css` | Design tokens, reset, shared button/menu styles |
| `src/stores/game.svelte.ts` | Reactive `$state` store bridging events → UI |
| `src/utils/emitter.ts` | Typed event emitter |
| `src/game/engine/GameController.ts` | State machine, rules, scoring, timer logic |
| `src/game/engine/GameEngine.ts` | Controller + input + tick interval lifecycle |
| `src/game/input/InputManager.ts` | Window listener lifecycle + input normalization |
| `src/game/input/normalize.ts` | `KeyboardEvent` → layout `KeyCode` |
| `src/game/logic/targetGenerator.ts` | Non-repeating random target selection |
| `src/game/logic/scoring.ts` | Accuracy calculation |
| `src/game/config/keyboardLayout.ts` | 60% ANSI layout, labels, widths, lookups |
| `src/game/config/gameConfig.ts` | Round duration, points, target key pool |
| `src/game/types/*` | Key, game, and event type definitions |
| `src/three/GameCanvas.svelte` | Threlte `<Canvas>` + renderer options |
| `src/three/Scene.svelte` | Background/fog + scene composition |
| `src/three/camera/Camera.svelte` | Responsive perspective camera framing |
| `src/three/environment/Lighting.svelte` | Ambient, hemisphere, key light, rim light |
| `src/three/environment/Environment.svelte` | Ground plane |
| `src/three/keyboard/Keyboard.svelte` | Base plate, keycap list, input → animation routing |
| `src/three/keyboard/Keycap.svelte` | Single keycap mesh, legend, press/target animation |
| `src/three/keyboard/layout.ts` | Layout → world-space placements + constants |
| `src/three/keyboard/keyGeometry.ts` | Shared cached `RoundedBoxGeometry` instances |
| `src/three/keyboard/keyLabel.ts` | `CanvasTexture` legend generation |
| `src/three/keyboard/types.ts` | `KeycapHandle` interface |
| `src/three/effects/animation.ts` | Frame-rate-independent damp helper |
| `src/components/hud/HUD.svelte` | Score, timer, accuracy, target, pressed key, pause |
| `src/components/hud/TimerBar.svelte` | Remaining-time progress bar |
| `src/components/menu/StartScreen.svelte` | Start screen + Enter shortcut |
| `src/components/menu/PauseScreen.svelte` | Pause overlay (resume / restart / menu) |
| `src/components/menu/GameOverScreen.svelte` | Result summary + replay / menu |
| `src/components/layout/AppLayout.svelte` | Canvas stage + UI overlay layout |
| `README.md` | Project overview and architecture reference |
| `docs/phase-1-foundation.md` | This document |

---

## 5. Verification Performed

### Static checks

- `npm run check` (svelte-check, fail on warnings): **0 errors, 0 warnings**.
- `npm run build`: succeeds. Bundle is ~836 kB JS (~220.5 kB gzip); Vite emits a >500 kB chunk
  notice because Three.js is bundled in one chunk (candidate for later code splitting).

### Browser checks (headless Chromium against the dev server)

- Start screen renders with the 3D keyboard visible behind it; console clean.
- Pressing `Enter` starts a round without registering a phantom miss
  (`score 0`, `accuracy 100%`, `pressed —`).
- Holding the target key (e.g. `F`): HUD score increases to 10, feedback shows "Correct",
  the pressed key visibly depresses with a blue flash, the target advances, and the new target
  key glows amber.
- Pressing a wrong key: feedback "Miss", accuracy drops, target stays the same.
- `Esc` toggles pause/resume; the HUD Pause button opens the same overlay; timer freezes while
  paused.
- Pause overlay actions: Resume, Restart round (resets score, time, accuracy), Main menu
  (returns to start screen, hides HUD, clears target glow).
- 60 s timer expiry opens the game-over screen with score, hits, misses, accuracy; "Play again"
  resets and starts a new round.
- Portrait viewport (430 × 900): HUD stacks cleanly and the responsive camera keeps the full
  keyboard in frame.
- No page errors; after the shadow-map fix the console contains only Vite connection debug
  messages.

### Isolated module checks (no rendering, via Vite module imports)

- `InputManager` with a fake window target: 3 listeners attached, 0 after detach; duplicate
  keydown while held, repeat events, modifier combos, and unsupported keys are ignored;
  `preventDefault` is called; blur releases held keys; events after detach are ignored.
- `GameController` with deterministic RNG and manual time: non-repeating target sequence,
  wrong key → miss, correct key → score + target advance, `Escape` pause/resume, timer clamped
  at round duration, game-over result `{ score: 10, hits: 1, misses: 1, accuracy: 0.5 }`, all
  expected event types emitted.

---

## 6. Issues Found and Fixed During Verification

1. **Keycaps shifted off-center** — `computeKeyPlacements` mixed key units with world units
   for the row cursor. The cursor now scales by `unit`; keyboard is centered on the base plate.
2. **Enter-to-start registered as a miss** — the menu's window keydown listener mounted before
   the input manager, so Enter both started the game and was scored. Start/Game Over screens now
   listen in the capture phase and call `stopPropagation()`.
3. **`PCFSoftShadowMap` removed in Three.js r187** — Threlte's boolean `shadows` default
   referenced it. `GameCanvas.svelte` now passes `PCFShadowMap` explicitly.
4. **Dev dependencies skipped on install** — the shell environment had `NODE_ENV=production`, so
   `npm install` omitted devDependencies; resolved with `npm install --include=dev` (documented
   in README).
5. **Keycap Svelte compiler warnings** — construction-time props (key identity, size, label)
   are now read through `untrack`, making the static intent explicit and keeping the check
   warning-free.
6. **A11y warnings** — dialog cards changed from `<section role="dialog">` to
   `<div role="dialog">`.

---

## 7. Current Status and Next Steps

Status: foundation complete. The dev server and browser session used for verification were
stopped/closed. No git repository existed in the workspace and none was initialized.

Not implemented yet (intentional for this phase):

- Automated test suite (pure-TS layers are structured for it; Vitest is the recommended next
  step)
- Settings UI (layout and timing live in `src/game/config/`)
- Levels, difficulty ramps, combos, persistence, audio, multiplayer
- GLB / Blender asset pipeline
- Pointer-based 3D interaction

Suggested next steps (detailed in README):

1. Add unit tests for `GameController`, `TargetGenerator`, and `InputManager`.
2. Deepen gameplay: combos, per-key values, difficulty ramp, configurable round length.
3. Add richer 3D feedback effects (ripples, bursts, camera nudge).
4. Add audio cues and a mute toggle.
5. Introduce a GLB keyboard via `@threlte/gltf` + `@threlte/extras` while preserving the
   `KeycapHandle` contract.
6. Add settings and high-score persistence.
7. Consider instanced keycap meshes and code splitting if bundle size / startup time matters.

---

## 8. Review Follow-ups Applied

After a self-review of the foundation, the following improvements were implemented and verified:

- **Dialog accessibility and focus management.** `dialogFocus` (a Svelte attachment in
  `src/utils/dialogFocus.ts`) autofocuses the primary action, traps `Tab` inside the dialog,
  and restores focus on close. The HUD is `inert` behind open menus and its Pause button only
  renders while playing.
- **Menu shortcuts no longer hijack focused controls.** The `Enter` shortcut on the start and
  game-over screens yields to interactive elements, and `InputManager` skips `Enter`/`Space`
  on controls plus `Tab` inside dialogs, so native button activation and keyboard navigation
  always work.
- **Auto-pause when the tab is hidden.** `GameEngine` pauses a running round on
  `visibilitychange` to `hidden`; the tick baseline resets whenever play resumes.
- **Single source of truth for stats.** `score:change` now carries score, hits, misses, and
  accuracy from the controller; the store no longer recounts outcomes, and `connect()` syncs
  the full snapshot. Accuracy displays as `—` until the first input.
- **Clean per-round HUD state.** `game:start` clears `pressedKey`, `lastPressedKey`, and
  `lastInputCorrect`, so a new round never shows the previous round's key.

Verified in the browser: autofocus targets, Tab wrap and in-dialog Tab order, Enter/Space on
focused buttons, Enter on focused "Main menu" navigating instead of restarting, HUD `inert`
and Pause visibility across states, auto-pause on hidden tab, game-over accuracy `—` with no
attempts, and pressed-key reset after restart. `npm run check` (0 errors, 0 warnings) and
`npm run build` both pass.
