<script module lang="ts">
  import { Color } from 'three';

  const BASE_LOW = new Color('#2a313f');
  const BASE_HIGH = new Color('#363f50');

  const TARGET_SURFACE = new Color('#ff9a2b');
  const TARGET_EMISSIVE = new Color('#ff7a12');
  const PRESS_TINT = new Color('#7fb6e6');
  const CORRECT_SURFACE = new Color('#2fd68f');
  const CORRECT_EMISSIVE = new Color('#1bc47b');
  const WRONG_SURFACE = new Color('#ff4557');
  const WRONG_EMISSIVE = new Color('#ff2b3f');
  const LABEL_BASE = new Color('#ffffff');
  const LABEL_INK = new Color('#20160a');

  const scratchEmissive = new Color();

  function hashString(value: string): number {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) / 4294967295;
  }
</script>

<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import {
    MathUtils,
    MeshBasicMaterial,
    MeshStandardMaterial,
    PlaneGeometry,
    type BufferGeometry,
    type Mesh,
  } from 'three';
  import { T } from '@threlte/core';
  import type { KeyCode } from '../../game/types/keys';
  import { damp, stepSpring, type SpringState } from '../effects/animation';
  import { createLabelTexture } from './keyLabel';
  import { KEYBOARD_GAP, KEYCAP_HEIGHT, KEYCAP_TRAVEL } from './layout';
  import type { KeycapHandle, KeyFeedback } from './types';

  interface Props {
    code: KeyCode;
    label: string;
    width: number;
    depth: number;
    x: number;
    z: number;
    geometry: BufferGeometry;
    register: (code: KeyCode, handle: KeycapHandle) => () => void;
  }

  let { code, label, width, depth, x, z, geometry, register }: Props = $props();

  // Keycap props are construction-time values: each instance is keyed by its key code.
  const initial = untrack(() => ({ code, label, width, depth, geometry }));
  const RESTING_Y = KEYCAP_HEIGHT / 2;
  const LABEL_PADDING = 0.09;

  const variation = hashString(initial.code);
  const baseColor = BASE_LOW.clone().lerp(BASE_HIGH, variation);
  const material = new MeshStandardMaterial({
    color: baseColor.clone(),
    roughness: 0.48 + (variation - 0.5) * 0.1,
    metalness: 0.06,
    envMapIntensity: 0.65,
  });

  const labelWidth = Math.max(initial.width - KEYBOARD_GAP - LABEL_PADDING, 0.1);
  const labelDepth = Math.max(initial.depth - KEYBOARD_GAP - LABEL_PADDING, 0.1);
  const labelTexture = initial.label
    ? createLabelTexture(initial.label, labelWidth, labelDepth)
    : null;
  const labelGeometry = initial.label ? new PlaneGeometry(labelWidth, labelDepth) : null;
  const labelMaterial = labelTexture
    ? new MeshBasicMaterial({
        map: labelTexture,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    : null;

  let mesh = $state.raw<Mesh>();

  let pressTarget = 0;
  let targetTarget = 0;
  let targetWeight = 0;
  let flash = 0;
  let flashKind: KeyFeedback | null = null;
  let elapsed = 0;
  const pressSpring: SpringState = { value: 0, velocity: 0 };

  const handle: KeycapHandle = {
    code: initial.code,
    press() {
      pressTarget = 1;
    },
    release() {
      pressTarget = 0;
    },
    setTarget(active) {
      targetTarget = active ? 1 : 0;
    },
    flash(kind) {
      flash = 1;
      flashKind = kind;
    },
    update(delta) {
      const currentMesh = mesh;
      if (!currentMesh) return;

      elapsed += delta;
      stepSpring(pressSpring, pressTarget, 760, 42, delta);
      const press = MathUtils.clamp(pressSpring.value, -0.16, 1.12);
      const pressWeight = MathUtils.clamp(press, 0, 1);
      targetWeight = damp(targetWeight, targetTarget, 10, delta);

      if (flash > 0) {
        flash *= Math.exp(-delta * 8.5);
        if (flash < 0.004) {
          flash = 0;
          flashKind = null;
        }
      }

      currentMesh.position.y = RESTING_Y - press * KEYCAP_TRAVEL;

      const pulse = 0.8 + 0.2 * Math.sin(elapsed * 4);
      material.color
        .copy(baseColor)
        .lerp(TARGET_SURFACE, targetWeight * 0.84)
        .lerp(PRESS_TINT, pressWeight * 0.2);

      scratchEmissive.copy(TARGET_EMISSIVE).multiplyScalar(targetWeight * pulse);
      material.emissive.copy(scratchEmissive);
      let intensity = targetWeight * pulse * 0.85 + pressWeight * 0.22;

      if (flash > 0 && flashKind) {
        const surface = flashKind === 'correct' ? CORRECT_SURFACE : WRONG_SURFACE;
        const emissive = flashKind === 'correct' ? CORRECT_EMISSIVE : WRONG_EMISSIVE;
        const weight = Math.min(1, flash * 1.15);
        material.color.lerp(surface, weight * 0.94);
        material.emissive.lerp(emissive, weight);
        intensity = Math.max(intensity, flash * 1.5);
      }
      material.emissiveIntensity = intensity;

      if (labelMaterial) {
        const ink = Math.min(1, targetWeight * 0.82 + flash * 0.38 + pressWeight * 0.08);
        labelMaterial.color.copy(LABEL_BASE).lerp(LABEL_INK, ink);
      }
    },
  };

  $effect(() => register(initial.code, handle));

  onDestroy(() => {
    material.dispose();
    labelTexture?.dispose();
    labelGeometry?.dispose();
    labelMaterial?.dispose();
  });
</script>

<T.Group position={[x, 0, z]}>
  <T.Mesh
    bind:ref={mesh}
    geometry={initial.geometry}
    {material}
    position.y={RESTING_Y}
    castShadow
    receiveShadow
  >
    {#if labelGeometry && labelMaterial}
      <T.Mesh
        geometry={labelGeometry}
        material={labelMaterial}
        position={[0, RESTING_Y + 0.004, 0]}
        rotation.x={-Math.PI / 2}
      />
    {/if}
  </T.Mesh>
</T.Group>
