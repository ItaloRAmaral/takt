import { configDefaults, defineConfig } from 'vitest/config';
import baseConfig from './vitest.config.mjs';

// Built by hand, not with `mergeConfig`: it concatenates lists, so the base
// `exclude` would leave out the long specs themselves.
export default defineConfig((env) => {
  const base = baseConfig(env);

  return {
    ...base,
    test: {
      ...base.test,
      include: ['src/**/*.long.spec.ts'],
      exclude: configDefaults.exclude,
      testTimeout: 540_000,
    },
  };
});
