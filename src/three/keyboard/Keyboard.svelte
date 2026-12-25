<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { T, useTask } from '@threlte/core';
  import { Color, MeshStandardMaterial } from 'three';
  import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
  import { KEYBOARD_LAYOUT } from '../../game/config/keyboardLayout';
  import type { GameController } from '../../game/engine/GameController';
  import type { GameStatus } from '../../game/types/game';
  import type { KeyCode } from '../../game/types/keys';
  import Keycap from './Keycap.svelte';
  import { KeycapGeometryLibrary } from './keyGeometry';
  import {
    CASE_HEIGHT,
    CASE_PADDING,
    CASE_TOP_Y,
    computeKeyPlacements,
    DECK_HEIGHT,
    DECK_PADDING,
    DECK_TOP_Y,
    getKeyboardWorldSize,
    KEYBOARD_GAP,
    KEYCAP_DISH,
    KEYCAP_HEIGHT,
    KEYCAP_RADIUS,
    KEYCAP_TAPER,
    PLINTH_HEIGHT,
    PLINTH_PADDING,
    PLINTH_TOP_OVERLAP,
  } from './layout';
  import type { KeycapHandle } from './types';

  let { controller }: { controller: GameController } = $props();

  const placements = computeKeyPlacements(KEYBOARD_LAYOUT);
  const keyboardSize = getKeyboardWorldSize(KEYBOARD_LAYOUT);
  const keycaps = new Map<KeyCode, KeycapHandle>();
  const geometryLibrary = new KeycapGeometryLibrary();

  const keyItems = placements.map((placement) => ({
    placement,
    geometry: geometryLibrary.get({
      width: placement.width,
      depth: placement.depth,
      height: KEYCAP_HEIGHT,
      gap: KEYBOARD_GAP,
      radius: KEYCAP_RADIUS,
      taper: KEYCAP_TAPER,
      dish: KEYCAP_DISH,
    }),
  }));

  const deckWidth = keyboardSize.width + DECK_PADDING * 2;
  const deckDepth = keyboardSize.depth + DECK_PADDING * 2;
  const caseWidth = keyboardSize.width + CASE_PADDING * 2;
  const caseDepth = keyboardSize.depth + CASE_PADDING * 2;
  const plinthWidth = keyboardSize.width + PLINTH_PADDING * 2;
  const plinthDepth = keyboardSize.depth + PLINTH_PADDING * 2;

  const deckGeometry = new RoundedBoxGeometry(deckWidth, DECK_HEIGHT, deckDepth, 5, 0.09);
  const caseGeometry = new RoundedBoxGeometry(caseWidth, CASE_HEIGHT, caseDepth, 5, 0.14);
  const plinthGeometry = new RoundedBoxGeometry(plinthWidth, PLINTH_HEIGHT, plinthDepth, 4, 0.05);
  const ledGeometry = new RoundedBoxGeometry(0.16, 0.016, 0.032, 2, 0.008);

  const deckMaterial = new MeshStandardMaterial({
    color: '#1d2330',
    roughness: 0.42,
    metalness: 0.5,
    envMapIntensity: 0.8,
  });
  const caseMaterial = new MeshStandardMaterial({
    color: '#12161f',
    roughness: 0.48,
    metalness: 0.55,
    envMapIntensity: 0.7,
  });
  const plinthMaterial = new MeshStandardMaterial({
    color: '#070a10',
    roughness: 0.85,
    metalness: 0.2,
  });
  const ledMaterial = new MeshStandardMaterial({
    color: '#1b2230',
    emissive: new Color('#8fb7ff'),
    emissiveIntensity: 0.15,
    roughness: 0.3,
    metalness: 0.1,
  });

  const DECK_Y = DECK_TOP_Y - DECK_HEIGHT / 2;
  const CASE_Y = CASE_TOP_Y - CASE_HEIGHT / 2;
  const CASE_BOTTOM_Y = CASE_TOP_Y - CASE_HEIGHT;
  const PLINTH_Y = CASE_BOTTOM_Y + PLINTH_TOP_OVERLAP - PLINTH_HEIGHT / 2;
  const LED_POSITION: [number, number, number] = [
    caseWidth / 2 - 0.34,
    CASE_TOP_Y + 0.008,
    -caseDepth / 2 + 0.2,
  ];

  const LED_BY_STATUS: Record<GameStatus, { color: string; emissive: string; intensity: number }> = {
    idle: { color: '#1b2230', emissive: '#8fb7ff', intensity: 0.15 },
    playing: { color: '#3a2a12', emissive: '#ffb454', intensity: 1.6 },
    paused: { color: '#1f2a3a', emissive: '#7fb6ff', intensity: 0.6 },
    gameover: { color: '#33161a', emissive: '#ff5d6c', intensity: 1 },
  };

  function applyStatus(status: GameStatus): void {
    const preset = LED_BY_STATUS[status];
    ledMaterial.color.set(preset.color);
    ledMaterial.emissive.set(preset.emissive);
    ledMaterial.emissiveIntensity = preset.intensity;
  }

  applyStatus(untrack(() => controller.status));

  function registerKeycap(code: KeyCode, handle: KeycapHandle): () => void {
    keycaps.set(code, handle);
    handle.setTarget(code === controller.target);
    return () => {
      if (keycaps.get(code) === handle) keycaps.delete(code);
    };
  }

  $effect(() => {
    const unsubscribers = [
      controller.on('key:down', ({ code }) => {
        keycaps.get(code)?.press();
      }),
      controller.on('key:up', ({ code }) => {
        keycaps.get(code)?.release();
      }),
      controller.on('target:change', ({ code }) => {
        for (const [keyCode, handle] of keycaps) handle.setTarget(keyCode === code);
      }),
      controller.on('input:result', ({ code, correct }) => {
        keycaps.get(code)?.flash(correct ? 'correct' : 'wrong');
      }),
      controller.on('state:change', ({ status }) => {
        applyStatus(status);
      }),
    ];

    for (const [keyCode, handle] of keycaps) handle.setTarget(keyCode === controller.target);

    return () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
    };
  });

  useTask((delta) => {
    const dt = Math.min(delta, 0.05);
    for (const handle of keycaps.values()) handle.update(dt);
  });

  onDestroy(() => {
    deckGeometry.dispose();
    caseGeometry.dispose();
    plinthGeometry.dispose();
    ledGeometry.dispose();
    deckMaterial.dispose();
    caseMaterial.dispose();
    plinthMaterial.dispose();
    ledMaterial.dispose();
    geometryLibrary.dispose();
  });
</script>

<T.Group>
  <T.Mesh geometry={plinthGeometry} material={plinthMaterial} position.y={PLINTH_Y} receiveShadow />
  <T.Mesh
    geometry={caseGeometry}
    material={caseMaterial}
    position.y={CASE_Y}
    castShadow
    receiveShadow
  />
  <T.Mesh geometry={deckGeometry} material={deckMaterial} position.y={DECK_Y} receiveShadow />
  <T.Mesh geometry={ledGeometry} material={ledMaterial} position={LED_POSITION} />

  {#each keyItems as item (item.placement.key.code)}
    <Keycap
      code={item.placement.key.code}
      label={item.placement.key.label}
      width={item.placement.width}
      depth={item.placement.depth}
      x={item.placement.x}
      z={item.placement.z}
      geometry={item.geometry}
      register={registerKeycap}
    />
  {/each}
</T.Group>
