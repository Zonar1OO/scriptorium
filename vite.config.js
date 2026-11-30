import { defineConfig } from 'vite';
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

// app.js and the feature modules are intentionally classic scripts: they share
// the existing global app state. Vite only bundles type=module scripts, so copy
// the classic scripts into dist explicitly after Vite has built index.html.
function copyClassicScripts() {
  return {
    name: 'copy-scriptorium-classic-scripts',
    apply: 'build',
    async closeBundle() {
      const outDir = path.resolve('www');
      await mkdir(path.join(outDir, 'js'), { recursive: true });
      await cp(path.resolve('js'), path.join(outDir, 'js'), { recursive: true, force: true });
    }
  };
}

export default defineConfig({
  base: './',
  publicDir: 'public',
  plugins: [copyClassicScripts()],
  build: {
    outDir: 'www',
    emptyOutDir: true,
    target: 'es2020'
  }
});