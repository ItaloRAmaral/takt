import { itemAt } from '../collections/item-at.js';
import { meanOf, weightedMeanOf, type WeightedValue } from './mean-of.js';
import type { SeriesSlice } from './series.js';

/** One slice of the mean series of the pilot replications (RN-SIM-009). */
export interface MeanSeriesSlice {
  /** When the slice starts, in seconds. */
  readonly startSec: number;
  /** When the slice ends, in seconds. */
  readonly endSec: number;
  /** The mean number of parts that left in the slice. */
  readonly exitCount: number;
  /** The mean time-weighted average of the parts in the line. */
  readonly wipAverage: number;
  /**
   * The lead time of the slice weighted by the exits of each replication, in
   * seconds; `null` when no part left in any.
   */
  readonly leadTimeAverageSec: number | null;
}

/**
 * Averages the series of several replications slice by slice: the exits and
 * the WIP as plain means, the lead time weighted by the exits (RN-SIM-009).
 * Every series comes from the same compiled plant, so the slices line up.
 *
 * @param series - The series of each replication, at least one.
 * @returns The mean series.
 * @throws {Error} Without a code, a defect of the engine: no series.
 *
 * @example
 * const series = meanSeriesOf(pilots.map(({ series }) => series));
 */
export function meanSeriesOf(
  series: readonly (readonly SeriesSlice[])[],
): MeanSeriesSlice[] {
  return itemAt(series, 0).map(({ startSec, endSec }, position) => {
    const slices = series.map((slices) => itemAt(slices, position));

    return {
      startSec,
      endSec,
      exitCount: meanOf(slices.map(({ exitCount }) => exitCount)),
      wipAverage: meanOf(slices.map(({ wipAverage }) => wipAverage)),
      leadTimeAverageSec: leadTimeOf(slices),
    };
  });
}

/**
 * The lead time of slices weighted by their exits; `null` when none has an
 * exit.
 *
 * @param slices - Slices with exits and lead times, mean or not.
 * @returns The weighted lead time, in seconds, or `null`.
 *
 * @example
 * leadTimeOf(batch);
 */
export function leadTimeOf(
  slices: readonly Pick<MeanSeriesSlice, 'exitCount' | 'leadTimeAverageSec'>[],
): number | null {
  const weighted: WeightedValue[] = [];

  for (const { exitCount, leadTimeAverageSec } of slices) {
    if (leadTimeAverageSec !== null) {
      weighted.push({ value: leadTimeAverageSec, weight: exitCount });
    }
  }

  return weighted.length === 0 ? null : weightedMeanOf(weighted);
}
