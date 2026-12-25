import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  build: {
    // The 3D scene is lazy-loaded as its own chunk containing Three.js, Threlte and the
    // procedural keyboard. It is intentionally larger than Vite's default 500 kB notice.
    chunkSizeWarningLimit: 850,
  },
});
