import { tQuantile975 } from './t-quantile.js';

/**
 * The mean of an indicator across replications, with its 95% confidence
 * interval, over the replications in which it has a value (RN-SIM-003).
 */
export interface Estimate {
  /** The mean; `null` when no replication has a value. */
  readonly mean: number | null;
  /** The half-width of the 95% interval; `null` below 2 values. */
  readonly halfWidth: number | null;
  /** How many replications have a value, the "k of N". */
  readonly count: number;
}

/**
 * Estimates the mean of an indicator and its 95% confidence interval by
 * Student's t over the values that are not `null` (RN-SIM-003). When every
 * value equals the first, the mean is that value and the half-width is 0,
 * since Σx/k of equal copies does not always give the value back.
 *
 * @param values - The indicator in each replication, `null` where it has no value.
 * @returns The mean, the half-width and the count of values.
 *
 * @example
 * estimateMean([1, null, 3]); // { mean: 2, halfWidth: 12.706204736174705, count: 2 }
 */
export function estimateMean(values: readonly (number | null)[]): Estimate {
  const present = values.filter((value) => value !== null);
  const count = present.length;
  const first = present[0];

  if (first === undefined) {
    return { mean: null, halfWidth: null, count };
  }

  if (present.every((value) => value === first)) {
    return { mean: first, halfWidth: count === 1 ? null : 0, count };
  }

  return { ...meanWithHalfWidth(present), count };
}

// Law (WSC 2004 and 2023): X̄ ± t(0.975; k − 1) · S/√k, with S² over k − 1
function meanWithHalfWidth(values: readonly number[]): {
  mean: number;
  halfWidth: number;
} {
  const count = values.length;
  let sum = 0;

  for (const value of values) {
    sum += value;
  }

  const mean = sum / count;
  let squaredDeviationSum = 0;

  for (const value of values) {
    squaredDeviationSum += (value - mean) * (value - mean);
  }

  const standardDeviation = Math.sqrt(squaredDeviationSum / (count - 1));

  return {
    mean,
    halfWidth: (tQuantile975(count - 1) * standardDeviation) / Math.sqrt(count),
  };
}
