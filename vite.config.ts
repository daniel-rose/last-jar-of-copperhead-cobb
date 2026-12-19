import { defineConfig } from 'vitest/config'
import { offline } from './src/offline/build'

export default defineConfig({
  base: './', // GitHub Pages serves the game from a subfolder
  plugins: [offline()],
  build: {
    outDir: 'dist/game', // the prototype builds into dist/still-run
    target: 'es2022',
    chunkSizeWarningLimit: 1600 // Phaser alone is about 1.4 MB
  },
  optimizeDeps: { entries: ['index.html'] },
  test: { include: ['tests/**/*.test.ts'] }
})
