<script lang="ts">
  import { onDestroy, onMount, type Component } from 'svelte';
  import HUD from './components/hud/HUD.svelte';
  import AppLayout from './components/layout/AppLayout.svelte';
  import GameOverScreen from './components/menu/GameOverScreen.svelte';
  import PauseScreen from './components/menu/PauseScreen.svelte';
  import StartScreen from './components/menu/StartScreen.svelte';
  import { createGameConfig, type DifficultyId } from './game/config/difficulty';
  import type { GameController } from './game/engine/GameController';
  import { GameEngine } from './game/engine/GameEngine';
  import { GameStore } from './stores/game.svelte';
  import { ScoreStore } from './stores/scores.svelte';
  import { SoundStore } from './stores/sound.svelte';

  type CanvasComponent = Component<{ controller: GameController }>;

  const engine = new GameEngine();
  const game = new GameStore();
  const sound = new SoundStore();
  const scores = new ScoreStore();
  game.connect(engine.controller);
  sound.connect(engine.controller);

  const scoreUnsubscribers = [
    engine.controller.on('game:start', () => scores.clearNewBest()),
    engine.controller.on('game:over', (result) => scores.recordResult(game.difficulty, result.score)),
  ];

  let CanvasComponent = $state.raw<CanvasComponent | null>(null);
  let disposed = false;

  import('./three/GameCanvas.svelte').then((module) => {
    if (!disposed) CanvasComponent = module.default;
  });

  function startRound(): void {
    engine.controller.start(createGameConfig(game.difficulty));
  }

  function setDifficulty(difficulty: DifficultyId): void {
    game.setDifficulty(difficulty);
  }

  function unlockAudio(): void {
    sound.unlock();
  }

  onMount(() => {
    engine.start();
    window.addEventListener('pointerdown', unlockAudio, { capture: true, once: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, once: true });
  });

  onDestroy(() => {
    disposed = true;
    window.removeEventListener('pointerdown', unlockAudio, { capture: true });
    window.removeEventListener('keydown', unlockAudio, { capture: true });
    for (const unsubscribe of scoreUnsubscribers) unsubscribe();
    sound.disconnect();
    sound.destroy();
    game.disconnect();
    engine.destroy();
  });
</script>

<AppLayout>
  {#snippet canvas()}
    {#if CanvasComponent}
      <CanvasComponent controller={engine.controller} />
    {:else}
      <div class="stage-loading" aria-hidden="true"></div>
    {/if}
  {/snippet}

  {#snippet overlay()}
    {#if game.status !== 'idle'}
      <HUD {game} {sound} onpause={() => engine.controller.pause()} />
    {/if}

    {#if game.status === 'idle'}
      <StartScreen
        onstart={startRound}
        difficulty={game.difficulty}
        ondifficulty={setDifficulty}
        bestScores={scores.bestScores}
        {sound}
      />
    {:else if game.status === 'paused'}
      <PauseScreen
        onresume={() => engine.controller.resume()}
        onrestart={startRound}
        onquit={() => engine.controller.reset()}
        {sound}
      />
    {:else if game.status === 'gameover'}
      <GameOverScreen
        result={game.result}
        difficultyLabel={game.difficultyLabel}
        bestScore={scores.bestScores[game.difficulty]}
        isNewBest={scores.isNewBest}
        onrestart={startRound}
        onmenu={() => engine.controller.reset()}
        {sound}
      />
    {/if}
  {/snippet}
</AppLayout>

<style>
  .stage-loading {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 50% 62%, rgba(39, 53, 79, 0.4) 0%, rgba(7, 10, 16, 0) 62%),
      #070a10;
  }
</style>
