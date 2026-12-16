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
import {
  openConveyorEntry,
  reachConveyorEnd,
  settleConveyors,
} from './conveyors.js';
import { countStuck, describeWaits, findDeadlockCycle } from './deadlock.js';
import { acceptsHead, hasRoom, moveParts } from './move-parts.js';
import type {
  CompletedReplication,
  Deadlock,
  ReplicationResult,
} from './replication-result.js';
import { restoreRun } from './restore-run.js';
import { UNDECIDED } from './routing.js';
import type { ResolvedRunOptions } from './run-options.js';
import { saveReplication } from './save-replication.js';
import { takeStatisticsSnapshot } from './statistics-snapshot.js';
import {
  changeWip,
  countStep,
  record,
  refreshHeadAvailability,
  scheduleDrawn,
  type Conveyor,
  type ConveyorSlot,
  type DrawnSlot,
  type Run,
  type Source,
  type Station,
} from './run-state.js';
import { failStation, finishProcessing, repairStation } from './stations.js';
import {
  describeStateAt,
  summarizeIndicators,
} from './summarize-replication.js';

/**
 * Runs one replication: parts arrive at the sources, wait in their queues, are
 * processed one at a time by the stations, wait in the buffers, ride the
 * conveyors and leave at the sinks or the scraps (RN-SIM-013, RN-SIM-014,
 * RN-SIM-016). Each part chooses where to go by its element's routing rule when
 * it is ready to leave (RN-SIM-019); at the end of processing, a station draws
 * whether the part is defective, and a defective part goes to rework while it
 * has reworks left, then to scrap (RN-SIM-006). A station with failures fails
 * on the calendar clock from 0, and nothing enters or leaves it until the
 * repair ends (RN-SIM-015). The events of one instant all run first, by kind,
 * then by scheduling order; then the elements with room pull, in document
 * order, until a whole pass moves nothing; a source queue left above its
 * capacity loses its newest arrival (RN-SIM-018); and a belt whose first part
 * is at the end stops, while a stopped belt whose first part left moves again.
 * An event at or after the end is not processed. With a saved state (the
 * continue mode), the replication starts from the saved replication with
 * its number instead of empty at 0 (RN-SIM-007). The indicators cover the
 * window from the warm-up to the end (0 in a shift): a snapshot of the
 * statistics, taken before the first instant at or after the cut, is subtracted
 * from the totals, so the cut changes no event, slice or final state
 * (RN-SIM-008).
 *
 * @param plant - The plant, from `compilePlant`.
 * @param replication - The replication number, which picks the substream of
 *   every stream.
 * @param options - The run options: the event limit of this replication
 *   (its share of the call's, from the caller) and whether to log.
 * @returns Either the completed replication, with the indicators, the series
 *   of 60 s, the final state and, when asked, the log; or, when parts came
 *   to wait on each other in a cycle, the deadlocked replication, stopped at
 *   that instant with the cycle and the log so far (RN-SIM-017). The search
 *   for a cycle runs at the end of every instant in which a station finished,
 *   a repair ended, a part entered a buffer or a stopped conveyor, or a belt
 *   stopped, and only when at least two elements are stuck.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` when the replication would process more events and part
 *   moves than the limit.
 * @throws {RangeError} When `replication` is outside 0 to 2^51 − 1.
 *
 * @example
 * const result = simulateReplication(compilePlant(plant, 'base', options), 0, options);
 */
export function simulateReplication(
  plant: CompiledPlant,
  replication: number,
  options: ResolvedRunOptions,
): ReplicationResult {
  const run = startReplication(plant, replication, options);
  const deadlock = advanceBefore(run, Infinity);

  if (deadlock !== null) {
    return { outcome: 'deadlocked', replication, deadlock, log: run.log };
  }

  return finishReplication(run);
}

/**
 * Prepares a replication to run: empty, with the first arrival of each source
 * and the first failure of each station that fails scheduled from 0; or, with
 * a saved state (the continue mode), the saved replication with its number
 * (RN-SIM-007).
 *
 * @param plant - The plant, from `compilePlant`.
 * @param replication - The replication number, which picks the substream of
 *   every stream.
 * @param options - The run options: the event limit of this replication
 *   (its share of the call's, from the caller) and whether to log.
 * @returns The replication, at its start.
 * @throws {RangeError} When `replication` is outside 0 to 2^51 − 1.
 *
 * @example
 * const run = startReplication(compilePlant(plant, 'base', options), 0, options);
 */
export function startReplication(
  plant: CompiledPlant,
  replication: number,
  options: ResolvedRunOptions,
): Run {
  const run = createRun(plant, replication, options);

  if (plant.savedState === null) {
    run.drawnSlots.forEach(({ kind }, slot) => {
      if (kind === 'arrival' || kind === 'failure') {
        scheduleDrawn(run, slot, 0);
      }
    });
  } else {
    restoreRun(run, itemAt(plant.savedState.replications, replication));
  }

  return run;
}

/**
 * Runs every instant of a replication before `untilSec`, or before the end
 * when that comes first: the events of the instant, then the pulls, the lost
 * arrivals and the conveyors, as `simulateReplication` describes. An instant
 * may take more than one pass, when a pass schedules an event at the same
 * instant (a zero cycle or repair). Before the first instant at or after the
 * cut, it takes the snapshot of the statistics (RN-SIM-008).
 *
 * @param run - The replication; it changes.
 * @param untilSec - The instant to stop before, in seconds.
 * @returns Where and when the line deadlocked, or `null` when it did not
 *   (RN-SIM-017).
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` when the replication would process more events and part
 *   moves than the limit.
 *
 * @example
 * const deadlock = advanceBefore(run, Infinity);
 */
export function advanceBefore(run: Run, untilSec: number): Deadlock | null {
  const stopSec = Math.min(untilSec, run.plant.endSec);

  while (nextEventTimeSec(run.queue) < stopSec) {
    const deadlock = processPass(run, nextEventTimeSec(run.queue));

    if (deadlock !== null) {
      return deadlock;
    }
  }

  return null;
}

/**
 * Runs the instants of a replication up to `tSec`, inclusive: those
 * `advanceBefore` would run, plus every pass at `tSec`, so nothing at `tSec`
 * is left pending (UC-SIM-004).
 *
 * @param run - The replication; it changes.
 * @param tSec - The last instant to run, in seconds, before the end.
 * @returns Where and when the line deadlocked, or `null` when it did not
 *   (RN-SIM-017).
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` when the replication would process more events and part
 *   moves than the limit.
 *
 * @example
 * const deadlock = advanceThrough(run, nextEventTimeSec(run.queue));
 */
export function advanceThrough(run: Run, tSec: number): Deadlock | null {
  while (nextEventTimeSec(run.queue) <= tSec) {
    const deadlock = processPass(run, nextEventTimeSec(run.queue));

    if (deadlock !== null) {
      return deadlock;
    }
  }

  return null;
}

/**
 * Ends a replication that reached its end: closes the WIP area at the end and
 * sums up the indicators of the window, the series, the final state and the
 * state saved for a continuation.
 *
 * @param run - The replication, at its end.
 * @returns The completed replication.
 *
 * @example
 * const completed = finishReplication(run);
 */
export function finishReplication(run: Run): CompletedReplication {
  const { plant } = run;

  addWipArea(run.series, run.wip.sinceSec, plant.endSec, run.wip.value);

  return {
    outcome: 'completed',
    replication: run.replication,
    indicators: summarizeIndicators(
      run,
      run.snapshot ?? takeStatisticsSnapshot(run, cutSecOf(plant)),
    ),
    series: summarizeSeries(run.series),
    finalState: describeStateAt(run, plant.endSec),
    log: run.log,
    saved: saveReplication(run),
    stepCount: run.counts.stepCount,
  };
}

function cutSecOf(plant: CompiledPlant): number {
  return plant.startSec + plant.warmupSec;
}

function processPass(run: Run, tSec: number): Deadlock | null {
  const { plant } = run;
  const cutSec = cutSecOf(plant);

  if (run.snapshot === null && tSec >= cutSec) {
    run.snapshot = takeStatisticsSnapshot(run, cutSec);
  }

  while (nextEventTimeSec(run.queue) === tSec) {
    countStep(run);
    handleEvent(run, takeNextSlot(run.queue), tSec);
  }

  moveParts(run, tSec);
  loseOverflows(run, tSec);
  settleConveyors(run, tSec);

  const cycle = findDeadlock(run);

  if (cycle.length === 0) {
    return null;
  }

  return {
    tSec,
    elementIds: cycle.map((index) => itemAt(plant.elements, index).id),
  };
}

function createRun(
  plant: CompiledPlant,
  replication: number,
  options: ResolvedRunOptions,
): Run {
  const drawnSlots = plant.elements.flatMap(drawnSlotsOf);
  const conveyors = plant.elements.filter(
    (element): element is Conveyor => element.kind === 'conveyor',
  );
  const conveyorSlots = conveyors.flatMap((element): ConveyorSlot[] => [
    { kind: 'conveyorExit', element },
    { kind: 'conveyorSpace', element },
  ]);
  const slotIndices = indexSlots(plant, [...drawnSlots, ...conveyorSlots]);
  const run: Run = {
    plant,
    queue: createEventQueue(
      [...drawnSlots, ...conveyorSlots].map(({ kind }) => kind),
    ),
    sources: plant.elements.filter(
      (element): element is Source => element.kind === 'source',
    ),
    stations: plant.elements.filter(
      (element): element is Station => element.kind === 'station',
    ),
    conveyors,
    drawnSlots,
    conveyorSlots,
    streams: drawnSlots.map(({ streamStart }) =>
      createRandomStream(streamStart, replication),
    ),
    ...slotIndices,
    beltRunningByElement: plant.elements.map(() => true),
    beltSecByElement: plant.elements.map(() => 0),
    beltSinceSecByElement: plant.elements.map(() => 0),
    entryOpenByElement: plant.elements.map(() => true),
    lastEntryBeltSecByElement: plant.elements.map(() => 0),
    entryBeltSecByPart: [],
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
    carriedStreams: [],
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
    replication,
    deadlockCheckDue: false,
    snapshot: null,
    wip: createTimeWeightedValue(0),
    series: createSeries(plant.startSec, plant.endSec),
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

function drawnSlotsOf(element: CompiledElement): DrawnSlot[] {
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
      const finish: DrawnSlot = {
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
  slots: readonly (DrawnSlot | ConveyorSlot)[],
): Pick<
  Run,
  | 'slotByElement'
  | 'failureSlotByElement'
  | 'repairSlotByElement'
  | 'exitSlotByElement'
  | 'spaceSlotByElement'
> {
  const slotByElement = plant.elements.map(() => -1);
  const failureSlotByElement = plant.elements.map(() => -1);
  const repairSlotByElement = plant.elements.map(() => -1);
  const exitSlotByElement = plant.elements.map(() => -1);
  const spaceSlotByElement = plant.elements.map(() => -1);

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

      case 'conveyorExit':
        exitSlotByElement[element.index] = slot;

        return;

      case 'conveyorSpace':
        spaceSlotByElement[element.index] = slot;

        return;
    }
  });

  return {
    slotByElement,
    failureSlotByElement,
    repairSlotByElement,
    exitSlotByElement,
    spaceSlotByElement,
  };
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
  const event = run.drawnSlots[slot];

  if (event === undefined) {
    handleConveyorEvent(
      run,
      itemAt(run.conveyorSlots, slot - run.drawnSlots.length),
      tSec,
    );

    return;
  }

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

function handleConveyorEvent(
  run: Run,
  event: ConveyorSlot,
  tSec: number,
): void {
  switch (event.kind) {
    case 'conveyorExit':
      reachConveyorEnd(run, event.element, tSec);

      return;

    case 'conveyorSpace':
      openConveyorEntry(run, event.element);

      return;
  }
}

function arrive(run: Run, source: Source, slot: number, tSec: number): void {
  scheduleDrawn(run, slot, tSec);
  run.arrivalSecByPart.push(tSec);
  run.entrySecByPart.push(tSec);
  run.entryBeltSecByPart.push(0);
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
