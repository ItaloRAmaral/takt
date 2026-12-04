import { existsSync } from 'node:fs';
import path from 'node:path';
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config';
import baseConfig from './vitest.config.mjs';

// Specs that still run in `nx test` and in CI, but not under mutation:
// - the demo plant spec runs 30 replications of 8 h per scenario over nearly
//   the whole replication, which made it run for almost every surviving
//   mutant;
// - the shift literature spec runs thousands of replications, and the
//   steady-state one long replications, over code the unit tests already
//   cover;
// - the golden run spec would kill almost every mutant of the engine and
//   hide weak tests, when mutation exists to prove that the tests named
//   after a rule check something.
const excludedSpecs = [
  'src/replication/demo-line.spec.ts',
  'src/modes/literature-shift.spec.ts',
  'src/modes/literature-steady-state.spec.ts',
  'src/modes/golden-run.spec.ts',
];

// A renamed spec would stop matching and silently slow or weaken mutation.
for (const spec of excludedSpecs) {
  if (!existsSync(path.join(import.meta.dirname, spec))) {
    throw new Error(`The excluded spec ${spec} no longer exists.`);
  }
}

export default defineConfig((env) =>
  mergeConfig(baseConfig(env), {
    test: { exclude: [...configDefaults.exclude, ...excludedSpecs] },
  }),
);
