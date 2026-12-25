<script lang="ts">
  import { onDestroy } from 'svelte';
  import { T } from '@threlte/core';
  import { CanvasTexture, SRGBColorSpace } from 'three';
  import { KEYBOARD_FLOOR_Y } from '../keyboard/layout';

  function createStageTexture(): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const context = canvas.getContext('2d');
    if (context) {
      const gradient = context.createRadialGradient(256, 256, 24, 256, 256, 256);
      gradient.addColorStop(0, '#111826');
      gradient.addColorStop(0.4, '#0b101a');
      gradient.addColorStop(0.78, '#080c13');
      gradient.addColorStop(1, '#070a10');
      context.fillStyle = gradient;
      context.fillRect(0, 0, 512, 512);
    }

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  const stageTexture = createStageTexture();

  onDestroy(() => stageTexture.dispose());
</script>

<T.Mesh rotation.x={-Math.PI / 2} position.y={KEYBOARD_FLOOR_Y} receiveShadow>
  <T.CircleGeometry args={[30, 72]} />
  <T.MeshStandardMaterial map={stageTexture} roughness={0.9} metalness={0.05} />
</T.Mesh>
