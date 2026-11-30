import { itemAt } from '../collections/item-at.js';
import { drawTimeSec } from '../distributions/variability.js';
import { scheduleSlot } from '../events/event-queue.js';
import { nextUniform } from '../rng/mrg32k3a.js';
import { decideDestination } from './routing.js';
import { changeStatus, record, type Run, type Station } from './run-state.js';
import { streamOf } from './stream-of.js';

/**
 * Starts processing a part that has just entered a station, and schedules
 * the end of processing after a cycle drawn from the station's stream.
 *
 * @param run - The replication; it changes.
 * @param station - The station, which holds the part.
 * @param partId - The part.
 * @param tSec - When processing starts, in seconds.
 *
 * @example
 * startProcessing(run, station, partId, tSec);
 */
export function startProcessing(
  run: Run,
  station: Station,
  partId: number,
  tSec: number,
): void {
  const slot = itemAt(run.slotByElement, station.index);

  changeStatus(run, station, 'busy', tSec);
  record(run, { tSec, type: 'start', stationId: station.id, partId });
  scheduleSlot(
    run.queue,
    slot,
    tSec + drawTimeSec(station.cycle, itemAt(run.streams, slot)),
  );
}

/**
 * Ends the processing of a station's part: one uniform of the station's
 * defect stream says whether the part is defective, drawn at every end even
 * with a defect rate of 0; the part decides its destination (RN-SIM-006,
 * RN-SIM-019); it can move from `tSec` on, and the station is blocked until
 * it does (RN-SIM-014).
 *
 * @param run - The replication; it changes.
 * @param station - The station.
 * @param tSec - When processing ends, in seconds.
 *
 * @example
 * finishProcessing(run, station, tSec);
 */
export function finishProcessing(
  run: Run,
  station: Station,
  tSec: number,
): void {
  const partId = itemAt(itemAt(run.partsByElement, station.index), 0);
  const defective =
    nextUniform(streamOf(run.defectStreams, station)) < station.defectRate;

  run.availableSinceSec[station.index] = tSec;
  run.deadlockCheckDue = true;
  run.finishCountByElement[station.index] =
    itemAt(run.finishCountByElement, station.index) + 1;

  if (defective) {
    run.defectCountByElement[station.index] =
      itemAt(run.defectCountByElement, station.index) + 1;
  }

  changeStatus(run, station, 'blocked', tSec);
  record(run, {
    tSec,
    type: 'finish',
    stationId: station.id,
    partId,
    defective,
  });
  decideDestination(run, station, partId, defective);
}
