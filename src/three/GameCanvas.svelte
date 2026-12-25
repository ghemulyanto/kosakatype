<script lang="ts">
  import { Canvas } from '@threlte/core';
  import { PCFShadowMap } from 'three';
  import type { GameController } from '../game/engine/GameController';
  import Scene from './Scene.svelte';

  let { controller }: { controller: GameController } = $props();
</script>

<div class="game-canvas">
  <Canvas shadows={PCFShadowMap} dpr={[1, 2]}>
    <Scene {controller} />
  </Canvas>
</div>

<style>
  .game-canvas {
    position: absolute;
    inset: 0;
  }
</style>
