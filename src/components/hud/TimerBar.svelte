<script lang="ts">
  let { progress }: { progress: number } = $props();

  const clamped = $derived(Math.min(Math.max(progress, 0), 1));
  const low = $derived(clamped <= 0.2);
</script>

<div
  class="timer"
  role="progressbar"
  aria-label="Time remaining"
  aria-valuemin={0}
  aria-valuemax={100}
  aria-valuenow={Math.round(clamped * 100)}
>
  <div
    class="timer__fill {low ? 'timer__fill--low' : ''}"
    style:width={`${clamped * 100}%`}
  ></div>
</div>

<style>
  .timer {
    height: 5px;
    border-radius: 999px;
    background: rgba(137, 163, 219, 0.14);
    overflow: hidden;
  }

  .timer__fill {
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--color-accent-strong), var(--color-accent));
    transition: width 120ms linear;
  }

  .timer__fill--low {
    background: linear-gradient(90deg, #ff5d6c, var(--color-danger));
  }
</style>
