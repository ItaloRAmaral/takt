import { itemAt } from '../collections/item-at.js';
import { SimulationError } from '../errors/simulation-error.js';
import type { EventQueue } from '../events/event-queue.js';
import type {
  CompiledElement,
  CompiledPlant,
} from '../model/compiled-plant.js';
import type { RandomStream } from '../rng/mrg32k3a.js';
import { addWipArea, type SeriesTotals } from '../stats/series.js';
import {
  changeTimeWeightedValue,
  type TimeWeightedValue,
} from '../stats/time-weighted.js';
import type { LogEvent, StationStatus } from './replication-result.js';
import { decideDestination } from './routing.js';

/** A source of the run. */
export type Source = Extract<CompiledElement, { kind: 'source' }>;

/** A station of the run. */
export type Station = Extract<CompiledElement, { kind: 'station' }>;

/** An element whose parts wait in a queue: a source or a buffer. */
export type QueueElement = Extract<
  CompiledElement,
  { kind: 'source' | 'buffer' }
>;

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
  /** The element of each event slot: the sources and stations, in document order. */
  readonly slotElements: readonly (Source | Station)[];
  /** The random stream of each event slot. */
  readonly streams: readonly RandomStream[];
  /** The event slot of each element, or −1 for buffers, sinks and scraps. */
  readonly slotByElement: readonly number[];
  /** The parts each element holds, in queue order; sinks and scraps hold none. */
  readonly partsByElement: readonly number[][];
  /** Since when the next part of each element can move, in seconds; `Infinity` when none. */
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
  /**
   * Whether a station finished or a part entered a buffer in the current
   * instant, the only changes that can leave an element stuck (RN-SIM-017).
   */
  deadlockCheckDue: boolean;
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
 *   'eventCount'` when the count passes the limit.
 *
 * @example
 * countStep(run);
 */
export function countStep(run: Run): void {
  run.counts.stepCount += 1;

  if (run.counts.stepCount > run.stepLimit) {
    throw new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'eventCount' },
      `The replication passed the limit of ${String(run.stepLimit)} events and moves.`,
    );
  }
}
