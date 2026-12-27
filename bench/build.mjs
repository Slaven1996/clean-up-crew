// Usage: node bench/build.mjs <game folder> <output folder>
// A release build, except that it keeps `window.game`, which the benchmark needs to
// place the camera. No commit needs any change for this. It runs as its own process
// because Windows can't delete another commit's Vite while it is still loaded.
import path from 'node:path';
import { build } from 'vite';

const [source, outDir] = process.argv.slice(2);
await build({
  root: source,
  configFile: path.join(source, 'vite.config.js'),
  logLevel: 'warn',
  define: { 'import.meta.env.DEV': 'true' },
  build: { outDir, emptyOutDir: true },
});
