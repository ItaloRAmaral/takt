import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// The same runs in Node and in each browser engine, each writing what they
// cost there. One environment at a time (the target runs the Node project,
// then the browser one): run side by side, they slow each other down and the
// times stop measuring the engine.
export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/sim-engine-limits',
  test: {
    watch: false,
    globals: true,
    reporters: ['default'],
    testTimeout: 900_000,
    fileParallelism: false,
    maxWorkers: 1,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['measurements/limits/*.node.measure.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['measurements/limits/*.browser.measure.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: 'chromium' },
              { browser: 'firefox' },
              { browser: 'webkit' },
            ],
          },
        },
      },
    ],
  },
});
