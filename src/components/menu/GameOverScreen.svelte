<script lang="ts">
  import type { GameResult } from '../../game/types/game';
  import type { SoundStore } from '../../stores/sound.svelte';
  import { dialogFocus } from '../../utils/dialogFocus';
  import { isInteractiveElement } from '../../utils/dom';
  import SoundToggle from '../ui/SoundToggle.svelte';

  let {
    result,
    difficultyLabel,
    bestScore,
    isNewBest,
    onrestart,
    onmenu,
    sound,
  }: {
    result: GameResult | null;
    difficultyLabel: string;
    bestScore: number;
    isNewBest: boolean;
    onrestart: () => void;
    onmenu: () => void;
    sound: SoundStore;
  } = $props();

  const hasAttempts = $derived((result?.hits ?? 0) + (result?.misses ?? 0) > 0);
  const accuracyPercent = $derived(Math.round((result?.accuracy ?? 0) * 100));

  function handleWindowKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.repeat) return;
    if (isInteractiveElement(document.activeElement)) return;
    event.preventDefault();
    event.stopPropagation();
    onrestart();
  }
</script>

<svelte:window onkeydowncapture={handleWindowKeydown} />

<div class="menu-screen">
  <div
    class="menu-card"
    role="dialog"
    aria-modal="true"
    aria-labelledby="gameover-title"
    tabindex="-1"
    {@attach dialogFocus}
  >
    <div class="menu-corner"><SoundToggle {sound} /></div>
    <p class="menu-eyebrow">Round complete · {difficultyLabel}</p>
    <h2 id="gameover-title" class="menu-title">Time's up</h2>

    <p class="final-score">
      {result?.score ?? 0}<span>pts</span>
    </p>
    {#if isNewBest}
      <p class="new-best">New best score!</p>
    {/if}

    <dl class="summary">
      <div class="summary__item">
        <dt>Words</dt>
        <dd>{result?.wordsCompleted ?? 0}</dd>
      </div>
      <div class="summary__item">
        <dt>Accuracy</dt>
        <dd>{hasAttempts ? `${accuracyPercent}%` : '—'}</dd>
      </div>
      <div class="summary__item">
        <dt>Best</dt>
        <dd>{bestScore}</dd>
      </div>
    </dl>

    <div class="menu-actions">
      <button class="btn btn--primary" type="button" data-autofocus onclick={onrestart}>
        Play again <span class="btn__hint">Enter</span>
      </button>
      <button class="btn" type="button" onclick={onmenu}>Main menu</button>
    </div>
  </div>
</div>

<style>
  .final-score {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 8px;
    margin: 0 0 22px;
    color: var(--color-accent);
    font-family: var(--font-mono);
    font-size: clamp(2.6rem, 8vw, 3.8rem);
    font-weight: 800;
    line-height: 1;
  }

  .final-score span {
    color: var(--color-text-muted);
    font-family: var(--font-sans);
    font-size: 0.9rem;
    font-weight: 600;
  }

  .new-best {
    width: fit-content;
    margin: -12px auto 20px;
    padding: 3px 10px;
    border: 1px solid rgba(99, 230, 168, 0.35);
    border-radius: 999px;
    background: rgba(99, 230, 168, 0.12);
    color: var(--color-success);
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .summary {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 0 0 26px;
  }

  .summary__item {
    padding: 12px 8px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: rgba(255, 255, 255, 0.03);
  }

  .summary__item dt {
    margin-bottom: 2px;
    color: var(--color-text-muted);
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .summary__item dd {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 1.2rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
