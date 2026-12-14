import { estimateMean } from '../stats/estimate.js';
import { meanOf } from '../stats/mean-of.js';
import { SERIES_SLICE_SEC, type SeriesSlice } from '../stats/series.js';
import type { RunWarning } from './run-result.js';

/**
 * The fraction of the second half's mean WIP by which the shift's mean WIP
 * must fall below it for a shift to warn of a long transient (RN-SIM-011).
 * An estimate, from the relative bias of 10% in the research on the output
 * of the replications.
 */
export const SHIFT_WIP_DEFICIT_WARNING_RATIO = 0.1;

/**
 * The warning of a shift whose WIP mostly measures the line filling up
 * (RN-SIM-011). In each replication, over its whole 1-minute
 * slices, g = the mean WIP of the last ⌊n/2⌋ slices minus that of all n. The
 * shift warns when the mean of g passes 10% of the second half's mean WIP and
 * the 95% interval of g is entirely above 0. Fewer than 2 whole slices, or a
 * single replication, which has no interval, do not warn.
 *
 * @param series - The series of each completed replication of a shift.
 * @returns `LONG_TRANSIENT` with the mean WIP of the shift and of its second
 *   half, or no warning.
 *
 * @example
 * const warnings = transientWarningsOf(completed.map(({ series }) => series));
 */
export function transientWarningsOf(
  series: readonly (readonly SeriesSlice[])[],
): RunWarning[] {
  const shiftWips: number[] = [];
  const secondHalfWips: number[] = [];
  const deficits: number[] = [];

  for (const slices of series) {
    const wholeWips = slices
      .filter(({ startSec, endSec }) => endSec - startSec === SERIES_SLICE_SEC)
      .map(({ wipAverage }) => wipAverage);

    if (wholeWips.length < 2) {
      return [];
    }

    const shiftWip = meanOf(wholeWips);
    const secondHalfWip = meanOf(
      wholeWips.slice(wholeWips.length - Math.floor(wholeWips.length / 2)),
    );

    shiftWips.push(shiftWip);
    secondHalfWips.push(secondHalfWip);
    deficits.push(secondHalfWip - shiftWip);
  }

  const { mean, halfWidth } = estimateMean(deficits);

  if (mean === null || halfWidth === null || mean - halfWidth <= 0) {
    return [];
  }

  const secondHalfWipAverage = meanOf(secondHalfWips);

  if (mean <= SHIFT_WIP_DEFICIT_WARNING_RATIO * secondHalfWipAverage) {
    return [];
  }

  return [
    {
      code: 'LONG_TRANSIENT',
      wipAverage: meanOf(shiftWips),
      secondHalfWipAverage,
    },
  ];
}
