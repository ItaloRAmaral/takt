import type { Plant } from '@takt/plant-schema';
import { makeScenario } from '../tests/helpers/make-plant.js';
import { makeHoldPlant } from '../tests/helpers/hold-plant.js';
import { makeWidePlant } from '../tests/helpers/wide-plant.js';
import { run } from './run.js';

const WIDE_DURATION_AT_LIMIT_SEC = 7800;

const HOLD_DURATION_AT_LIMIT_SEC = 1680;

const NODE_BUDGET_MS = 56_000;

const RESULT_BUDGET_BYTES = 300_000_000;

function withDuration(plant: Plant, durationSec: number): Plant {
  return {
    ...plant,
    scenarios: [makeScenario({ durationSec, replicationCount: 5 })],
  };
}

function byteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

describe('safety limits', () => {
  it('UC-SIM-002: a run of the wide plant that spends the default event limit finishes within the Node budget', () => {
    const plant = withDuration(makeWidePlant(50), WIDE_DURATION_AT_LIMIT_SEC);
    const startMs = performance.now();

    run(plant, 'base', { recordLog: false });

    expect(performance.now() - startMs).toBeLessThan(NODE_BUDGET_MS);
  });

  it('UC-SIM-002: a run that holds a part per arrival up to the default event limit returns a result within the memory budget', () => {
    const plant = withDuration(makeHoldPlant(50), HOLD_DURATION_AT_LIMIT_SEC);

    const result = run(plant, 'base', { recordLog: true });

    expect(byteLength(result)).toBeLessThan(RESULT_BUDGET_BYTES);
  });
});
