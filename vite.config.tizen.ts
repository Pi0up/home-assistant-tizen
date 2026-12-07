import { defineConfig } from 'vite';

export default defineConfig({
  root: 'tizen-app',
  base: './',
  build: {
    target: 'es2017',
    outDir: '../dist/tizen-app',
    emptyOutDir: true,
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    host: true,
  },
});
