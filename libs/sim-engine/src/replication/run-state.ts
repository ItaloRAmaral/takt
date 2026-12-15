import { itemAt } from '../collections/item-at.js';
import { drawTimeSec, type Variability } from '../distributions/variability.js';
import { SimulationError } from '../errors/simulation-error.js';
import { scheduleSlot, type EventQueue } from '../events/event-queue.js';
import type {
  CompiledElement,
  CompiledPlant,
} from '../model/compiled-plant.js';
import { streamKeyOf, type StreamPurpose } from '../model/stream-key.js';
import type { RandomStream, StreamStart } from '../rng/mrg32k3a.js';
import { addWipArea, type SeriesTotals } from '../stats/series.js';
import {
  changeTimeWeightedValue,
  type TimeWeightedValue,
} from '../stats/time-weighted.js';
import type { LogEvent, StationStatus } from './replication-result.js';
import type { SavedStream } from './saved-state.js';
import type { StatisticsSnapshot } from './statistics-snapshot.js';
import { decideDestination } from './routing.js';

/** A source of the run. */
export type Source = Extract<CompiledElement, { kind: 'source' }>;

/** A station of the run. */
export type Station = Extract<CompiledElement, { kind: 'station' }>;

/** A conveyor of the run. */
export type Conveyor = Extract<CompiledElement, { kind: 'conveyor' }>;

/** An element whose parts wait in a queue: a source or a buffer. */
export type QueueElement = Extract<
  CompiledElement,
  { kind: 'source' | 'buffer' }
>;

/**
 * A possible event that draws its time when scheduled: its kind, its
 * element, the time it draws (an interarrival, a cycle, a time to failure
 * or a repair) and where its stream starts.
 */
export type DrawnSlot =
  | {
      readonly kind: 'arrival';
      readonly element: Source;
      readonly time: Variability;
      readonly streamStart: StreamStart;
    }
  | {
      readonly kind: 'finishProcessing' | 'failure' | 'repair';
      readonly element: Station;
      readonly time: Variability;
      readonly streamStart: StreamStart;
    };

const PURPOSE_BY_KIND: Readonly<Record<DrawnSlot['kind'], StreamPurpose>> = {
  arrival: 'interarrival',
  finishProcessing: 'cycle',
  failure: 'failure',
  repair: 'repair',
};

/**
 * The key of a drawn slot's random stream, under which a saved state keeps
 * its position.
 *
 * @param slot - The drawn slot.
 * @returns The key, `<id>:<purpose>`.
 *
 * @example
 * drawnStreamKey({ kind: 'finishProcessing', element: m1, time, streamStart }); // 'm1:cycle'
 */
export function drawnStreamKey({ kind, element }: DrawnSlot): string {
  return streamKeyOf(element.id, PURPOSE_BY_KIND[kind]);
}

/**
 * A possible event of a conveyor, whose time comes from its belt: its first
 * part reaching the end, or room opening at its entry (RN-SIM-016).
 */
export interface ConveyorSlot {
  readonly kind: 'conveyorExit' | 'conveyorSpace';
  readonly element: Conveyor;
}

/** How long a station has been in each state, each as a 0 or 1 value. */
export type StatusClock = Readonly<Record<StationStatus, TimeWeightedValue>>;

/** The counters of a replication. */
export interface Counts {
  /** The events processed and the parts moved, for the event limit. */
  stepCount: number;
  /** The parts that left at the sinks. */
  exitCount: number;
  /** The sum of the lead times of the parts that left, in seconds. */
  leadTimeSumSec: number;
  /** The parts that left at the scraps. */
  scrapCount: number;
  /** The parts sent to rework. */
  reworkCount: number;
}

/**
 * The mutable state of one replication, created once and never shared.
 * Parts are numbered from 1; arrays by part hold part `n` at index `n − 1`.
 */
export interface Run {
  /** The plant the replication runs. */
  readonly plant: CompiledPlant;
  /** The pending events. */
  readonly queue: EventQueue;
  /** The sources, in document order. */
  readonly sources: readonly Source[];
  /** The stations, in document order. */
  readonly stations: readonly Station[];
  /** The conveyors, in document order. */
  readonly conveyors: readonly Conveyor[];
  /**
   * The events that draw their time, in document order of their elements:
   * slots 0 to `drawnSlots.length − 1`.
   */
  readonly drawnSlots: readonly DrawnSlot[];
  /** The conveyor events, in document order: the slots after the drawn ones. */
  readonly conveyorSlots: readonly ConveyorSlot[];
  /** The random stream of each drawn slot. */
  readonly streams: readonly RandomStream[];
  /**
   * The arrival slot of each source and the end-of-processing slot of each
   * station, or −1 for the other elements.
   */
  readonly slotByElement: readonly number[];
  /** The failure slot of each station that fails, or −1. */
  readonly failureSlotByElement: readonly number[];
  /** The repair slot of each station that fails, or −1. */
  readonly repairSlotByElement: readonly number[];
  /** The slot of each conveyor's first part reaching the end, or −1. */
  readonly exitSlotByElement: readonly number[];
  /** The slot of room opening at each conveyor's entry, or −1. */
  readonly spaceSlotByElement: readonly number[];
  /**
   * Whether each conveyor's belt moves; it stops while its first part is at
   * the end at the close of an instant.
   */
  readonly beltRunningByElement: boolean[];
  /** The seconds each belt moved up to `beltSinceSecByElement`. */
  readonly beltSecByElement: number[];
  /** Since when each moving belt has moved without stopping, in seconds. */
  readonly beltSinceSecByElement: number[];
  /** Whether a part may enter each conveyor as far as spacing goes. */
  readonly entryOpenByElement: boolean[];
  /** The belt reading, in seconds, when a part last entered each conveyor. */
  readonly lastEntryBeltSecByElement: number[];
  /** The belt reading, in seconds, when each part entered its conveyor. */
  readonly entryBeltSecByPart: number[];
  /** Whether each element is under repair; only stations are (RN-SIM-015). */
  readonly downByElement: boolean[];
  /**
   * The processing each station still owed its part when it failed, in
   * seconds; read only while it is down with a part in process.
   */
  readonly pausedRemainingSecByElement: number[];
  /** The parts each element holds, in queue order; sinks and scraps hold none. */
  readonly partsByElement: readonly number[][];
  /**
   * Since when the next part of each element is ready to move, in seconds;
   * `Infinity` when none. A station under repair keeps its finished part's
   * time, but the part does not move until the repair ends.
   */
  readonly availableSinceSec: number[];
  /** When each part arrived, in seconds. */
  readonly arrivalSecByPart: number[];
  /** When each part entered the element that holds it, in seconds. */
  readonly entrySecByPart: number[];
  /**
   * Where each part goes from the element that holds it, once it is ready to
   * leave: an element index, `SHORTEST_QUEUE`, or `UNDECIDED` before that.
   */
  readonly destinationByPart: number[];
  /** How many times each part was sent to rework (RN-SIM-006). */
  readonly reworkCountByPart: number[];
  /** The part whose destination each element decided last; 0 for none. */
  readonly decidedPartByElement: number[];
  /** The routing stream of each element that routes by percentage. */
  readonly routingStreams: ReadonlyMap<number, RandomStream>;
  /** The defect stream of each station. */
  readonly defectStreams: ReadonlyMap<number, RandomStream>;
  /**
   * The saved streams this replication does not use (a rule or a failure
   * the scenario took away), kept as they were for a later continuation
   * that uses them again (RN-SIM-007).
   */
  readonly carriedStreams: SavedStream[];
  /** For each element, the destinations of its shortest-queue rule; empty without one. */
  readonly shortestQueueTargetsByElement: readonly (readonly number[])[];
  /** For each element, whether the available part of an input goes to it. */
  readonly acceptsFromByElement: readonly ((fromIndex: number) => boolean)[];
  /** Whether an element has room for one more part now. */
  readonly hasRoomAt: (index: number) => boolean;
  /** Whether the available part of an element was sent to rework before. */
  readonly headReworkedAt: (index: number) => boolean;
  /** The most events and moves the replication may take. */
  readonly stepLimit: number;
  /** The replication number, which the event limit error names. */
  readonly replication: number;
  /**
   * Whether, in the current instant, a station finished, a repair ended, a
   * part entered a buffer or a stopped conveyor, or a belt stopped: the only
   * changes that can leave an element stuck (RN-SIM-017).
   */
  deadlockCheckDue: boolean;
  /**
   * The statistics just before the first instant at or after the cut, or
   * `null` before it (RN-SIM-008).
   */
  snapshot: StatisticsSnapshot | null;
  /** The parts in the line. */
  readonly wip: TimeWeightedValue;
  /** The totals of each slice of 60 s. */
  readonly series: SeriesTotals;
  /** The arrivals of each element; only sources count. */
  readonly arrivalCountByElement: number[];
  /** The lost arrivals of each element; only sources count. */
  readonly lostCountByElement: number[];
  /** The parts each element finished; only stations count. */
  readonly finishCountByElement: number[];
  /** The defective parts each element finished; only stations count. */
  readonly defectCountByElement: number[];
  /** The state clock of each element; only stations change theirs. */
  readonly statusClockByElement: readonly StatusClock[];
  /** The counters. */
  readonly counts: Counts;
  /** The log, or `null` when the run does not record one. */
  readonly log: LogEvent[] | null;
}

/**
 * Adds an event to the log, when the run records one.
 *
 * @param run - The replication; its log grows.
 * @param event - The event.
 *
 * @example
 * record(run, { tSec, type: 'start', stationId: station.id, partId });
 */
export function record(run: Run, event: LogEvent): void {
  run.log?.push(event);
}

/**
 * Takes the events logged since the last call, leaving the log empty.
 *
 * @param run - The replication; its log empties.
 * @returns The events, in log order; none when the run records no log.
 *
 * @example
 * const events = takeRecordedEvents(run);
 */
export function takeRecordedEvents(run: Run): LogEvent[] {
  return run.log === null ? [] : run.log.splice(0);
}

/**
 * Changes the number of parts in the line, closing the WIP area of the
 * series up to `tSec`.
 *
 * @param run - The replication; its WIP changes.
 * @param tSec - When the change happens, in seconds.
 * @param change - How many parts enter (positive) or leave (negative).
 *
 * @example
 * changeWip(run, tSec, -1);
 */
export function changeWip(run: Run, tSec: number, change: number): void {
  addWipArea(run.series, run.wip.sinceSec, tSec, run.wip.value);
  changeTimeWeightedValue(run.wip, tSec, run.wip.value + change);
}

/**
 * Puts a station in a state from `tSec` on.
 *
 * @param run - The replication; the station's state clock changes.
 * @param station - The station.
 * @param status - Its new state.
 * @param tSec - When it changes, in seconds.
 *
 * @example
 * changeStatus(run, station, 'busy', tSec);
 */
export function changeStatus(
  run: Run,
  station: Station,
  status: StationStatus,
  tSec: number,
): void {
  const clock = itemAt(run.statusClockByElement, station.index);

  changeTimeWeightedValue(clock.busy, tSec, status === 'busy' ? 1 : 0);
  changeTimeWeightedValue(clock.blocked, tSec, status === 'blocked' ? 1 : 0);
  changeTimeWeightedValue(clock.starved, tSec, status === 'starved' ? 1 : 0);
  changeTimeWeightedValue(clock.down, tSec, status === 'down' ? 1 : 0);
}

/**
 * What a station is doing now: under repair, whatever it holds; waiting
 * without a part; holding a finished part; or processing.
 *
 * @param run - The replication.
 * @param station - The station.
 * @returns Its state.
 *
 * @example
 * statusOf(run, station); // 'blocked'
 */
export function statusOf(run: Run, station: Station): StationStatus {
  if (itemAt(run.downByElement, station.index)) {
    return 'down';
  }

  if (holdsPartInProcess(run, station)) {
    return 'busy';
  }

  return itemAt(run.partsByElement, station.index).length === 0
    ? 'starved'
    : 'blocked';
}

/**
 * Whether a station holds a part it has not finished, under repair or not.
 *
 * @param run - The replication.
 * @param station - The station.
 * @returns Whether its part is still in process.
 *
 * @example
 * holdsPartInProcess(run, station);
 */
export function holdsPartInProcess(run: Run, station: Station): boolean {
  return (
    itemAt(run.partsByElement, station.index).length > 0 &&
    itemAt(run.availableSinceSec, station.index) === Infinity
  );
}

/**
 * Schedules a slot after the time it draws from its stream.
 *
 * @param run - The replication; its queue and the slot's stream change.
 * @param slot - A drawn slot, which is free.
 * @param tSec - From when the time counts, in seconds.
 *
 * @example
 * scheduleDrawn(run, failureSlot, tSec);
 */
export function scheduleDrawn(run: Run, slot: number, tSec: number): void {
  scheduleSlot(
    run.queue,
    slot,
    tSec +
      drawTimeSec(itemAt(run.drawnSlots, slot).time, itemAt(run.streams, slot)),
  );
}

/**
 * Sets since when the first part of a queue (a source or a buffer) can move:
 * the time it entered, or `Infinity` when the queue is empty. A part that
 * has just reached the front decides its destination, once per passage
 * (RN-SIM-019).
 *
 * @param run - The replication; the element's availability changes.
 * @param element - The queue.
 *
 * @example
 * refreshHeadAvailability(run, source);
 */
export function refreshHeadAvailability(run: Run, element: QueueElement): void {
  const [head] = itemAt(run.partsByElement, element.index);

  if (head === undefined) {
    run.availableSinceSec[element.index] = Infinity;

    return;
  }

  run.availableSinceSec[element.index] = itemAt(run.entrySecByPart, head - 1);

  if (itemAt(run.decidedPartByElement, element.index) !== head) {
    run.decidedPartByElement[element.index] = head;
    decideDestination(run, element, head, false);
  }
}

/**
 * Counts one event or one move against the event limit.
 *
 * @param run - The replication; its step count grows.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'eventCount'` and the replication number when the count passes the limit.
 *
 * @example
 * countStep(run);
 */
export function countStep(run: Run): void {
  run.counts.stepCount += 1;

  if (run.counts.stepCount > run.stepLimit) {
    throw new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'eventCount', replication: run.replication },
      `The replication passed the limit of ${String(run.stepLimit)} events and moves.`,
    );
  }
}
