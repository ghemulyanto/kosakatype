# Phase 2 — Visual Fidelity & Gameplay Experience

> Historical note: this report was written under the prototype working title "Hot Keys". The
> product is now branded **Kosakatype** (see [brand-guide.md](./brand-guide.md)); the mute
> storage key is now `kosakatype:muted` with migration from `hotkeys:muted`.

This document records the Phase 2 implementation of **Hot Keys**: what changed, how the visual
and gameplay systems work, what was verified in the browser, and what remains. It builds on the
Phase 1 foundation described in [phase-1-foundation.md](./phase-1-foundation.md).

For the living overview, setup instructions, and manual test checklist, see the
[README](../README.md).

---

## 1. Objectives

Make the game visually polished, immersive, and enjoyable while preserving the Phase 1 layered
architecture (pure TypeScript game logic, input layer, typed events, Svelte 5 UI, Threlte/Three
rendering):

- Premium mechanical keyboard look: case, keycaps, materials, legends
- Product-render lighting and environment
- Responsive, well-composed camera
- Mechanical key press/release, target highlight, correct/incorrect feedback with clear state
  priority
- Configurable difficulty foundation (time limit, scoring, target pool)
- Improved HUD and UI feedback presentation
- Optional procedural audio feedback with mute
- Performance review and bundle-size reduction
- Manual browser verification across desktop, laptop, tablet, and mobile portrait

---

## 2. Summary of Changes

- **Keyboard body**: three-part case stack (plinth, case, deck) plus a status LED whose color
  and intensity follow game state.
- **Sculpted keycaps**: keycap geometry shaped from `RoundedBoxGeometry` (tapered sides,
  concave dished top, merged vertices, smooth normals). A `KeycapGeometryLibrary` instance owns
  and disposes the shared per-width geometry cache.
- **Materials & legends**: graphite case, lighter deck/keycaps, subtle per-key color and
  roughness variation, offline `CanvasTexture` legends with measured font sizing and adaptive
  dark ink on bright keys.
- **Lighting & stage**: PMREM environment map from Three's `RoomEnvironment`, key/fill/rim
  lighting, 2048² soft shadow, radial-gradient stage floor, pushed-out fog.
- **Camera**: full-plinth fit, lower-third offset on portrait viewports, damped transition
  between menu hero angle and steeper gameplay angle.
- **Key states**: spring press/release, crossfading amber target highlight, green/red one-shot
  feedback flashes, explicit priority order.
- **Gameplay**: Easy / Normal / Hard presets, difficulty selector, prominent animated target
  tile, score pop, low-time warning, feedback pills, round-start banner, menu card animations.
- **Audio**: procedural Web Audio synthesis for key press, correct, miss, game start, and game
  over; lazy gesture-based unlock; mute toggle in HUD and menu cards; persisted preference.
- **Performance**: lazy-loaded 3D chunk; instance-owned geometry; shared materials; single
  per-frame task; documented chunk size threshold.

---

## 3. Files Created and Modified

### Created

| File | Purpose |
| --- | --- |
| `src/game/config/difficulty.ts` | `DifficultyId`, presets, target pools, `createGameConfig` |
| `src/audio/SoundEngine.ts` | Procedural Web Audio synthesis (no Svelte/Three imports) |
| `src/stores/sound.svelte.ts` | Mute state, persistence, engine lifecycle, event wiring |
| `src/components/ui/SoundToggle.svelte` | Accessible mute/unmute button |

### Modified

| File | Change |
| --- | --- |
| `src/App.svelte` | Lazy canvas chunk, `SoundStore` wiring, difficulty-aware `startRound`, audio unlock |
| `src/stores/game.svelte.ts` | Difficulty state, `roundId`/`feedbackId`, difficulty label |
| `src/game/engine/GameController.ts` | `start(config?)` accepts a round configuration |
| `src/game/config/gameConfig.ts` | Default config now built from the Normal preset |
| `src/three/Scene.svelte` | New background/fog, PMREM environment setup and disposal |
| `src/three/camera/Camera.svelte` | Case-aware fit, state-based directions, portrait look offset |
| `src/three/environment/Lighting.svelte` | Rebalanced ambient/hemisphere/key/fill/rim lights |
| `src/three/environment/Environment.svelte` | Radial-gradient stage floor texture + disposal |
| `src/three/keyboard/Keyboard.svelte` | Plinth/case/deck/LED, geometry library, flash routing |
| `src/three/keyboard/Keycap.svelte` | Spring press, target/flash composition, adaptive legend ink |
| `src/three/keyboard/layout.ts` | New gap, keycap, case, plinth constants, floor height |
| `src/three/keyboard/keyGeometry.ts` | Sculpted keycap builder + `KeycapGeometryLibrary` |
| `src/three/keyboard/keyLabel.ts` | Higher-res, measured legend textures |
| `src/three/keyboard/types.ts` | `KeyFeedback` and `flash(kind)` on `KeycapHandle` |
| `src/three/effects/animation.ts` | Added `stepSpring` alongside `damp` |
| `src/components/hud/HUD.svelte` | Target tile, difficulty chip, feedback pills, banner, sound toggle |
| `src/components/menu/StartScreen.svelte` | Difficulty selector, corner sound toggle |
| `src/components/menu/PauseScreen.svelte` | Corner sound toggle |
| `src/components/menu/GameOverScreen.svelte` | Difficulty label in eyebrow, corner sound toggle |
| `src/app.css` | Menu keyframes, narrow-screen card alignment, menu corner style |
| `vite.config.ts` | `chunkSizeWarningLimit: 850` for the intentional lazy Three.js chunk |
| `README.md` | Full Phase 2 documentation, manual test checklist, status |

No new npm dependencies were added.

---

## 4. Architectural Changes

No layer boundaries were moved. Phase 1 separation is preserved:

- **Game logic** stays plain TypeScript. Difficulty is pure data (`GameConfig`) passed to
  `GameController.start(config?)`; the controller has no knowledge of difficulty names. Stats
  remain controller-owned (`score:change` carries score, hits, misses, accuracy).
- **Input** stays independent of rendering and unchanged in contract; it still skips native
  control activations (`Enter`/`Space` on buttons, `Tab` inside dialogs).
- **Rendering** subscribes imperatively to controller events (`key:down`, `key:up`,
  `target:change`, `input:result`, `state:change`) and animates in one `useTask`. No per-frame
  Svelte state.
- **Audio** is a new isolated layer: `SoundEngine` is pure Web Audio; `SoundStore` maps
  controller events to sound calls and exposes a reactive `muted` flag. It imports neither
  rendering nor game rules.
- **Geometry ownership** moved from a module-global cache to a `KeycapGeometryLibrary` owned
  by `Keyboard.svelte`, eliminating the HMR/multi-instance disposal hazard noted in the Phase 1
  review.
- **Composition root**: `App.svelte` lazy-loads `GameCanvas.svelte` (dynamic import), creates
  and destroys `GameEngine`, `GameStore`, and `SoundStore`, and unlocks audio on the first user
  gesture.

---

## 5. Visual Architecture

### 5.1 Keyboard body and materials

Stacked, centered at the keyboard origin (y = 0 is the deck top surface):

| Part | Material | Notes |
| --- | --- | --- |
| Plinth | `#070a10`, roughness 0.85, metalness 0.2 | widest footprint, sits on the floor |
| Case | `#12161f`, roughness 0.48, metalness 0.55 | rounded r 0.14, casts shadow |
| Deck | `#1d2330`, roughness 0.42, metalness 0.5 | inset plate where keycaps rest |
| LED | emissive per status | top-right case rim; idle dim blue, playing amber, paused blue, game over red |

All dimensions derive from the key field size plus constants in
`src/three/keyboard/layout.ts` (`KEYBOARD_UNIT`, `KEYBOARD_GAP`, `DECK_PADDING`,
`CASE_PADDING`, `PLINTH_PADDING`, heights, and `KEYBOARD_FLOOR_Y`).

### 5.2 Keycaps and legends

- The 61-key 60% ANSI layout in `src/game/config/keyboardLayout.ts` is unchanged.
- `KeycapGeometryLibrary.get(shape)` builds one geometry per distinct key width:
  1. `RoundedBoxGeometry(width, height, depth, 4, radius)`
  2. Taper x/z toward the top by `KEYCAP_TAPER` (0.86)
  3. Apply a radial concave dish (`KEYCAP_DISH` 0.016) to top-face vertices
  4. `mergeVertices` + `computeVertexNormals` for smooth shading
  5. Dispose the intermediate non-indexed geometry
- Per-key `MeshStandardMaterial`: base color lerped between `#2a313f` and `#363f50` via a
  hash of the key code, roughness varied ±0.05, metalness 0.06, `envMapIntensity` 0.65.
- Legends: each key creates a `CanvasTexture` (288 px per world unit, capped at 512 px,
  anisotropy 8) drawn with the system sans stack, sized via `measureText` to fit the key
  width; long labels (`Backspace`, `Shift`, `Enter`, etc.) shrink automatically. The legend sits
  on a plane slightly above the dished top. No runtime font fetch.

### 5.3 Lighting and environment

- PMREM environment map generated once in `Scene.svelte` from `RoomEnvironment` at intensity
  0.22; the render target, room, and generator are disposed on destroy. No HDR download and no
  post-processing packages.
- Directional key light `#fff1dc` intensity 2.35 with the only shadow map (2048², ortho bounds
  ±7.5, near 1, far 35); fill `#8fb4ff` 0.55; rim `#6f9bff` 0.9; hemisphere 0.32; ambient 0.08.
- Stage floor: large circle with a radial gradient texture (`#111826` centre → `#070a10` edge),
  roughness 0.9, receives shadow. Fog `#070a10` from 26 to 72 so the long-distance portrait
  camera does not wash out the keyboard.
- Threlte's default AgX tone mapping is kept; emissive intensities were tuned down so target
  and feedback colors stay saturated.

### 5.4 Camera behavior

- Perspective FOV 34°, near 0.1, far 90.
- Fit distance uses the outer plinth size with a 1.08 width margin and 1.65 height margin.
- Two directions: lower hero angle on `idle`/`paused`/`gameover`, slightly steeper angle while
  `playing`; damped transition (λ 2.6), static during gameplay.
- Portrait viewports (aspect < 0.9) raise the look target by 13% of visible height so the
  keyboard sits in the lower third, below the stacked HUD or top-aligned menu card.
- Narrow screens (≤ 820 px) top-align menu cards so the 3D keyboard stays visible beneath.
- Resize recomputes distance and offset; the camera is re-applied each frame from `useTask`.

### 5.5 Key visual states and priority

| Priority | State | Implementation |
| --- | --- | --- |
| 1 | Feedback flash (green correct / red wrong) | `flash = 1`, decays `e^(-8.5·dt)` (~0.35 s), overrides surface and emissive |
| 2 | Press displacement | Spring stiffness 760 / damping 42, travel 0.065, slight release overshoot clamped |
| 3 | Target highlight | Amber `#ff9a2b` surface + pulsing emissive `#ff7a12`, crossfade λ 10 |
| 4 | Idle | Per-key base color and roughness variation |

Legend ink lerps from white toward `#20160a` as target, flash, or press brightness rises.

---

## 6. Gameplay and Difficulty Configuration

Defined in `src/game/config/difficulty.ts`; target pools are derived from the keyboard layout.

| Difficulty | Time | Points per hit | Target pool |
| --- | --- | --- | --- |
| Easy | 90 s | 10 | `KeyA`–`KeyZ` |
| Normal (default) | 60 s | 15 | letters + digits |
| Hard | 45 s | 25 | letters + digits + symbols `- = [ ] \ ; ' , . /` |

- Targets never repeat consecutively.
- Selection persists for the session; restarts keep the selected difficulty.
- HUD shows the difficulty chip; the game-over eyebrow shows "Round complete · <Difficulty>".
- Verified flow: Start → Pause (`Esc` / button / tab hidden) → Resume → Restart round → Main
  menu → Game over → Play again; `Enter` starts/restarts unless a control is focused.

---

## 7. Audio Implementation

- **`SoundEngine`** (pure Web Audio, lazy `AudioContext` creation, lazy noise buffer):
  - key press: band-passed noise click + low sine thump
  - correct: rising two-note triangle chime
  - miss: filtered sawtooth drop
  - game start: three-note rising arpeggio
  - game over: four-note descending figure
- **`SoundStore`** maps controller events: `key:down` → key click, `input:result` → correct/miss,
  `game:start` → start chime, `game:over` → game-over figure.
- **Autoplay handling**: context is created/resumed inside the user gesture that triggers a
  sound, plus capture-phase `pointerdown`/`keydown` listeners in `App.svelte`; errors are
  swallowed so audio never breaks gameplay.
- **Mute**: `SoundToggle` in HUD and menu cards; persists under `localStorage` key
  `hotkeys:muted`; muted state gates the master gain and prevents context creation.
- **Replacing with sample assets**: place files in `src/assets/audio/` and swap `SoundEngine`
  internals; the store API and event wiring do not change.

---

## 8. Performance Decisions

- **Lazy 3D chunk**: `App.svelte` dynamically imports `GameCanvas.svelte`. Production output:
  - initial `index.js`: 77.29 kB (28.24 kB gzip)
  - lazy `GameCanvas.js` (Three.js + Threlte + keyboard): 779.88 kB (200.29 kB gzip)
  - CSS: 11.51 kB (3.07 kB gzip)
- `build.chunkSizeWarningLimit: 850` in `vite.config.ts` documents the intentional Three.js
  lazy chunk.
- Single `useTask` updates all keycaps; no per-key tasks.
- ~8 distinct keycap geometries shared across 61 keys; body/deck/plinth/LED/floor materials
  shared; per-key materials only for independent animation.
- One 2048² shadow map; fill/rim lights do not cast shadows.
- No post-processing passes.
- Cleanup on destroy: geometries, materials, label textures/geometries, stage texture, PMREM
  target, room environment, listeners, subscriptions, tasks, and `AudioContext`.

---

## 9. Verification Results

### Static checks

- `npm run check`: **0 errors, 0 warnings**
- `npm run build`: **successful**, 217 modules, 292 ms, no warnings

### Browser testing (headless Chromium, dev server)

**Visual**

- Start screen, playing, correct (green flash + pressed key), wrong (red flash), settled keys,
  pause, and game-over screenshots reviewed at 1440×900, 1280×720, 768×1024, 430×932.
- Keyboard fully visible and centered at all tested viewports; on portrait it sits in the lower
  third below the HUD or top-aligned menu card.
- Target key amber with dark legend; pressed green/red keys legible; legends readable.

**Interaction**

- Keydown on target: keycap dips, green flash, target advances and glows amber.
- Keyup: keycap springs back to rest; no stuck keys.
- Wrong key: red flash, target persists, HUD shows Miss.
- Console clean (Vite debug logs only); no page errors.

**Gameplay**

- Enter start with focused Start button: no phantom miss, accuracy `—`.
- Normal: +15 per hit; Hard sampled 14 targets including `/` symbol, 350 pts, 45 s timer;
  Easy: 9 letter-only targets, 90 pts, 90 s timer.
- Accuracy transitions `—` → 100% → 50% after one miss.
- Pause froze the timer (31 s unchanged over 1.4 s); resume continued; Restart round reset to
  60 s keeping Normal.
- Timer expiry opened "ROUND COMPLETE · NORMAL" game-over screen with autofocused Play again,
  accuracy `—` for zero attempts; Play again started a clean round.
- HUD `inert`, focus trap, and dialog autofocus preserved.

**Audio**

- Instrumented `AudioContext.prototype.createOscillator` / `createBufferSource`:
  - unmuted key press produced click + result tones
  - mute set `aria-pressed="false"` and `localStorage["hotkeys:muted"]="1"`, and produced zero
    synth calls on key press
  - unmute restored synth calls and stored `"0"`
  - mute state survived a page reload
- Note: audio quality was verified structurally (synthesis invocation, mute, persistence, no
  errors), not auditioned by ear.

**Issues found and fixed during Phase 2 testing**

1. HUD Sound button was click-through because the HUD root uses `pointer-events: none` —
   `SoundToggle` now sets `pointer-events: auto`.
2. Lighting/floor were over-bright and hazy under the environment map — rebalanced lights and
   darkened the floor gradient.
3. Target/flash colors washed out under AgX tone mapping — lowered emissive multipliers and
   saturated the surfaces.
4. Portrait menu card hid the keyboard — added camera look offset, top-aligned narrow cards,
   and pushed fog out so the far camera does not wash out the scene.
5. Pause screen action row wrapped the sound toggle — moved the toggle to a consistent
   top-right card corner and tightened menu button padding.

---

## 10. Known Limitations and Remaining Work

- No automated test suite, ESLint/Prettier, or CI yet.
- Audio quality not auditioned; fixed volume; no dedicated pause/resume cues.
- 3D pulse/flash animations do not yet honor `prefers-reduced-motion` (CSS UI animations do).
- ~120 draw calls for keycaps + legend planes; label atlas and instanced keycaps are future
  optimizations.
- Difficulty selection and scores are per session (only mute persists).
- No touch on-screen keyboard fallback (physical keyboard required).
- No GLB assets, pointer camera controls, levels, combos, or persistence beyond mute.
- Dev server (`npm run dev`, port 5173) was left running after verification for manual testing;
  the automation browser session was closed.

---

## 11. Suggested Phase 3 Work

1. Automated tests: Vitest for `GameController` (difficulty, scoring, pause/tick),
   `TargetGenerator`, `InputManager`, `Emitter`; Playwright smoke test for the canvas flow.
2. Gameplay depth: combos/streaks, per-target time pressure, level progression, high-score
   persistence.
3. Audio polish: volume slider, pause/resume cues, optional sample-based engine in
   `src/assets/audio/`.
4. Rendering scale: instanced keycaps, single legend atlas, possibly on-demand rendering when
   idle.
5. Assets: Blender/GLB keyboard via `@threlte/gltf` + `@threlte/extras`, keeping the
   `KeycapHandle` contract.
6. Accessibility & input: touch fallback, full reduced-motion support in 3D, optional pointer
   parallax in menus.
7. Tooling: ESLint + Prettier, CI running `check`/`test`/`build`, visual regression smoke tests.
