<script lang="ts">
  import {
    DIFFICULTY_DEFINITIONS,
    DIFFICULTY_ORDER,
    type DifficultyId,
  } from '../../game/config/difficulty';
  import type { BestScores } from '../../services/scoreStorage';
  import type { SoundStore } from '../../stores/sound.svelte';
  import { dialogFocus } from '../../utils/dialogFocus';
  import { isInteractiveElement } from '../../utils/dom';
  import SoundToggle from '../ui/SoundToggle.svelte';

  const difficultyOptions = DIFFICULTY_ORDER.map((id) => DIFFICULTY_DEFINITIONS[id]);

  let {
    onstart,
    difficulty,
    ondifficulty,
    bestScores,
    sound,
  }: {
    onstart: () => void;
    difficulty: DifficultyId;
    ondifficulty: (difficulty: DifficultyId) => void;
    bestScores: BestScores;
    sound: SoundStore;
  } = $props();

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.repeat) return;
    if (isInteractiveElement(document.activeElement)) return;
    event.preventDefault();
    event.stopPropagation();
    onstart();
  }
</script>

<svelte:window onkeydowncapture={handleWindowKeydown} />

<div class="menu-screen">
  <div
    class="menu-card"
    role="dialog"
    aria-modal="true"
    aria-labelledby="start-title"
    tabindex="-1"
    {@attach dialogFocus}
  >
    <div class="menu-corner"><SoundToggle {sound} /></div>
    <p class="menu-eyebrow">Type. Learn. Grow.</p>
    <h1 id="start-title" class="start-title">kosaka<span>type</span></h1>
    <p class="start-mission">Learn languages, one keystroke at a time.</p>
    <p class="start-hint">
      Type the English word that matches the meaning before the clock runs out. Backspace fixes
      a typo.
    </p>

    <div class="difficulty" role="group" aria-label="Difficulty">
      {#each difficultyOptions as option (option.id)}
        <button
          type="button"
          class="difficulty__option {difficulty === option.id ? 'difficulty__option--active' : ''}"
          aria-pressed={difficulty === option.id}
          onclick={() => ondifficulty(option.id)}
        >
          <span class="difficulty__name">{option.label}</span>
          <span class="difficulty__meta">{option.description}</span>
          {#if bestScores[option.id] > 0}
            <span class="difficulty__best">Best {bestScores[option.id]}</span>
          {/if}
        </button>
      {/each}
    </div>

    <div class="menu-actions">
      <button
        class="btn btn--primary"
        type="button"
        data-autofocus
        onclick={(event) => {
          event.currentTarget.blur();
          onstart();
        }}
      >
        Start game <span class="btn__hint">Enter</span>
      </button>
    </div>

    <ul class="start-tips">
      <li><kbd>Esc</kbd> pause / resume</li>
      <li><kbd>Backspace</kbd> fix a typo</li>
      <li>Physical keyboard required</li>
    </ul>
  </div>
</div>

<style>
  .start-title {
    margin: 0 0 14px;
    font-size: clamp(2.9rem, 10vw, 4.4rem);
    font-weight: 800;
    letter-spacing: -0.055em;
    line-height: 0.92;
  }

  .start-title span {
    color: var(--color-accent);
  }

  .start-mission {
    max-width: 34ch;
    margin: 0 auto 10px;
    color: var(--color-text);
    font-size: clamp(0.98rem, 2.4vw, 1.1rem);
    font-weight: 600;
    line-height: 1.35;
  }

  .start-hint {
    max-width: 42ch;
    margin: 0 auto 22px;
    color: var(--color-text-muted);
    font-size: 0.86rem;
    line-height: 1.45;
  }

  .difficulty {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin: 0 0 22px;
  }

  .difficulty__option {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 10px 6px;
    border: 1px solid var(--color-border);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.03);
    transition:
      background 140ms ease,
      border-color 140ms ease,
      color 140ms ease;
  }

  .difficulty__option:hover {
    background: rgba(255, 255, 255, 0.07);
    border-color: var(--color-border-strong);
  }

  .difficulty__option--active {
    border-color: rgba(255, 180, 84, 0.55);
    background: rgba(255, 180, 84, 0.12);
  }

  .difficulty__name {
    font-size: 0.88rem;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .difficulty__option--active .difficulty__name {
    color: var(--color-accent);
  }

  .difficulty__meta {
    color: var(--color-text-muted);
    font-size: 0.66rem;
    line-height: 1.3;
  }

  .difficulty__best {
    color: var(--color-success);
    font-family: var(--font-mono);
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    line-height: 1.2;
  }

  .start-tips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 18px;
    margin: 26px 0 0;
    padding: 18px 0 0;
    border-top: 1px solid var(--color-border);
    list-style: none;
    color: var(--color-text-muted);
    font-size: 0.82rem;
  }

  @media (max-width: 440px) {
    .difficulty__meta {
      font-size: 0.6rem;
    }
  }
</style>
