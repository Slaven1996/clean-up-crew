import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build works under /clean-up-crew/ on GitHub Pages
  // as well as at the root of a local preview.
  base: './',
  // three.js alone is larger than Vite's default 500 kB warning.
  build: { chunkSizeWarningLimit: 900 },
});
