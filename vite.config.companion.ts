import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2017',
    outDir: 'dist',
    emptyOutDir: false,
    lib: {
      entry: 'ha-companion/src/index.ts',
      name: 'HATizenBridge',
      formats: ['iife'],
      fileName: () => 'ha-tizen-bridge.js',
    },
    minify: 'esbuild',
  },
});
