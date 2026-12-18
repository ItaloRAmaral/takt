import { defineConfig, devices } from '@playwright/test';

const PORT = 4300;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  outputDir: 'test-output/playwright',
  forbidOnly: Boolean(process.env['CI']),
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `pnpm exec vite preview --outDir build/client --port ${String(PORT)} --strictPort`,
    cwd: import.meta.dirname,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: !process.env['CI'],
  },
});
