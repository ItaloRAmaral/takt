import type { Plant } from '@takt/plant-schema';
import type { RunOptions } from '../replication/run-options.js';
import { GOLDEN_RUNS } from '../tests/fixtures/golden-runs.js';
import { fingerprintJson } from '../tests/helpers/fingerprint-json.js';
import { makeScenario, testLimits } from '../tests/helpers/make-plant.js';
import { requireValidPlant } from '../tests/helpers/require-valid-plant.js';
import { fullPlant } from '../tests/helpers/test-plants.js';
import { ENGINE_VERSION } from '../version.js';
import { run } from './run.js';

const options: RunOptions = { limits: testLimits, recordLog: true };

const goldenPlant: Plant = requireValidPlant({
  ...fullPlant,
  scenarios: [makeScenario({ durationSec: 3600, replicationCount: 5 })],
});

describe('golden run', () => {
  it('RN-SIM-001: a run gives the fingerprint recorded for this engine version', () => {
    const result = run(goldenPlant, 'base', options);

    expect(fingerprintJson(result)).toBe(GOLDEN_RUNS[ENGINE_VERSION]);
  });
});
