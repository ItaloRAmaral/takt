import { itemAt } from '../collections/item-at.js';
import { scheduleSlot } from '../events/event-queue.js';
import { streamKeyOf, type StreamPurpose } from '../model/stream-key.js';
import type { RandomStream } from '../rng/mrg32k3a.js';
import type { TimeWeightedValue } from '../stats/time-weighted.js';
import { decideDestination, SHORTEST_QUEUE, UNDECIDED } from './routing.js';
import { drawnStreamKey, scheduleDrawn, type Run } from './run-state.js';
import type {
  SavedElement,
  SavedEvent,
  SavedReplication,
  SavedTimeWeightedValue,
} from './saved-state.js';

/**
 * Puts a new replication in the state a saved one ended in, so it continues
 * from there (RN-SIM-007): the elements, the parts and the statistics; the
 * random streams by key, each from where it stopped; and the pending events,
 * in the order they were scheduled. Events and draws already made keep the
 * old parameters. A failure the scenario added fails first from the start
 * of the continuation; a failure it removed is dropped. A saved stream the
 * plant no longer uses is carried, unchanged, for a later continuation. A
 * part ready to leave whose destination is still the shortest queue decides
 * again by its element's current rule, as a good part (RN-SIM-019).
 *
 * @param run - A replication just created from the compiled plant, with no
 *   event scheduled; it changes.
 * @param saved - The saved replication with the same number, which a
 *   compatible plant accepted (`compilePlant`); it does not change.
 *
 * @example
 * restoreRun(run, itemAt(plant.savedState.replications, replication));
 */
export function restoreRun(run: Run, saved: SavedReplication): void {
  saved.elements.forEach((element, index) => {
    restoreElement(run, index, element);
  });
  restoreParts(run, saved);
  restoreStreams(run, saved);
  restoreEvents(run, saved.events);
  scheduleAddedFailures(run);
  routeStrandedHeads(run);
  restoreTimeWeighted(run.wip, saved.wip);
  run.counts.exitCount = saved.exitCount;
  run.counts.leadTimeSumSec = saved.leadTimeSumSec;
  run.counts.scrapCount = saved.scrapCount;
  run.counts.reworkCount = saved.reworkCount;
}

function restoreElement(run: Run, index: number, saved: SavedElement): void {
  const clock = itemAt(run.statusClockByElement, index);

  itemAt(run.partsByElement, index).push(...saved.partIds);
  run.availableSinceSec[index] = saved.availableSinceSec ?? Infinity;
  run.decidedPartByElement[index] = saved.decidedPartId;
  run.downByElement[index] = saved.down;
  run.pausedRemainingSecByElement[index] = saved.pausedRemainingSec;
  run.beltRunningByElement[index] = saved.beltRunning;
  run.beltSecByElement[index] = saved.beltSec;
  run.beltSinceSecByElement[index] = saved.beltSinceSec;
  run.entryOpenByElement[index] = saved.entryOpen;
  run.lastEntryBeltSecByElement[index] = saved.lastEntryBeltSec;
  run.arrivalCountByElement[index] = saved.arrivalCount;
  run.lostCountByElement[index] = saved.lostCount;
  run.finishCountByElement[index] = saved.finishCount;
  run.defectCountByElement[index] = saved.defectCount;
  restoreTimeWeighted(clock.busy, saved.statusClock.busy);
  restoreTimeWeighted(clock.blocked, saved.statusClock.blocked);
  restoreTimeWeighted(clock.starved, saved.statusClock.starved);
  restoreTimeWeighted(clock.down, saved.statusClock.down);
}

function restoreParts(run: Run, saved: SavedReplication): void {
  for (let partId = 1; partId < saved.nextPartId; partId += 1) {
    run.arrivalSecByPart.push(0);
    run.entrySecByPart.push(0);
    run.entryBeltSecByPart.push(0);
    run.destinationByPart.push(UNDECIDED);
    run.reworkCountByPart.push(0);
  }

  for (const part of saved.parts) {
    const index = part.partId - 1;

    run.arrivalSecByPart[index] = part.arrivalSec;
    run.entrySecByPart[index] = part.entrySec;
    run.entryBeltSecByPart[index] = part.entryBeltSec;
    run.destinationByPart[index] = part.destination;
    run.reworkCountByPart[index] = part.reworkCount;
  }
}

function restoreStreams(run: Run, saved: SavedReplication): void {
  const states = new Map(saved.streams.map(({ key, state }) => [key, state]));
  const restore = (stream: RandomStream, key: string): void => {
    const state = states.get(key);

    states.delete(key);

    if (state !== undefined) {
      copyStream(stream, state);
    }
  };
  const keyOf = (index: number, purpose: StreamPurpose) =>
    streamKeyOf(itemAt(run.plant.elements, index).id, purpose);

  run.drawnSlots.forEach((drawnSlot, slot) => {
    restore(itemAt(run.streams, slot), drawnStreamKey(drawnSlot));
  });
  run.defectStreams.forEach((stream, index) => {
    restore(stream, keyOf(index, 'defect'));
  });
  run.routingStreams.forEach((stream, index) => {
    restore(stream, keyOf(index, 'routing'));
  });
  states.forEach((state, key) => {
    run.carriedStreams.push({ key, state });
  });
}

function copyStream(stream: RandomStream, state: Readonly<RandomStream>): void {
  stream.s10 = state.s10;
  stream.s11 = state.s11;
  stream.s12 = state.s12;
  stream.s20 = state.s20;
  stream.s21 = state.s21;
  stream.s22 = state.s22;
}

function restoreEvents(run: Run, events: readonly SavedEvent[]): void {
  for (const { kind, elementIndex, tSec } of events) {
    const slot = itemAt(slotsByKind(run, kind), elementIndex);

    if (slot !== -1) {
      scheduleSlot(run.queue, slot, tSec);
    }
  }
}

function slotsByKind(run: Run, kind: SavedEvent['kind']): readonly number[] {
  switch (kind) {
    case 'arrival':
    case 'finishProcessing':
      return run.slotByElement;

    case 'failure':
      return run.failureSlotByElement;

    case 'repair':
      return run.repairSlotByElement;

    case 'conveyorExit':
      return run.exitSlotByElement;

    case 'conveyorSpace':
      return run.spaceSlotByElement;
  }
}

function scheduleAddedFailures(run: Run): void {
  for (const { index } of run.stations) {
    const failureSlot = itemAt(run.failureSlotByElement, index);

    if (
      failureSlot !== -1 &&
      !isScheduled(run, failureSlot) &&
      !isScheduled(run, itemAt(run.repairSlotByElement, index))
    ) {
      scheduleDrawn(run, failureSlot, run.plant.startSec);
    }
  }
}

function isScheduled(run: Run, slot: number): boolean {
  return itemAt(run.queue.positions, slot) !== -1;
}

function routeStrandedHeads(run: Run): void {
  for (const element of run.plant.elements) {
    if (
      !('routing' in element) ||
      itemAt(run.availableSinceSec, element.index) === Infinity
    ) {
      continue;
    }

    const head = itemAt(itemAt(run.partsByElement, element.index), 0);

    if (itemAt(run.destinationByPart, head - 1) === SHORTEST_QUEUE) {
      decideDestination(run, element, head, false);
    }
  }
}

function restoreTimeWeighted(
  weighted: TimeWeightedValue,
  saved: SavedTimeWeightedValue,
): void {
  weighted.value = saved.value;
  weighted.sinceSec = saved.sinceSec;
  weighted.area = saved.area;
}
