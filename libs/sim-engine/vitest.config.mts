import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/libs/sim-engine',
  test: {
    name: 'sim-engine',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    // The long specs run only in the nightly CI (`test-long`).
    exclude: [...configDefaults.exclude, '**/*.long.spec.ts'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
      include: ['src/**/*.ts'],
      // Generated reference data, not code.
      exclude: ['src/**/*.spec.ts', 'src/tests/fixtures/fdlibm-cases.ts'],
      thresholds: { lines: 90, branches: 90 },
    },
  },
}));
