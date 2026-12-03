import type { LogEvent } from '../../replication/replication-result.js';
import { selectLogEvents, selectPartIds } from './log-queries.js';

/**
 * The total time the accepted parts spent in the line during a window,
 * computed from the log alone: for each part that arrived and was not lost,
 * max(0, min(exit, to) − max(arrival, from)), where the exit is its move into
 * one of `exitIds`. By Little's law in a finite window (Little 2011, LL.2) it
 * equals the area under the WIP curve in the window,
 * `wipAverage × (to − from)`.
 *
 * @param log - The replication log; `null` is an error of the test.
 * @param exitIds - The ids of the sinks and scraps.
 * @param fromSec - The start of the window, in seconds.
 * @param toSec - The end of the window, in seconds.
 * @returns The total time, in seconds.
 *
 * @example
 * const totalSec = sumTimeInWindowSec(result.log, ['snk1'], 600, 28_800);
 */
export function sumTimeInWindowSec(
  log: readonly LogEvent[] | null,
  exitIds: readonly string[],
  fromSec: number,
  toSec: number,
): number {
  const lostIds = new Set(selectPartIds(log, 'lose'));
  const exitSecById = new Map(
    selectLogEvents(log, 'move')
      .filter(({ toId }) => exitIds.includes(toId))
      .map(({ partId, tSec }) => [partId, tSec]),
  );

  return selectLogEvents(log, 'arrive')
    .filter(({ partId }) => !lostIds.has(partId))
    .reduce((totalSec, { partId, tSec }) => {
      const startSec = Math.max(tSec, fromSec);
      const endSec = Math.min(exitSecById.get(partId) ?? toSec, toSec);

      return totalSec + Math.max(0, endSec - startSec);
    }, 0);
}
