import type { Estimate } from '../../stats/estimate.js';

/**
 * How many seeds give a confidence interval that holds the target, ends
 * included. An estimate with no mean or no half-width holds nothing.
 *
 * @param seeds - The seeds to run.
 * @param target - The value the intervals should hold.
 * @param estimateOf - Runs one seed and returns its estimate.
 * @returns The count of seeds whose interval holds the target.
 *
 * @example
 * const count = countCoveringSeeds([1, 2, 3], 240 / 255, availabilityOf);
 */
export function countCoveringSeeds(
  seeds: readonly number[],
  target: number,
  estimateOf: (seed: number) => Estimate,
): number {
  let count = 0;

  for (const seed of seeds) {
    const { mean, halfWidth } = estimateOf(seed);

    if (mean === null || halfWidth === null) {
      continue;
    }

    if (mean - halfWidth <= target && target <= mean + halfWidth) {
      count += 1;
    }
  }

  return count;
}
