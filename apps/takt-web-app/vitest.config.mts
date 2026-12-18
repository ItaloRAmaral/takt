import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/takt-web-app-vitest',
  test: {
    watch: false,
    globals: true,
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8',
      include: ['app/**/*.{ts,tsx}'],
      exclude: [
        'app/**/*.spec.{ts,tsx}',
        // Mounting and configuration only; covered by the end-to-end tests.
        'app/root.tsx',
        'app/routes.ts',
        'app/routes/home.tsx',
        // Worker entry: v8 coverage does not count code run in a worker.
        'app/simulation/simulation.worker.ts',
        // One line that starts the browser worker; covered by the end-to-end tests.
        'app/simulation/create-browser-worker.ts',
        // The canvas, camera and lights only draw; the boxes are tested in PlantBoxes.
        'app/scene/plant-scene.tsx',
      ],
      thresholds: { lines: 90, branches: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'takt-web-app',
          environment: 'node',
          include: ['app/**/*.spec.{ts,tsx}', 'e2e/**/*.spec.ts'],
          exclude: ['app/**/*.browser.spec.tsx'],
        },
      },
      {
        extends: true,
        test: {
          name: 'takt-web-app-browser',
          include: ['app/**/*.browser.spec.tsx'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
