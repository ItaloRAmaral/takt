import { itemAt } from '../collections/item-at.js';
import {
  cancelSlot,
  scheduleSlot,
  slotTimeSec,
} from '../events/event-queue.js';
import { nextUniform } from '../rng/mrg32k3a.js';
import { decideDestination } from './routing.js';
import {
  changeStatus,
  record,
  scheduleDrawn,
  statusOf,
  type Run,
  type Station,
} from './run-state.js';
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
  changeStatus(run, station, 'busy', tSec);
  record(run, { tSec, type: 'start', stationId: station.id, partId });
  scheduleDrawn(run, itemAt(run.slotByElement, station.index), tSec);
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

/**
 * Fails a station on the calendar clock, whatever it is doing: a part in
 * process stops and keeps the processing it still needs, a finished part
 * stays, and nothing enters or leaves until the repair, drawn from the
 * station's repair stream (RN-SIM-015).
 *
 * @param run - The replication; it changes.
 * @param station - The station, which has failures and is not down.
 * @param tSec - When it fails, in seconds.
 *
 * @example
 * failStation(run, station, tSec);
 */
export function failStation(run: Run, station: Station, tSec: number): void {
  if (statusOf(run, station) === 'busy') {
    const finishSlot = itemAt(run.slotByElement, station.index);

    // The finish is at or after tSec, so the difference is never negative.
    run.pausedRemainingSecByElement[station.index] =
      slotTimeSec(run.queue, finishSlot) - tSec;
    cancelSlot(run.queue, finishSlot);
  }

  run.downByElement[station.index] = true;
  changeStatus(run, station, 'down', tSec);
  record(run, { tSec, type: 'fail', stationId: station.id });
  scheduleDrawn(run, itemAt(run.repairSlotByElement, station.index), tSec);
}

/**
 * Ends the repair of a station: it goes back to what it was doing, a part in
 * process finishes the processing it still needed, a finished part can move
 * again since it finished, and the next failure is drawn from the end of the
 * repair (RN-SIM-015).
 *
 * @param run - The replication; it changes.
 * @param station - The station, which is down.
 * @param tSec - When the repair ends, in seconds.
 *
 * @example
 * repairStation(run, station, tSec);
 */
export function repairStation(run: Run, station: Station, tSec: number): void {
  run.downByElement[station.index] = false;
  run.deadlockCheckDue = true;

  const status = statusOf(run, station);

  changeStatus(run, station, status, tSec);
  record(run, { tSec, type: 'repair', stationId: station.id });
  scheduleDrawn(run, itemAt(run.failureSlotByElement, station.index), tSec);

  if (status === 'busy') {
    scheduleSlot(
      run.queue,
      itemAt(run.slotByElement, station.index),
      tSec + itemAt(run.pausedRemainingSecByElement, station.index),
    );
  }
}
