<script lang="ts">
  import type { Snippet } from 'svelte';

  let { canvas, overlay }: { canvas: Snippet; overlay: Snippet } = $props();
</script>

<main class="app-shell">
  <div class="app-shell__stage">
    {@render canvas()}
  </div>
  <div class="app-shell__overlay">
    {@render overlay()}
  </div>
</main>

<style>
  .app-shell {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
  }

  .app-shell__stage {
    position: absolute;
    inset: 0;
  }

  .app-shell__overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    pointer-events: none;
  }
</style>
