import type { MeanSeriesSlice } from '../../stats/mean-series.js';
import { itemAt } from '../../collections/item-at.js';

/**
 * A mean series built from columns, one value per slice: slices of 60 s
 * from 0, the last one ending at `endSec` when given.
 *
 * @param columns - The exits, WIP and lead times of each slice, of equal
 *   length, and the end of the last slice.
 * @returns The mean series.
 *
 * @example
 * const series = makeMeanSeries({ exitCounts: [0, 1], wipAverages: [0, 1], leadTimesSec: [null, 50] });
 */
export function makeMeanSeries(columns: {
  readonly exitCounts: readonly number[];
  readonly wipAverages: readonly number[];
  readonly leadTimesSec: readonly (number | null)[];
  readonly endSec?: number;
}): MeanSeriesSlice[] {
  const lastPosition = columns.exitCounts.length - 1;

  return columns.exitCounts.map((exitCount, position) => ({
    startSec: 60 * position,
    endSec:
      position === lastPosition && columns.endSec !== undefined
        ? columns.endSec
        : 60 * (position + 1),
    exitCount,
    wipAverage: itemAt(columns.wipAverages, position),
    leadTimeAverageSec: itemAt(columns.leadTimesSec, position),
  }));
}
