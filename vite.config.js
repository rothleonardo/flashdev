import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// No modo demo (`npm run demo`), todo import de api.js usa api.demo.js.
export default defineConfig(({ mode }) => ({
  build: { target: 'es2022' },
  resolve: {
    alias: mode === 'demo'
      ? [{ find: /^\.{1,2}\/api\.js$/, replacement: fileURLToPath(new URL('./src/api.demo.js', import.meta.url)) }]
      : [],
  },
}));
