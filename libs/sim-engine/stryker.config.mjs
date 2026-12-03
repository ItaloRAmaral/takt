// Runs from the workspace root (see the `mutate` target): a sandbox of the
// project folder alone breaks the relative paths to tsconfig.base.json and
// to the root ESLint config used by the conformance spec.
export default {
  // Named explicitly: with pnpm, the default '@stryker-mutator/*' glob only
  // looks inside the core package's own folder and finds no plugins.
  plugins: [
    '@stryker-mutator/vitest-runner',
    '@stryker-mutator/typescript-checker',
  ],
  testRunner: 'vitest',
  // `related: false` so specs that import no source file (the lint
  // conformance spec) still run; with perTest coverage analysis each mutant
  // still runs only the tests that cover it. The mutation config leaves out
  // four specs: the demo plant, the two literature specs (shift and steady
  // state) and the golden run (see the file).
  vitest: {
    configFile: 'libs/sim-engine/vitest.mutation.config.mts',
    related: false,
  },
  checkers: ['typescript'],
  tsconfigFile: 'libs/sim-engine/tsconfig.lib.json',
  // Test helpers are not engine code: no mutants there.
  mutate: [
    'libs/sim-engine/src/**/*.ts',
    '!libs/sim-engine/src/**/*.spec.ts',
    '!libs/sim-engine/src/tests/**',
  ],
  // With the default (cores - 1 processes), the replication properties pass
  // Vitest's 5 s timeout in the dry run on a 12-core machine; 4 runs clean.
  concurrency: 4,
  thresholds: { high: 90, low: 80, break: 80 },
  reporters: ['clear-text', 'progress', 'html'],
  htmlReporter: { fileName: 'reports/mutation/sim-engine.html' },
};
