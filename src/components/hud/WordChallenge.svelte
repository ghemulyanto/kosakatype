<script lang="ts">
  import type { VocabularyEntry } from '../../game/vocabulary/types';

  let {
    challenge,
    typedLength,
    lastInputCorrect,
    feedbackId,
  }: {
    challenge: VocabularyEntry | null;
    typedLength: number;
    lastInputCorrect: boolean | null;
    feedbackId: number;
  } = $props();

  const letters = $derived(challenge ? [...challenge.word.toUpperCase()] : []);
  const wrong = $derived(lastInputCorrect === false);
</script>

<div class="challenge" aria-live="polite">
  {#if challenge}
    <div class="challenge__word {challenge.word.length > 9 ? 'challenge__word--long' : ''}">
      {#each letters as letter, index (index)}
        {#if index === typedLength}
          {#key feedbackId}
            <span class="letter letter--current {wrong ? 'letter--error' : ''}">{letter}</span>
          {/key}
        {:else}
          <span class="letter {index < typedLength ? 'letter--typed' : ''}">{letter}</span>
        {/if}
      {/each}
    </div>
    <p class="challenge__meaning">
      <span class="challenge__label">Meaning</span>
      <span class="challenge__translation">{challenge.meaning}</span>
    </p>
  {:else}
    <div class="challenge__empty">Get ready…</div>
  {/if}
</div>

<style>
  .challenge {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    min-width: 0;
    max-width: 100%;
  }

  .challenge__word {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(2px, 0.4vw, 5px);
    max-width: 100%;
    font-family: var(--font-mono);
    font-size: clamp(1.25rem, 2.6vw, 1.8rem);
    font-weight: 800;
    line-height: 1;
  }

  .challenge__word--long {
    gap: clamp(1px, 0.25vw, 3px);
    font-size: clamp(0.95rem, 2vw, 1.4rem);
  }

  .letter {
    display: grid;
    place-items: center;
    min-width: 1em;
    height: 1.35em;
    padding: 0 0.12em;
    border: 1px solid transparent;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.03);
    color: var(--color-text-muted);
    transition:
      color 130ms ease,
      background 130ms ease,
      border-color 130ms ease,
      box-shadow 130ms ease;
  }

  .letter--typed {
    border-color: rgba(255, 180, 84, 0.22);
    background: rgba(255, 180, 84, 0.13);
    color: var(--color-accent);
  }

  .letter--current {
    border-color: rgba(255, 180, 84, 0.75);
    background: rgba(255, 180, 84, 0.1);
    color: var(--color-text);
    box-shadow: 0 0 20px -8px rgba(255, 154, 61, 0.9);
  }

  .letter--error {
    border-color: rgba(255, 107, 122, 0.75);
    background: rgba(255, 107, 122, 0.14);
    color: var(--color-danger);
    animation: letter-shake 220ms ease;
  }

  .challenge__meaning {
    display: flex;
    align-items: baseline;
    justify-content: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    margin: 0;
    color: var(--color-text);
    font-size: 0.92rem;
    font-weight: 500;
    line-height: 1.3;
  }

  .challenge__label {
    color: var(--color-text-muted);
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .challenge__translation {
    text-transform: capitalize;
  }

  .challenge__empty {
    color: var(--color-text-muted);
    font-size: 0.9rem;
  }

  @keyframes letter-shake {
    0%,
    100% {
      transform: translateX(0);
    }
    25% {
      transform: translateX(-2px);
    }
    75% {
      transform: translateX(2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .letter--error {
      animation: none;
    }
  }
</style>
