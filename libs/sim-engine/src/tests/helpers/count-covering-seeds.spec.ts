import type { Estimate } from '../../stats/estimate.js';
import { countCoveringSeeds } from './count-covering-seeds.js';

const estimates: Record<number, Estimate> = {
  1: { mean: 11, halfWidth: 1, count: 5 },
  2: { mean: 12, halfWidth: 1, count: 5 },
  3: { mean: 9, halfWidth: 1, count: 5 },
  4: { mean: 10.5, halfWidth: 0.4, count: 5 },
  5: { mean: 10, halfWidth: null, count: 1 },
  6: { mean: null, halfWidth: null, count: 0 },
};

function estimateOf(seed: number): Estimate {
  const estimate = estimates[seed];

  if (estimate === undefined) {
    throw new Error(`No estimate for seed ${String(seed)}.`);
  }

  return estimate;
}

describe('countCoveringSeeds', () => {
  it('counts the seeds whose interval holds the target, ends included', () => {
    const count = countCoveringSeeds([1, 2, 3, 4], 10, estimateOf);

    expect(count).toBe(2);
  });

  it('does not count an estimate with no half-width or no mean', () => {
    const count = countCoveringSeeds([5, 6], 10, estimateOf);

    expect(count).toBe(0);
  });
});
