import { leadTimeOf, type MeanSeriesSlice } from './mean-series.js';
import {
  isValidTruncation,
  MSER_BATCH_SIZE,
  mserTruncation,
  toBatchMeans,
  truncationMinOf,
} from './mser.js';

/**
 * The MSER-5 cut of one indicator (RN-SIM-009): valid, with its length;
 * invalid, past the first half of the batches, which asks for longer pilots;
 * or no data, for a lead time without exits to cut.
 */
export type IndicatorCut =
  | { readonly status: 'valid'; readonly cutMin: number }
  | { readonly status: 'invalid' }
  | { readonly status: 'noData' };

/** The MSER-5 cut of each indicator of the mean series. */
export interface WarmupCuts {
  /** The cut of the exits per slice. */
  readonly throughput: IndicatorCut;
  /** The cut of the WIP. */
  readonly wip: IndicatorCut;
  /** The cut of the lead time, with batches weighted by their exits. */
  readonly leadTime: IndicatorCut;
}

/**
 * Cuts each indicator of a mean series by MSER-5 (RN-SIM-009). The lead time
 * batches weigh each slice by its exits. The batches before the first one
 * with an exit count in the lead time cut. An empty batch after it leaves the
 * lead time without a cut.
 *
 * @param series - The mean series, in slices of 60 s, at least 30.
 * @returns The cut of each indicator.
 *
 * @example
 * const cuts = cutsOf(meanSeriesOf(pilots));
 */
export function cutsOf(series: readonly MeanSeriesSlice[]): WarmupCuts {
  return {
    throughput: cutOf(series.map(({ exitCount }) => exitCount)),
    wip: cutOf(series.map(({ wipAverage }) => wipAverage)),
    leadTime: leadTimeCutOf(series),
  };
}

/**
 * The warm-up suggested from the cuts of one attempt (RN-SIM-009): the
 * largest valid cut, when throughput and WIP are valid and the lead time is
 * valid or has no data.
 *
 * @param cuts - The cut of each indicator.
 * @returns The suggestion in minutes, or `null` when some cut is invalid.
 *
 * @example
 * suggestedWarmupMinOf({
 *   throughput: { status: 'valid', cutMin: 10 },
 *   wip: { status: 'valid', cutMin: 25 },
 *   leadTime: { status: 'noData' },
 * }); // 25
 */
export function suggestedWarmupMinOf(cuts: WarmupCuts): number | null {
  const { throughput, wip, leadTime } = cuts;

  if (
    throughput.status !== 'valid' ||
    wip.status !== 'valid' ||
    leadTime.status === 'invalid'
  ) {
    return null;
  }

  return Math.max(
    throughput.cutMin,
    wip.cutMin,
    leadTime.status === 'valid' ? leadTime.cutMin : 0,
  );
}

function cutOf(values: readonly number[]): IndicatorCut {
  const batchMeans = toBatchMeans(values);

  return checkedCutOf(mserTruncation(batchMeans), batchMeans.length);
}

function checkedCutOf(
  truncatedBatchCount: number,
  batchCount: number,
): IndicatorCut {
  if (!isValidTruncation(truncatedBatchCount, batchCount)) {
    return { status: 'invalid' };
  }

  return { status: 'valid', cutMin: truncationMinOf(truncatedBatchCount) };
}

function leadTimeCutOf(series: readonly MeanSeriesSlice[]): IndicatorCut {
  const batchLeadTimes = leadTimeBatchesOf(series);
  const firstExitBatch = batchLeadTimes.findIndex((value) => value !== null);

  if (firstExitBatch === -1) {
    return { status: 'noData' };
  }

  const tailBatchMeans: number[] = [];

  for (const value of batchLeadTimes.slice(firstExitBatch)) {
    if (value === null) {
      return { status: 'noData' };
    }

    tailBatchMeans.push(value);
  }

  if (!isValidTruncation(firstExitBatch, batchLeadTimes.length)) {
    return { status: 'invalid' };
  }

  return checkedCutOf(
    firstExitBatch + mserTruncation(tailBatchMeans),
    batchLeadTimes.length,
  );
}

function leadTimeBatchesOf(
  series: readonly MeanSeriesSlice[],
): (number | null)[] {
  const batches: (number | null)[] = [];

  for (
    let start = 0;
    start + MSER_BATCH_SIZE <= series.length;
    start += MSER_BATCH_SIZE
  ) {
    batches.push(leadTimeOf(series.slice(start, start + MSER_BATCH_SIZE)));
  }

  return batches;
}
