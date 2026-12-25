<script lang="ts">
  import type { SoundStore } from '../../stores/sound.svelte';

  let { sound }: { sound: SoundStore } = $props();
</script>

<button
  class="sound-toggle"
  type="button"
  aria-label="Sound"
  aria-pressed={!sound.muted}
  title={sound.muted ? 'Unmute sound' : 'Mute sound'}
  onclick={() => sound.toggle()}
>
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
    {#if sound.muted}
      <path d="M16 9l5 5M21 9l-5 5" />
    {:else}
      <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
      <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
    {/if}
  </svg>
</button>

<style>
  .sound-toggle {
    display: inline-grid;
    place-items: center;
    flex: none;
    pointer-events: auto;
    width: 38px;
    height: 38px;
    padding: 0;
    border: 1px solid var(--color-border-strong);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.04);
    color: var(--color-text-muted);
    transition:
      background 140ms ease,
      color 140ms ease,
      border-color 140ms ease;
  }

  .sound-toggle:hover {
    background: rgba(255, 255, 255, 0.1);
    color: var(--color-text);
  }

  .sound-toggle[aria-pressed='false'] {
    border-color: rgba(255, 107, 122, 0.4);
    color: var(--color-danger);
  }
</style>
