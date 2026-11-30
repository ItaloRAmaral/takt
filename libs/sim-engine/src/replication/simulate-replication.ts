import { itemAt } from '../collections/item-at.js';
import {
  createEventQueue,
  nextEventTimeSec,
  takeNextSlot,
} from '../events/event-queue.js';
import type {
  CompiledElement,
  CompiledPlant,
} from '../model/compiled-plant.js';
import { createRandomStream, type RandomStream } from '../rng/mrg32k3a.js';
import { addWipArea, createSeries, summarizeSeries } from '../stats/series.js';
import { createTimeWeightedValue } from '../stats/time-weighted.js';
import { countStuck, describeWaits, findDeadlockCycle } from './deadlock.js';
import { acceptsHead, hasRoom, moveParts } from './move-parts.js';
import type { ReplicationResult } from './replication-result.js';
import { UNDECIDED } from './routing.js';
import type { RunOptions } from './run-options.js';
import {
  changeWip,
  countStep,
  record,
  refreshHeadAvailability,
  scheduleDrawn,
  type EventSlot,
  type Run,
  type Source,
  type Station,
} from './run-state.js';
import { failStation, finishProcessing, repairStation } from './stations.js';
import {
  describeFinalState,
  summarizeIndicators,
} from './summarize-replication.js';

/**
 * Runs one replication of a shift: parts arrive at the sources, wait in
 * their queues, are processed one at a time by the stations, wait in the
 * buffers and leave at the sinks or the scraps (RN-SIM-013, RN-SIM-014).
 * Each part chooses where to go by its element's routing rule when it is
 * ready to leave (RN-SIM-019); at the end of processing, a station draws
 * whether the part is defective, and a defective part goes to rework while
 * it has reworks left, then to scrap (RN-SIM-006). A station with failures
 * fails on the calendar clock from 0, and nothing enters or leaves it until
 * the repair ends (RN-SIM-015). The events of
 * one instant all run first, by kind, then by scheduling order; then the
 * elements with room pull, in document order, until a whole pass moves
 * nothing, and a source queue left above its capacity loses its newest
 * arrival (RN-SIM-018). An event at or after the end of the shift is not
 * processed.
 *
 * @param plant - The plant, from `compilePlant`.
 * @param replication - The replication number, which picks the substream of
 *   every stream.
 * @param options - The run options: the event limit and whether to log.
 * @returns Either the completed replication, with the indicators, the series
 *   of 60 s, the final state and, when asked, the log; or, when parts came
 *   to wait on each other in a cycle, the deadlocked replication, stopped at
 *   that instant with the cycle and the log so far (RN-SIM-017). The search
 *   for a cycle runs at the end of every instant in which a station finished,
 *   a repair ended or a part entered a buffer, and only when at least two
 *   elements are stuck.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` when the replication would process more events and part
 *   moves than the limit.
 * @throws {RangeError} When `replication` is outside 0 to 2^51 − 1.
 * @throws {Error} Without a code, until the engine runs it: a plant with a
 *   conveyor.
 *
 * @example
 * const result = simulateReplication(compilePlant(plant, 'base', options), 0, options);
 */
export function simulateReplication(
  plant: CompiledPlant,
  replication: number,
  options: RunOptions,
): ReplicationResult {
  refuseUnsupported(plant);

  const run = createRun(plant, replication, options);

  run.slots.forEach(({ kind }, slot) => {
    if (kind === 'arrival' || kind === 'failure') {
      scheduleDrawn(run, slot, 0);
    }
  });

  while (nextEventTimeSec(run.queue) < plant.durationSec) {
    const tSec = nextEventTimeSec(run.queue);

    while (nextEventTimeSec(run.queue) === tSec) {
      countStep(run);
      handleEvent(run, takeNextSlot(run.queue), tSec);
    }

    moveParts(run, tSec);
    loseOverflows(run, tSec);

    const cycle = findDeadlock(run);

    if (cycle.length > 0) {
      return {
        outcome: 'deadlocked',
        replication,
        deadlock: {
          tSec,
          elementIds: cycle.map((index) => itemAt(plant.elements, index).id),
        },
        log: run.log,
      };
    }
  }

  addWipArea(run.series, run.wip.sinceSec, plant.durationSec, run.wip.value);

  return {
    outcome: 'completed',
    replication,
    indicators: summarizeIndicators(run),
    series: summarizeSeries(run.series),
    finalState: describeFinalState(run),
    log: run.log,
  };
}

function refuseUnsupported(plant: CompiledPlant): void {
  for (const element of plant.elements) {
    if (element.kind === 'conveyor') {
      throw new Error(
        `The element ${element.id} uses a feature the engine does not run yet.`,
      );
    }
  }
}

function createRun(
  plant: CompiledPlant,
  replication: number,
  options: RunOptions,
): Run {
  const slots = plant.elements.flatMap(slotsOf);
  const slotIndices = indexSlots(plant, slots);
  const run: Run = {
    plant,
    queue: createEventQueue(slots.map(({ kind }) => kind)),
    sources: plant.elements.filter(
      (element): element is Source => element.kind === 'source',
    ),
    stations: plant.elements.filter(
      (element): element is Station => element.kind === 'station',
    ),
    slots,
    streams: slots.map(({ streamStart }) =>
      createRandomStream(streamStart, replication),
    ),
    ...slotIndices,
    downByElement: plant.elements.map(() => false),
    pausedRemainingSecByElement: plant.elements.map(() => 0),
    partsByElement: plant.elements.map(() => []),
    availableSinceSec: plant.elements.map(() => Infinity),
    arrivalSecByPart: [],
    entrySecByPart: [],
    destinationByPart: [],
    reworkCountByPart: [],
    decidedPartByElement: plant.elements.map(() => 0),
    routingStreams: createRoutingStreams(plant, replication),
    defectStreams: createDefectStreams(plant, replication),
    shortestQueueTargetsByElement: plant.elements.map((element) =>
      'routing' in element && element.routing.rule === 'shortestQueue'
        ? element.routing.toIndices
        : [],
    ),
    acceptsFromByElement: plant.elements.map(
      ({ index }) =>
        (fromIndex: number) =>
          acceptsHead(run, fromIndex, index),
    ),
    hasRoomAt: (index) => hasRoom(run, itemAt(plant.elements, index)),
    headReworkedAt: (index) => {
      const head = itemAt(itemAt(run.partsByElement, index), 0);

      return itemAt(run.reworkCountByPart, head - 1) > 0;
    },
    stepLimit: options.limits.eventCount,
    deadlockCheckDue: false,
    wip: createTimeWeightedValue(0),
    series: createSeries(plant.durationSec),
    arrivalCountByElement: plant.elements.map(() => 0),
    lostCountByElement: plant.elements.map(() => 0),
    finishCountByElement: plant.elements.map(() => 0),
    defectCountByElement: plant.elements.map(() => 0),
    statusClockByElement: plant.elements.map(() => ({
      busy: createTimeWeightedValue(0),
      blocked: createTimeWeightedValue(0),
      starved: createTimeWeightedValue(1),
      down: createTimeWeightedValue(0),
    })),
    counts: {
      stepCount: 0,
      exitCount: 0,
      leadTimeSumSec: 0,
      scrapCount: 0,
      reworkCount: 0,
    },
    log: options.recordLog ? [] : null,
  };

  return run;
}

function slotsOf(element: CompiledElement): EventSlot[] {
  switch (element.kind) {
    case 'source':
      return [
        {
          kind: 'arrival',
          element,
          time: element.interarrival,
          streamStart: element.streamStart,
        },
      ];

    case 'station': {
      const finish: EventSlot = {
        kind: 'finishProcessing',
        element,
        time: element.cycle,
        streamStart: element.streamStart,
      };

      if (element.failure === null) {
        return [finish];
      }

      return [
        finish,
        {
          kind: 'failure',
          element,
          time: element.failure.timeToFailure,
          streamStart: element.failure.failureStreamStart,
        },
        {
          kind: 'repair',
          element,
          time: element.failure.repairTime,
          streamStart: element.failure.repairStreamStart,
        },
      ];
    }

    case 'buffer':
    case 'conveyor':
    case 'sink':
    case 'scrap':
      return [];
  }
}

function indexSlots(
  plant: CompiledPlant,
  slots: readonly EventSlot[],
): Pick<Run, 'slotByElement' | 'failureSlotByElement' | 'repairSlotByElement'> {
  const slotByElement = plant.elements.map(() => -1);
  const failureSlotByElement = plant.elements.map(() => -1);
  const repairSlotByElement = plant.elements.map(() => -1);

  slots.forEach(({ kind, element }, slot) => {
    switch (kind) {
      case 'arrival':
      case 'finishProcessing':
        slotByElement[element.index] = slot;

        return;

      case 'failure':
        failureSlotByElement[element.index] = slot;

        return;

      case 'repair':
        repairSlotByElement[element.index] = slot;

        return;
    }
  });

  return { slotByElement, failureSlotByElement, repairSlotByElement };
}

function createRoutingStreams(
  plant: CompiledPlant,
  replication: number,
): Map<number, RandomStream> {
  const streams = new Map<number, RandomStream>();

  for (const element of plant.elements) {
    if ('routing' in element && element.routing.rule === 'byPercentage') {
      streams.set(
        element.index,
        createRandomStream(element.routing.streamStart, replication),
      );
    }
  }

  return streams;
}

function createDefectStreams(
  plant: CompiledPlant,
  replication: number,
): Map<number, RandomStream> {
  const streams = new Map<number, RandomStream>();

  for (const element of plant.elements) {
    if (element.kind === 'station') {
      streams.set(
        element.index,
        createRandomStream(element.defectStreamStart, replication),
      );
    }
  }

  return streams;
}

function findDeadlock(run: Run): number[] {
  if (!run.deadlockCheckDue) {
    return [];
  }

  run.deadlockCheckDue = false;

  if (countStuck(run) < 2) {
    return [];
  }

  return findDeadlockCycle(describeWaits(run));
}

function handleEvent(run: Run, slot: number, tSec: number): void {
  const event = itemAt(run.slots, slot);

  switch (event.kind) {
    case 'arrival':
      arrive(run, event.element, slot, tSec);

      return;

    case 'finishProcessing':
      finishProcessing(run, event.element, tSec);

      return;

    case 'failure':
      failStation(run, event.element, tSec);

      return;

    case 'repair':
      repairStation(run, event.element, tSec);

      return;
  }
}

function arrive(run: Run, source: Source, slot: number, tSec: number): void {
  scheduleDrawn(run, slot, tSec);
  run.arrivalSecByPart.push(tSec);
  run.entrySecByPart.push(tSec);
  run.destinationByPart.push(UNDECIDED);
  run.reworkCountByPart.push(0);

  const partId = run.arrivalSecByPart.length;

  itemAt(run.partsByElement, source.index).push(partId);
  run.arrivalCountByElement[source.index] =
    itemAt(run.arrivalCountByElement, source.index) + 1;
  changeWip(run, tSec, 1);
  record(run, { tSec, type: 'arrive', sourceId: source.id, partId });
  refreshHeadAvailability(run, source);
}

function loseOverflows(run: Run, tSec: number): void {
  for (const source of run.sources) {
    loseOverflow(run, source, tSec);
  }
}

function loseOverflow(run: Run, source: Source, tSec: number): void {
  const queued = itemAt(run.partsByElement, source.index);

  if (queued.length <= source.queueCapacity) {
    return;
  }

  const partId = itemAt(queued, queued.length - 1);

  queued.pop();
  run.lostCountByElement[source.index] =
    itemAt(run.lostCountByElement, source.index) + 1;
  changeWip(run, tSec, -1);
  record(run, { tSec, type: 'lose', sourceId: source.id, partId });
  refreshHeadAvailability(run, source);
}
