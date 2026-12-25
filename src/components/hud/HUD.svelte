<script lang="ts">
  import type { GameStore } from '../../stores/game.svelte';
  import type { SoundStore } from '../../stores/sound.svelte';
  import SoundToggle from '../ui/SoundToggle.svelte';
  import TimerBar from './TimerBar.svelte';

  let {
    game,
    sound,
    onpause,
  }: { game: GameStore; sound: SoundStore; onpause: () => void } = $props();

  const secondsLeft = $derived(Math.ceil(game.remainingMs / 1000));
  const lowTime = $derived(game.status === 'playing' && game.remainingMs <= 10_000);
  const accuracy = $derived(game.hasAttempts ? Math.round(game.accuracy * 100) : null);
  const timerProgress = $derived(game.durationMs > 0 ? game.remainingMs / game.durationMs : 0);
  const feedbackKind = $derived(
    game.lastInputCorrect === true ? 'hit' : game.lastInputCorrect === false ? 'miss' : 'idle',
  );
  const feedbackLabel = $derived(
    feedbackKind === 'hit' ? 'Correct' : feedbackKind === 'miss' ? 'Miss' : '',
  );
</script>

<div class="hud" inert={game.status !== 'playing'}>
  <div class="hud__row">
    <div class="hud__panel hud__stats">
      <div class="stat">
        <span class="stat__label">Score</span>
        {#key game.score}
          <span class="stat__value stat__value--pop">{game.score}</span>
        {/key}
      </div>
      <div class="stat">
        <span class="stat__label">Time</span>
        <span class="stat__value {lowTime ? 'stat__value--low' : ''}">{secondsLeft}s</span>
      </div>
      <div class="stat">
        <span class="stat__label">Accuracy</span>
        <span class="stat__value">{accuracy === null ? '—' : `${accuracy}%`}</span>
      </div>
    </div>

    <div class="hud__panel hud__target">
      <div class="hud__target-copy">
        <span class="hud__label">Find this key</span>
        <span class="hud__difficulty">{game.difficultyLabel}</span>
      </div>
      <div class="hud__target-slot" aria-live="polite">
        {#key game.targetKey}
          <span class="hud__target-key">{game.targetLabel ?? '—'}</span>
        {/key}
      </div>
    </div>

    <div class="hud__panel hud__input">
      <div class="stat">
        <span class="stat__label">Pressed</span>
        <span class="hud__pressed-key">{game.lastPressedLabel ?? '—'}</span>
      </div>
      <div class="hud__feedback-slot" aria-live="polite">
        {#key game.feedbackId}
          {#if feedbackLabel}
            <span class="hud__feedback hud__feedback--{feedbackKind}">{feedbackLabel}</span>
          {/if}
        {/key}
      </div>
      <SoundToggle {sound} />
      {#if game.status === 'playing'}
        <button
          class="hud__pause"
          type="button"
          aria-label="Pause game"
          onclick={(event) => {
            event.currentTarget.blur();
            onpause();
          }}
        >
          Pause
        </button>
      {/if}
    </div>
  </div>

  <TimerBar progress={timerProgress} />

  {#if game.status === 'playing'}
    {#key game.roundId}
      <div class="hud__banner" aria-hidden="true">Round started</div>
    {/key}
  {/if}
</div>

<style>
  .hud {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: clamp(12px, 2vw, 24px) clamp(12px, 3vw, 32px);
    pointer-events: none;
  }

  .hud__row {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 12px;
  }

  .hud__panel {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    padding: 8px 16px;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    backdrop-filter: blur(14px);
  }

  .hud__stats {
    justify-self: start;
    gap: 18px;
  }

  .hud__target {
    justify-self: center;
    gap: 14px;
  }

  .hud__input {
    justify-self: end;
    gap: 12px;
  }

  .hud__target-copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
  }

  .hud__difficulty {
    padding: 2px 7px;
    border-radius: 5px;
    background: rgba(255, 180, 84, 0.13);
    color: var(--color-accent);
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    line-height: 1.2;
    text-transform: uppercase;
  }

  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 58px;
  }

  .stat__label,
  .hud__label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  .stat__value {
    font-family: var(--font-mono);
    font-size: 1.15rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    line-height: 1.1;
  }

  .stat__value--pop {
    display: inline-block;
    animation: score-pop 180ms ease-out;
  }

  .stat__value--low {
    color: var(--color-danger);
  }

  .hud__target-slot {
    display: grid;
    place-items: center;
    min-width: 78px;
    height: 54px;
  }

  .hud__target-key {
    display: grid;
    place-items: center;
    min-width: 78px;
    height: 54px;
    padding: 0 16px;
    border-radius: 12px;
    background: linear-gradient(155deg, #ffc470 0%, #ff9a3d 100%);
    color: #221405;
    font-family: var(--font-mono);
    font-size: clamp(1.5rem, 2.6vw, 2rem);
    font-weight: 800;
    line-height: 1;
    box-shadow:
      0 0 0 1px rgba(255, 196, 112, 0.45),
      0 12px 30px -12px rgba(255, 154, 61, 0.85);
    animation: target-pop 240ms cubic-bezier(0.2, 0.9, 0.3, 1.15);
  }

  .hud__pressed-key {
    min-width: 48px;
    padding: 2px 9px;
    border: 1px solid var(--color-border-strong);
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.04);
    font-family: var(--font-mono);
    font-size: 0.95rem;
    font-weight: 700;
    text-align: center;
  }

  .hud__feedback-slot {
    display: flex;
    justify-content: center;
    min-width: 66px;
  }

  .hud__feedback {
    padding: 4px 10px;
    border: 1px solid transparent;
    border-radius: 8px;
    font-size: 0.76rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    white-space: nowrap;
    animation: feedback-pop 220ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }

  .hud__feedback--hit {
    border-color: rgba(99, 230, 168, 0.35);
    background: rgba(99, 230, 168, 0.12);
    color: var(--color-success);
  }

  .hud__feedback--miss {
    border-color: rgba(255, 107, 122, 0.35);
    background: rgba(255, 107, 122, 0.12);
    color: var(--color-danger);
  }

  .hud__pause {
    pointer-events: auto;
    height: 38px;
    padding: 0 14px;
    border: 1px solid var(--color-border-strong);
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.04);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    transition: background 140ms ease;
  }

  .hud__pause:hover {
    background: rgba(255, 255, 255, 0.1);
  }

  .hud__banner {
    position: absolute;
    left: 50%;
    top: calc(100% + 16px);
    padding: 8px 20px;
    border: 1px solid rgba(255, 180, 84, 0.4);
    border-radius: 999px;
    background: rgba(15, 20, 31, 0.85);
    color: var(--color-accent);
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    white-space: nowrap;
    pointer-events: none;
    animation: banner-in 1.7s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
  }

  @keyframes target-pop {
    0% {
      opacity: 0.4;
      transform: scale(0.9);
    }
    55% {
      opacity: 1;
      transform: scale(1.06);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes feedback-pop {
    0% {
      opacity: 0;
      transform: translateY(3px) scale(0.94);
    }
    100% {
      opacity: 1;
      transform: none;
    }
  }

  @keyframes score-pop {
    0% {
      color: var(--color-accent);
      transform: translateY(-1px) scale(1.1);
    }
    100% {
      transform: none;
    }
  }

  @keyframes banner-in {
    0% {
      opacity: 0;
      transform: translate(-50%, 8px) scale(0.96);
    }
    12% {
      opacity: 1;
      transform: translate(-50%, 0) scale(1);
    }
    72% {
      opacity: 1;
      transform: translate(-50%, 0) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -6px) scale(1);
    }
  }

  @media (max-width: 920px) {
    .hud__row {
      grid-template-columns: 1fr;
      justify-items: stretch;
    }

    .hud__target {
      order: -1;
      justify-self: center;
    }

    .hud__stats,
    .hud__input {
      justify-self: stretch;
      justify-content: space-between;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .hud__banner {
      display: none;
    }

    .hud__target-key,
    .hud__feedback,
    .stat__value--pop {
      animation: none;
    }
  }
</style>
