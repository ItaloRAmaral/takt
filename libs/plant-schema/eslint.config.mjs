import { defineConfig } from 'eslint/config';
import baseConfig, { browserGlobals } from '../../eslint.config.mjs';

const forbiddenImportPaths = [
  {
    name: '@takt/sim-engine',
    message: 'The plant schema never depends on the engine (ADR-0001).',
  },
];

const testHelperPattern = {
  regex: '(^|/)tests/',
  message: 'Test helpers are for specs only: they stay out of the build.',
};

export default defineConfig(
  baseConfig,
  {
    rules: {
      'no-restricted-globals': ['error', ...browserGlobals],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { paths: forbiddenImportPaths },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts', 'src/tests/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: forbiddenImportPaths,
          patterns: [testHelperPattern],
        },
      ],
    },
  },
  {
    // The engine imports these files through their own package paths, so they
    // must load no Zod and no schema (ADR-0015, ADR-0016).
    files: ['src/apply-scenario.ts', 'src/limits.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: forbiddenImportPaths,
          patterns: [
            testHelperPattern,
            {
              regex: '.*',
              allowTypeImports: true,
              message:
                'A file of a package subpath imports only types: the engine loads it (ADR-0016).',
            },
          ],
        },
      ],
    },
  },
);
