<script lang="ts">
  import { onDestroy } from 'svelte';
  import { useThrelte } from '@threlte/core';
  import { Color, Fog, PMREMGenerator } from 'three';
  import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
  import type { GameController } from '../game/engine/GameController';
  import Camera from './camera/Camera.svelte';
  import Environment from './environment/Environment.svelte';
  import Lighting from './environment/Lighting.svelte';
  import Keyboard from './keyboard/Keyboard.svelte';

  let { controller }: { controller: GameController } = $props();

  const { scene, renderer } = useThrelte();
  scene.background = new Color('#070a10');
  scene.fog = new Fog('#070a10', 26, 72);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environmentTarget = pmrem.fromScene(room, 0.04);
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 0.22;

  onDestroy(() => {
    scene.environment = null;
    environmentTarget.dispose();
    room.dispose();
    pmrem.dispose();
  });
</script>

<Camera {controller} />
<Lighting />
<Environment />
<Keyboard {controller} />
