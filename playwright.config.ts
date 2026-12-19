import { defineConfig, devices } from '@playwright/test'

// A subfolder, as on GitHub Pages
const address = 'http://localhost:4317/last-jar/'

export default defineConfig({
  testDir: 'tests/browser',
  outputDir: 'dist/browser-tests',
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { baseURL: address, screenshot: 'only-on-failure' },
  projects: [
    { name: 'keyboard', testMatch: 'keyboard.spec.ts', use: { ...devices['Desktop Chrome'], locale: 'en-US' } },
    { name: 'touch phone', testMatch: 'touch.spec.ts', use: { ...devices['Pixel 7 landscape'], locale: 'de-DE' } },
    { name: 'offline', testMatch: 'offline.spec.ts', use: { ...devices['Desktop Chrome'] } }
  ],
  // Tests play the built game, so build it first; `npm run test:browser` does.
  webServer: { command: 'npx vite preview --port 4317 --strictPort --base /last-jar/', url: address }
})
