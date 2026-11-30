import { itemAt } from '../collections/item-at.js';
import type { CompiledElement } from '../model/compiled-plant.js';
import { recordSeriesExit } from '../stats/series.js';
import { chooseInput } from './choose-input.js';
import { enterConveyor, releaseConveyorFront } from './conveyors.js';
import { chooseShortestQueue, SHORTEST_QUEUE } from './routing.js';
import {
  changeStatus,
  changeWip,
  countStep,
  record,
  refreshHeadAvailability,
  type Run,
} from './run-state.js';
import { startProcessing } from './stations.js';

/**
 * Moves the parts that can move at an instant: the elements with room pull,
 * in document order, and the sweep repeats until a whole pass moves nothing
 * (RN-SIM-018). Every move counts against the event limit.
 *
 * @param run - The replication; it changes.
 * @param tSec - The instant, in seconds.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` when the moves pass the limit.
 *
 * @example
 * moveParts(run, tSec);
 */
export function moveParts(run: Run, tSec: number): void {
  let moved = true;

  while (moved) {
    moved = false;

    for (const element of run.plant.elements) {
      if (pullInto(run, element, tSec)) {
        moved = true;
      }
    }
  }
}

/**
 * Whether an element has room for one more part now: a station without a
 * part and not under repair (RN-SIM-015), a buffer below its capacity, a
 * conveyor below its capacity whose belt moved the spacing since the last
 * entry (RN-SIM-016), a sink or a scrap. A source never receives parts.
 *
 * @param run - The replication.
 * @param element - The element.
 * @returns Whether a part can move into it.
 *
 * @example
 * hasRoom(run, station);
 */
export function hasRoom(run: Run, element: CompiledElement): boolean {
  const heldCount = itemAt(run.partsByElement, element.index).length;

  switch (element.kind) {
    case 'station':
      return heldCount === 0 && !itemAt(run.downByElement, element.index);

    case 'buffer':
      return heldCount < element.capacity;

    case 'conveyor':
      return (
        heldCount < element.capacity &&
        itemAt(run.entryOpenByElement, element.index)
      );

    case 'sink':
    case 'scrap':
      return true;

    case 'source':
      return false;
  }
}

/**
 * Whether the part available at an element goes to another: never while the
 * element is under repair (RN-SIM-015); otherwise when it chose that
 * element, or it routes by shortest queue and that element is the shortest
 * with room now (RN-SIM-019).
 *
 * @param run - The replication.
 * @param fromIndex - The element holding the part; it has an available part.
 * @param toIndex - The element that would pull it.
 * @returns Whether the part goes there.
 *
 * @example
 * acceptsHead(run, buffer.index, station.index);
 */
export function acceptsHead(
  run: Run,
  fromIndex: number,
  toIndex: number,
): boolean {
  if (itemAt(run.downByElement, fromIndex)) {
    return false;
  }

  const head = itemAt(itemAt(run.partsByElement, fromIndex), 0);
  const destination = itemAt(run.destinationByPart, head - 1);

  if (destination !== SHORTEST_QUEUE) {
    return destination === toIndex;
  }

  return (
    chooseShortestQueue(
      itemAt(run.shortestQueueTargetsByElement, fromIndex),
      run.partsByElement,
      run.hasRoomAt,
    ) === toIndex
  );
}

function pullInto(run: Run, element: CompiledElement, tSec: number): boolean {
  if (element.kind === 'source' || !hasRoom(run, element)) {
    return false;
  }

  const fromIndex = chooseInput(
    element.inputIndices,
    run.availableSinceSec,
    run.headReworkedAt,
    itemAt(run.acceptsFromByElement, element.index),
  );

  if (fromIndex === -1) {
    return false;
  }

  movePart(run, itemAt(run.plant.elements, fromIndex), element, tSec);

  return true;
}

function movePart(
  run: Run,
  from: CompiledElement,
  to: CompiledElement,
  tSec: number,
): void {
  countStep(run);

  const fromParts = itemAt(run.partsByElement, from.index);
  const partId = itemAt(fromParts, 0);

  fromParts.shift();
  releaseHead(run, from, tSec);
  record(run, { tSec, type: 'move', partId, fromId: from.id, toId: to.id });

  switch (to.kind) {
    case 'sink':
      leaveLine(run, partId, tSec);

      return;

    case 'scrap':
      run.counts.scrapCount += 1;
      changeWip(run, tSec, -1);

      return;

    case 'station':
      enter(run, to, partId, tSec);
      startProcessing(run, to, partId, tSec);

      return;

    case 'buffer':
      enter(run, to, partId, tSec);
      refreshHeadAvailability(run, to);
      run.deadlockCheckDue = true;

      return;

    case 'conveyor':
      enter(run, to, partId, tSec);
      enterConveyor(run, to, partId, tSec);

      return;

    case 'source':
      throw new Error(`The element ${to.id} cannot receive parts.`);
  }
}

function releaseHead(run: Run, from: CompiledElement, tSec: number): void {
  switch (from.kind) {
    case 'station':
      // A station holds one part, so after it moves the station has none.
      run.availableSinceSec[from.index] = Infinity;
      changeStatus(run, from, 'starved', tSec);

      return;

    case 'source':
    case 'buffer':
      run.decidedPartByElement[from.index] = 0;
      refreshHeadAvailability(run, from);

      return;

    case 'conveyor':
      releaseConveyorFront(run, from, tSec);

      return;

    case 'sink':
    case 'scrap':
      throw new Error(`The element ${from.id} has no part to give.`);
  }
}

function enter(
  run: Run,
  to: CompiledElement,
  partId: number,
  tSec: number,
): void {
  itemAt(run.partsByElement, to.index).push(partId);
  run.entrySecByPart[partId - 1] = tSec;
}

function leaveLine(run: Run, partId: number, tSec: number): void {
  const leadTimeSec = tSec - itemAt(run.arrivalSecByPart, partId - 1);

  run.counts.exitCount += 1;
  run.counts.leadTimeSumSec += leadTimeSec;
  recordSeriesExit(run.series, tSec, leadTimeSec);
  changeWip(run, tSec, -1);
}
