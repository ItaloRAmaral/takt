import { existsSync } from 'node:fs';
import path from 'node:path';
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config.mjs';

// The demo plant spec checks the product's example plant: 30 replications of
// 8 h per scenario over nearly the whole replication, which made it run for
// almost every surviving mutant. It still runs in `nx test` and in CI.
const demoLineSpec = 'src/replication/demo-line.spec.ts';

// A renamed spec would stop matching and silently slow mutation again.
if (!existsSync(path.join(import.meta.dirname, demoLineSpec))) {
  throw new Error(`The excluded spec ${demoLineSpec} no longer exists.`);
}

export default defineConfig((env) =>
  mergeConfig(baseConfig(env), {
    test: { exclude: [...configDefaults.exclude, demoLineSpec] },
  }),
);
