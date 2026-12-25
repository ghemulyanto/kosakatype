<script lang="ts">
  import type { SoundStore } from '../../stores/sound.svelte';
  import { dialogFocus } from '../../utils/dialogFocus';
  import SoundToggle from '../ui/SoundToggle.svelte';

  let {
    onresume,
    onrestart,
    onquit,
    sound,
  }: {
    onresume: () => void;
    onrestart: () => void;
    onquit: () => void;
    sound: SoundStore;
  } = $props();
</script>

<div class="menu-screen">
  <div
    class="menu-card"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-title"
    tabindex="-1"
    {@attach dialogFocus}
  >
    <div class="menu-corner"><SoundToggle {sound} /></div>
    <p class="menu-eyebrow">Game paused</p>
    <h2 id="pause-title" class="menu-title">Take a breath</h2>
    <p class="menu-copy">The clock is stopped. Resume when you are ready.</p>

    <div class="menu-actions">
      <button class="btn btn--primary" type="button" data-autofocus onclick={onresume}>
        Resume <span class="btn__hint">Esc</span>
      </button>
      <button class="btn" type="button" onclick={onrestart}>Restart round</button>
      <button class="btn" type="button" onclick={onquit}>Main menu</button>
    </div>
  </div>
</div>
