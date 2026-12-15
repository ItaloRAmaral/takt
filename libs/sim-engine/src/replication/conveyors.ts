import { itemAt } from '../collections/item-at.js';
import { cancelSlot, scheduleSlot } from '../events/event-queue.js';
import type { FinalConveyor } from './replication-result.js';
import { decideDestination } from './routing.js';
import { record, type Conveyor, type Run } from './run-state.js';

/**
 * How far a conveyor's belt has moved at an instant: its seconds of
 * movement, which stop counting while the belt is stopped (RN-SIM-016).
 *
 * @param run - The replication.
 * @param conveyor - The conveyor.
 * @param tSec - The instant, in seconds.
 * @returns The belt reading, in seconds.
 *
 * @example
 * beltSecAt(run, conveyor, tSec);
 */
export function beltSecAt(run: Run, conveyor: Conveyor, tSec: number): number {
  const beltSec = itemAt(run.beltSecByElement, conveyor.index);

  return itemAt(run.beltRunningByElement, conveyor.index)
    ? beltSec + (tSec - itemAt(run.beltSinceSecByElement, conveyor.index))
    : beltSec;
}

/**
 * Puts a part, already held by the conveyor, on the belt: it reaches the
 * end after `transitSec` of belt movement, and the next part may enter after
 * `spacingSec` (RN-SIM-016). A stopped belt schedules both when it moves
 * again, and the entry may leave it without room, so the instant looks for
 * a deadlock (RN-SIM-017).
 *
 * @param run - The replication; it changes.
 * @param conveyor - The conveyor, whose last part is the new one.
 * @param partId - The part.
 * @param tSec - When it enters, in seconds.
 *
 * @example
 * enterConveyor(run, conveyor, partId, tSec);
 */
export function enterConveyor(
  run: Run,
  conveyor: Conveyor,
  partId: number,
  tSec: number,
): void {
  const beltSec = beltSecAt(run, conveyor, tSec);

  run.entryBeltSecByPart[partId - 1] = beltSec;
  run.lastEntryBeltSecByElement[conveyor.index] = beltSec;
  run.entryOpenByElement[conveyor.index] = false;

  if (!itemAt(run.beltRunningByElement, conveyor.index)) {
    run.deadlockCheckDue = true;

    return;
  }

  scheduleEntrySpace(run, conveyor, tSec);

  if (itemAt(run.partsByElement, conveyor.index).length === 1) {
    scheduleFrontExit(run, conveyor, tSec);
  }
}

/**
 * Takes note that the conveyor's first part left the end: on a moving belt,
 * the next part's arrival at the end is scheduled.
 *
 * @param run - The replication; it changes.
 * @param conveyor - The conveyor, which no longer holds that part.
 * @param tSec - When the part left, in seconds.
 *
 * @example
 * releaseConveyorFront(run, conveyor, tSec);
 */
export function releaseConveyorFront(
  run: Run,
  conveyor: Conveyor,
  tSec: number,
): void {
  run.availableSinceSec[conveyor.index] = Infinity;

  const moving = itemAt(run.beltRunningByElement, conveyor.index);

  if (moving && itemAt(run.partsByElement, conveyor.index).length > 0) {
    scheduleFrontExit(run, conveyor, tSec);
  }
}

/**
 * The conveyor's first part reaches the end: it can move from `tSec` on and
 * decides its destination (RN-SIM-019).
 *
 * @param run - The replication; it changes.
 * @param conveyor - The conveyor.
 * @param tSec - When the part reaches the end, in seconds.
 *
 * @example
 * reachConveyorEnd(run, conveyor, tSec);
 */
export function reachConveyorEnd(
  run: Run,
  conveyor: Conveyor,
  tSec: number,
): void {
  const front = itemAt(itemAt(run.partsByElement, conveyor.index), 0);

  run.availableSinceSec[conveyor.index] = tSec;
  decideDestination(run, conveyor, front, false);
}

/**
 * Opens a conveyor's entry: the belt moved `spacingSec` since the last part
 * entered.
 *
 * @param run - The replication; it changes.
 * @param conveyor - The conveyor.
 *
 * @example
 * openConveyorEntry(run, conveyor);
 */
export function openConveyorEntry(run: Run, conveyor: Conveyor): void {
  run.entryOpenByElement[conveyor.index] = true;
}

/**
 * Stops, at the end of an instant, every moving belt whose first part is at
 * the end, and moves again every stopped belt whose first part left; the
 * pending events of a stopped belt wait for it to move (RN-SIM-016).
 *
 * @param run - The replication; it changes.
 * @param tSec - The instant, in seconds.
 *
 * @example
 * settleConveyors(run, tSec);
 */
export function settleConveyors(run: Run, tSec: number): void {
  for (const conveyor of run.conveyors) {
    const frontAtEnd =
      itemAt(run.availableSinceSec, conveyor.index) !== Infinity;
    const moving = itemAt(run.beltRunningByElement, conveyor.index);

    if (moving && frontAtEnd) {
      stopBelt(run, conveyor, tSec);
    } else if (!moving && !frontAtEnd) {
      startBelt(run, conveyor, tSec);
    }
  }
}

/**
 * Describes a conveyor at an instant.
 *
 * @param run - The replication, at the instant.
 * @param conveyor - The conveyor.
 * @param tSec - The instant, in seconds.
 * @returns Whether the belt moves, the belt each part still needs and the
 *   belt until the next entry.
 *
 * @example
 * const finalConveyor = describeConveyor(run, conveyor, run.plant.endSec);
 */
export function describeConveyor(
  run: Run,
  conveyor: Conveyor,
  tSec: number,
): FinalConveyor {
  return {
    elementId: conveyor.id,
    running: itemAt(run.beltRunningByElement, conveyor.index),
    partRemainingSec: itemAt(run.partsByElement, conveyor.index).map((partId) =>
      beltToEndSec(run, conveyor, partId, tSec),
    ),
    nextEntryInSec: itemAt(run.entryOpenByElement, conveyor.index)
      ? 0
      : beltToEntrySec(run, conveyor, tSec),
  };
}

function stopBelt(run: Run, conveyor: Conveyor, tSec: number): void {
  run.beltSecByElement[conveyor.index] = beltSecAt(run, conveyor, tSec);
  run.beltRunningByElement[conveyor.index] = false;
  run.deadlockCheckDue = true;

  if (!itemAt(run.entryOpenByElement, conveyor.index)) {
    cancelSlot(run.queue, itemAt(run.spaceSlotByElement, conveyor.index));
  }

  record(run, { tSec, type: 'conveyorStop', conveyorId: conveyor.id });
}

function startBelt(run: Run, conveyor: Conveyor, tSec: number): void {
  run.beltRunningByElement[conveyor.index] = true;
  run.beltSinceSecByElement[conveyor.index] = tSec;
  record(run, { tSec, type: 'conveyorStart', conveyorId: conveyor.id });

  if (!itemAt(run.entryOpenByElement, conveyor.index)) {
    scheduleEntrySpace(run, conveyor, tSec);
  }

  if (itemAt(run.partsByElement, conveyor.index).length > 0) {
    scheduleFrontExit(run, conveyor, tSec);
  }
}

function scheduleFrontExit(run: Run, conveyor: Conveyor, tSec: number): void {
  const front = itemAt(itemAt(run.partsByElement, conveyor.index), 0);

  scheduleSlot(
    run.queue,
    itemAt(run.exitSlotByElement, conveyor.index),
    tSec + beltToEndSec(run, conveyor, front, tSec),
  );
}

function scheduleEntrySpace(run: Run, conveyor: Conveyor, tSec: number): void {
  scheduleSlot(
    run.queue,
    itemAt(run.spaceSlotByElement, conveyor.index),
    tSec + beltToEntrySec(run, conveyor, tSec),
  );
}

function beltToEndSec(
  run: Run,
  conveyor: Conveyor,
  partId: number,
  tSec: number,
): number {
  const movedSec =
    beltSecAt(run, conveyor, tSec) - itemAt(run.entryBeltSecByPart, partId - 1);

  // A rounded belt reading must never give a negative delay.
  return Math.max(0, conveyor.transitSec - movedSec);
}

function beltToEntrySec(run: Run, conveyor: Conveyor, tSec: number): number {
  const movedSec =
    beltSecAt(run, conveyor, tSec) -
    itemAt(run.lastEntryBeltSecByElement, conveyor.index);

  // A rounded belt reading must never give a negative delay.
  return Math.max(0, conveyor.spacingSec - movedSec);
}
