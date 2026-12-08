import { itemAt } from '../collections/item-at.js';
import { streamKeyOf, type StreamPurpose } from '../model/stream-key.js';
import type { RandomStream } from '../rng/mrg32k3a.js';
import type { TimeWeightedValue } from '../stats/time-weighted.js';
import type { DrawnSlot, Run } from './run-state.js';
import type {
  SavedElement,
  SavedEvent,
  SavedPart,
  SavedReplication,
  SavedStream,
  SavedTimeWeightedValue,
} from './saved-state.js';

const PURPOSE_BY_KIND: Readonly<Record<DrawnSlot['kind'], StreamPurpose>> = {
  arrival: 'interarrival',
  finishProcessing: 'cycle',
  failure: 'failure',
  repair: 'repair',
};

/**
 * Saves a replication at its end, as plain JSON, so a continuation resumes
 * it exactly (RN-SIM-007): the position of every random stream by key, the
 * pending events in scheduling order, the state of every element, the parts
 * still in the line and the statistics so far.
 *
 * @param run - The replication, after its last instant.
 * @returns The saved replication, which shares nothing with `run`.
 *
 * @example
 * const saved = saveReplication(run);
 */
export function saveReplication(run: Run): SavedReplication {
  const { counts } = run;

  return {
    streams: saveStreams(run),
    events: saveEvents(run),
    elements: run.plant.elements.map(({ index }) => saveElement(run, index)),
    parts: saveParts(run),
    nextPartId: run.arrivalSecByPart.length + 1,
    wip: saveTimeWeighted(run.wip),
    exitCount: counts.exitCount,
    leadTimeSumSec: counts.leadTimeSumSec,
    scrapCount: counts.scrapCount,
    reworkCount: counts.reworkCount,
  };
}

function saveStreams(run: Run): SavedStream[] {
  const drawn = run.drawnSlots.map(({ kind, element }, slot) =>
    saveStream(
      streamKeyOf(element.id, PURPOSE_BY_KIND[kind]),
      itemAt(run.streams, slot),
    ),
  );

  return [
    ...drawn,
    ...saveStreamsByElement(run, run.defectStreams, 'defect'),
    ...saveStreamsByElement(run, run.routingStreams, 'routing'),
  ];
}

function saveStreamsByElement(
  run: Run,
  streams: ReadonlyMap<number, RandomStream>,
  purpose: StreamPurpose,
): SavedStream[] {
  return [...streams].map(([index, stream]) =>
    saveStream(
      streamKeyOf(itemAt(run.plant.elements, index).id, purpose),
      stream,
    ),
  );
}

function saveStream(key: string, stream: RandomStream): SavedStream {
  const { s10, s11, s12, s20, s21, s22 } = stream;

  return { key, state: { s10, s11, s12, s20, s21, s22 } };
}

function saveEvents(run: Run): SavedEvent[] {
  const { queue } = run;
  const scheduled: number[] = [];

  queue.positions.forEach((position, slot) => {
    if (position !== -1) {
      scheduled.push(slot);
    }
  });

  return scheduled
    .sort(
      (left, right) =>
        itemAt(queue.sequences, left) - itemAt(queue.sequences, right),
    )
    .map((slot) => {
      const { kind, element } =
        run.drawnSlots[slot] ??
        itemAt(run.conveyorSlots, slot - run.drawnSlots.length);

      return {
        kind,
        elementIndex: element.index,
        tSec: itemAt(queue.timesSec, slot),
      };
    });
}

function saveElement(run: Run, index: number): SavedElement {
  const element = itemAt(run.plant.elements, index);
  const availableSinceSec = itemAt(run.availableSinceSec, index);
  const clock = itemAt(run.statusClockByElement, index);

  return {
    partIds: [...itemAt(run.partsByElement, index)],
    availableSinceSec:
      availableSinceSec === Infinity ? null : availableSinceSec,
    decidedPartId: itemAt(run.decidedPartByElement, index),
    down: itemAt(run.downByElement, index),
    pausedRemainingSec: itemAt(run.pausedRemainingSecByElement, index),
    beltRunning: itemAt(run.beltRunningByElement, index),
    beltSec: itemAt(run.beltSecByElement, index),
    beltSinceSec: itemAt(run.beltSinceSecByElement, index),
    entryOpen: itemAt(run.entryOpenByElement, index),
    lastEntryBeltSec: itemAt(run.lastEntryBeltSecByElement, index),
    transitSec: element.kind === 'conveyor' ? element.transitSec : null,
    spacingSec: element.kind === 'conveyor' ? element.spacingSec : null,
    arrivalCount: itemAt(run.arrivalCountByElement, index),
    lostCount: itemAt(run.lostCountByElement, index),
    finishCount: itemAt(run.finishCountByElement, index),
    defectCount: itemAt(run.defectCountByElement, index),
    statusClock: {
      busy: saveTimeWeighted(clock.busy),
      blocked: saveTimeWeighted(clock.blocked),
      starved: saveTimeWeighted(clock.starved),
      down: saveTimeWeighted(clock.down),
    },
  };
}

function saveParts(run: Run): SavedPart[] {
  return run.partsByElement
    .flat()
    .sort((left, right) => left - right)
    .map((partId) => ({
      partId,
      arrivalSec: itemAt(run.arrivalSecByPart, partId - 1),
      entrySec: itemAt(run.entrySecByPart, partId - 1),
      entryBeltSec: itemAt(run.entryBeltSecByPart, partId - 1),
      destination: itemAt(run.destinationByPart, partId - 1),
      reworkCount: itemAt(run.reworkCountByPart, partId - 1),
    }));
}

function saveTimeWeighted(weighted: TimeWeightedValue): SavedTimeWeightedValue {
  const { value, sinceSec, area } = weighted;

  return { value, sinceSec, area };
}
