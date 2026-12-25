<script lang="ts">
  import { untrack } from 'svelte';
  import { T, useTask, useThrelte } from '@threlte/core';
  import { Vector3, type PerspectiveCamera } from 'three';
  import { KEYBOARD_LAYOUT } from '../../game/config/keyboardLayout';
  import type { GameController } from '../../game/engine/GameController';
  import { getKeyboardWorldSize, PLINTH_PADDING } from '../keyboard/layout';

  let { controller }: { controller: GameController } = $props();

  const { size } = useThrelte();

  const FOV = 34;
  const MIN_DISTANCE = 11.2;
  const FIT_PADDING = 1.08;
  const HEIGHT_MARGIN = 1.65;
  const DIRECTION_LAMBDA = 2.6;
  const LOOK_BASE_Y = -0.02;
  const LOOK_TARGET = new Vector3(0, LOOK_BASE_Y, -0.02);
  const MENU_DIRECTION = new Vector3(0, 0.88, 1).normalize();
  const PLAY_DIRECTION = new Vector3(0, 1.08, 0.92).normalize();
  const PORTRAIT_ASPECT = 0.9;
  const PORTRAIT_SHIFT = 0.13;

  const keyboardSize = getKeyboardWorldSize(KEYBOARD_LAYOUT);
  const fitWidth = keyboardSize.width + PLINTH_PADDING * 2;
  const fitDepth = keyboardSize.depth + PLINTH_PADDING * 2;

  let camera = $state.raw<PerspectiveCamera>();
  let distance = MIN_DISTANCE;
  let lookOffsetY = 0;
  let targetLookOffsetY = 0;
  const initialPlaying = untrack(() => controller.status === 'playing');
  const currentDirection = (initialPlaying ? PLAY_DIRECTION : MENU_DIRECTION).clone();
  const targetDirection = currentDirection.clone();

  function applyCamera(): void {
    if (!camera) return;
    LOOK_TARGET.set(0, LOOK_BASE_Y + lookOffsetY, -0.02);
    camera.position.copy(LOOK_TARGET).addScaledVector(currentDirection, distance);
    camera.lookAt(LOOK_TARGET);
  }

  function updateDistance(width: number, height: number): void {
    if (!camera) return;

    const aspect = Math.max(width / Math.max(height, 1), 0.35);
    const verticalFov = (camera.fov * Math.PI) / 180;
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect);

    const distanceForWidth = (fitWidth * FIT_PADDING * 0.5) / Math.tan(horizontalFov / 2);
    const distanceForHeight = (fitDepth * HEIGHT_MARGIN * 0.5) / Math.tan(verticalFov / 2);
    distance = Math.max(MIN_DISTANCE, distanceForWidth, distanceForHeight);

    const visibleHeight = 2 * distance * Math.tan(verticalFov / 2);
    targetLookOffsetY = aspect < PORTRAIT_ASPECT ? visibleHeight * PORTRAIT_SHIFT : 0;

    camera.updateProjectionMatrix();
    applyCamera();
  }

  $effect(() =>
    size.subscribe(({ width, height }) => {
      updateDistance(width, height);
    }),
  );

  $effect(() => {
    const applyStatus = (playing: boolean): void => {
      targetDirection.copy(playing ? PLAY_DIRECTION : MENU_DIRECTION);
    };
    applyStatus(controller.status === 'playing');
    return controller.on('state:change', ({ status }) => applyStatus(status === 'playing'));
  });

  useTask((delta) => {
    if (!camera) return;
    const dt = Math.min(delta, 0.05);
    currentDirection.lerp(targetDirection, 1 - Math.exp(-DIRECTION_LAMBDA * dt)).normalize();
    lookOffsetY += (targetLookOffsetY - lookOffsetY) * (1 - Math.exp(-DIRECTION_LAMBDA * 2 * dt));
    applyCamera();
  });
</script>

<T.PerspectiveCamera
  makeDefault
  fov={FOV}
  near={0.1}
  far={90}
  position={[0, 9, 10]}
  bind:ref={camera}
/>
