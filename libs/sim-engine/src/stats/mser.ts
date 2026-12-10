import { itemAt } from '../collections/item-at.js';
import { meanOf } from './mean-of.js';
import { SERIES_SLICE_SEC } from './series.js';

/** How many observations MSER-5 averages into one batch. */
export const MSER_BATCH_SIZE = 5;

/** The fewest observations MSER-5 runs on (AutoSimOA). */
export const MSER_MIN_OBSERVATION_COUNT = 100;

/** How many batches the MSER-5 search always keeps at the end (AutoSimOA). */
export const MSER_KEPT_BATCH_COUNT = 5;

/**
 * Averages a series into batches of {@link MSER_BATCH_SIZE} observations in a
 * row. The observations that do not fill a batch are at the end and are
 * dropped (RN-SIM-009).
 *
 * @param values - The series, in time order.
 * @returns The mean of each full batch, in order.
 *
 * @example
 * toBatchMeans([1, 2, 3, 4, 5, 6]); // [3]
 */
export function toBatchMeans(values: readonly number[]): number[] {
  const batchMeans: number[] = [];

  for (
    let start = 0;
    start + MSER_BATCH_SIZE <= values.length;
    start += MSER_BATCH_SIZE
  ) {
    batchMeans.push(meanOf(values.slice(start, start + MSER_BATCH_SIZE)));
  }

  return batchMeans;
}

/**
 * Finds the MSER-5 truncation of a series of batch means: the number of
 * batches d, from 0 to b − 6, that minimizes the squared standard error of
 * the mean of the batches left, with ties going to the smallest d
 * (RN-SIM-009).
 *
 * @param batchMeans - The batch means, from {@link toBatchMeans}.
 * @returns The number of batches to cut.
 * @throws {Error} Without a code, a defect of the engine: 5 batches or fewer.
 *
 * @example
 * mserTruncation([10, 10, 10, 0, 0, 0, 0, 0, 0]); // 3
 */
export function mserTruncation(batchMeans: readonly number[]): number {
  const batchCount = batchMeans.length;

  if (batchCount <= MSER_KEPT_BATCH_COUNT) {
    throw new Error(
      `MSER-5 needs more than ${String(MSER_KEPT_BATCH_COUNT)} batches, got ${String(batchCount)}.`,
    );
  }

  let tailMean = 0;
  let tailSquaredDeviationSum = 0;
  let bestTruncatedBatchCount = 0;
  let bestStatistic = Infinity;

  for (let batch = batchCount - 1; batch >= 0; batch--) {
    const value = itemAt(batchMeans, batch);
    const tailCount = batchCount - batch;
    // Welford (1962), run from the end: mean and Σ(Y − Ȳ)² of the tail [batch, b)
    const deviation = value - tailMean;
    tailMean += deviation / tailCount;
    tailSquaredDeviationSum += deviation * (value - tailMean);

    if (tailCount <= MSER_KEPT_BATCH_COUNT) {
      continue;
    }

    // White, Cobb and Spratt (2000): MSER(d) = Σ(Y − Ȳd)² / (b − d)²
    const statistic = tailSquaredDeviationSum / (tailCount * tailCount);

    if (statistic <= bestStatistic) {
      bestStatistic = statistic;
      bestTruncatedBatchCount = batch;
    }
  }

  return bestTruncatedBatchCount;
}

/**
 * Says whether an MSER-5 truncation is valid: AutoSimOA accepts it only when
 * 2d ≤ b − 5, so that it falls in the first half of the batches the search
 * looked at (RN-SIM-009).
 *
 * @param truncatedBatchCount - The truncation d, in batches.
 * @param batchCount - The number of batches b.
 * @returns Whether the truncation is valid.
 *
 * @example
 * isValidTruncation(8, 21); // true
 */
export function isValidTruncation(
  truncatedBatchCount: number,
  batchCount: number,
): boolean {
  return 2 * truncatedBatchCount <= batchCount - MSER_KEPT_BATCH_COUNT;
}

/**
 * Converts an MSER-5 truncation from batches of 1-minute slices to minutes.
 *
 * @param truncatedBatchCount - The truncation, in batches.
 * @returns The cut in minutes, a multiple of 5.
 *
 * @example
 * truncationMinOf(3); // 15
 */
export function truncationMinOf(truncatedBatchCount: number): number {
  return (truncatedBatchCount * MSER_BATCH_SIZE * SERIES_SLICE_SEC) / 60;
}
