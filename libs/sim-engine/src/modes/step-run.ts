import type { Plant, Scenario } from '@takt/plant-schema';
import { itemAt } from '../collections/item-at.js';
import { nextEventTimeSec } from '../events/event-queue.js';
import { compilePlant } from '../model/compile-plant.js';
import type {
  Deadlock,
  FinalState,
  LogEvent,
  ReplicationIndicators,
} from '../replication/replication-result.js';
import {
  DEFAULT_SIMULATION_LIMITS,
  eventShareOf,
  type ResolvedRunOptions,
  type RunOptions,
} from '../replication/run-options.js';
import { takeRecordedEvents } from '../replication/run-state.js';
import {
  advanceBefore,
  advanceThrough,
  finishReplication,
  startReplication,
} from '../replication/simulate-replication.js';
import { describeStateAt } from '../replication/summarize-replication.js';
import type { SeriesSlice } from '../stats/series.js';
import { ENGINE_VERSION } from '../version.js';
import { checkSliceCount } from './check-slice-count.js';

/** The options of a step run: the safety limits and, to continue, the saved state. */
export type StepRunOptions = Omit<RunOptions, 'recordLog'>;

interface SegmentFields {
  /** The clock after the call, in seconds. */
  readonly tSec: number;
  /** The events of the segment, in log order. */
  readonly events: readonly LogEvent[];
  /** The line at `tSec`. */
  readonly state: FinalState;
}

/** What one call of a step run gives (UC-SIM-004). */
export type StepSegment =
  | (SegmentFields & {
      /** The replication goes on. */
      readonly outcome: 'running';
    })
  | (SegmentFields & {
      /** The replication reached its end, at `tSec`. */
      readonly outcome: 'completed';
      /** The indicators of the replication, over its window. */
      readonly indicators: ReplicationIndicators;
      /** The totals of each slice of 60 s. */
      readonly series: readonly SeriesSlice[];
    })
  | (SegmentFields & {
      /** The line deadlocked at `tSec` (RN-SIM-017). */
      readonly outcome: 'deadlocked';
      /** The elements of the cycle, in the order of the plant document. */
      readonly deadlockedElementIds: readonly string[];
    });

/** A replication run a little at a time (UC-SIM-004). */
export interface StepRun {
  /** The engine version (RN-SIM-001). */
  readonly engineVersion: string;
  /** The random number generator. */
  readonly rng: 'MRG32k3a';
  /** The scenario that runs. */
  readonly scenarioId: string;
  /** The mode of the scenario. */
  readonly mode: Scenario['mode'];
  /** The seed of the scenario. */
  readonly seed: number;
  /** Where the clock starts, in seconds: 0, or the end of the saved state. */
  readonly startSec: number;
  /** How long the replication runs, in seconds. */
  readonly durationSec: number;
  /** The warm-up cut after the start, in seconds; 0 outside the steady state. */
  readonly warmupSec: number;
  /**
   * Runs the next instant with events, every pass of it, and stops there; when
   * that instant is at or after the end, ends the replication instead.
   *
   * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` when the events and
   *   part moves of every call so far pass the limit.
   * @throws {Error} Without a code, a defect of the caller: a call after the
   *   replication completed, deadlocked or threw.
   */
  readonly step: () => StepSegment;
  /**
   * Runs every instant before `tSec` and stops at `tSec`; the events at
   * `tSec` wait for the next call. At or after the end, ends the replication.
   *
   * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` when the events and
   *   part moves of every call so far pass the limit.
   * @throws {RangeError} When `tSec` is before the clock or `NaN`; the step
   *   run stays as it was.
   * @throws {Error} Without a code, a defect of the caller: a call after the
   *   replication completed, deadlocked or threw.
   */
  readonly advanceUntil: (tSec: number) => StepSegment;
}

/**
 * Starts a step run of the animated replication, the first (replication 0),
 * from the start of the scenario's mode. Each call runs a segment and gives
 * its events and the line where it stops; together, the segments give the log
 * of the same replication in `run`, and the last one its indicators. A line
 * that deadlocks ends in a segment, with the cycle, instead of an error
 * (RN-SIM-017).
 *
 * @param plant - The plant, already validated.
 * @param scenarioId - The scenario to run.
 * The limits are those of `run`: the slices count every replication of the
 * scenario, and the animated replication gets the same share of the event
 * limit as replication 0 there, so what runs step by step also runs whole.
 *
 * @param options - The safety limits, {@link DEFAULT_SIMULATION_LIMITS}
 *   when absent, and, to continue, the saved state.
 * @returns The step run, at its start.
 * @throws {SimulationError} `INVALID_PLANT` and `SIMULATION_LIMIT_EXCEEDED`
 *   (elements and duration), as `compilePlant`; `SIMULATION_LIMIT_EXCEEDED`
 *   (slices) before the replication starts.
 * @throws {Error} Without a code, a defect of the caller, as `compilePlant`.
 *
 * @example
 * const stepRun = startStepRun(plant, 'base', { limits });
 */
export function startStepRun(
  plant: Plant,
  scenarioId: string,
  options: StepRunOptions,
): StepRun {
  const limits = options.limits ?? DEFAULT_SIMULATION_LIMITS;
  const logged: ResolvedRunOptions = { ...options, limits, recordLog: true };
  const compiled = compilePlant(plant, scenarioId, logged);
  const scenario = itemAt(
    plant.scenarios,
    plant.scenarios.findIndex(({ id }) => id === scenarioId),
  );

  checkSliceCount(compiled, scenario.replicationCount, limits);

  const run = startReplication(compiled, 0, {
    ...logged,
    limits: {
      ...limits,
      eventCount: eventShareOf(limits, scenario.replicationCount),
    },
  });
  let clockSec = compiled.startSec;
  let open = true;

  function checkOpen(): void {
    if (!open) {
      throw new Error(
        'The step run ended or failed; start a new one to run again.',
      );
    }
  }

  function advanceTo(
    stopSec: number,
    advance: () => Deadlock | null,
  ): StepSegment {
    open = false;

    const segment = endSegment(stopSec, advance());

    open = segment.outcome === 'running';
    clockSec = segment.tSec;

    return segment;
  }

  function endSegment(tSec: number, deadlock: Deadlock | null): StepSegment {
    const events = takeRecordedEvents(run);

    if (deadlock !== null) {
      return {
        outcome: 'deadlocked',
        tSec: deadlock.tSec,
        events,
        state: describeStateAt(run, deadlock.tSec),
        deadlockedElementIds: deadlock.elementIds,
      };
    }

    if (tSec >= compiled.endSec) {
      const { indicators, series, finalState } = finishReplication(run);

      return {
        outcome: 'completed',
        tSec,
        events,
        state: finalState,
        indicators,
        series,
      };
    }

    return {
      outcome: 'running',
      tSec,
      events,
      state: describeStateAt(run, tSec),
    };
  }

  return {
    engineVersion: ENGINE_VERSION,
    rng: 'MRG32k3a',
    scenarioId,
    mode: scenario.mode,
    seed: scenario.seed,
    startSec: compiled.startSec,
    durationSec: compiled.durationSec,
    warmupSec: compiled.warmupSec,
    step: () => {
      checkOpen();

      const nextSec = nextEventTimeSec(run.queue);

      if (nextSec >= compiled.endSec) {
        return advanceTo(compiled.endSec, () => null);
      }

      return advanceTo(nextSec, () => advanceThrough(run, nextSec));
    },
    advanceUntil: (tSec) => {
      checkOpen();

      if (Number.isNaN(tSec) || tSec < clockSec) {
        throw new RangeError(
          `The step run is at ${String(clockSec)} s and cannot go to ${String(tSec)} s.`,
        );
      }

      const stopSec = Math.min(tSec, compiled.endSec);

      return advanceTo(stopSec, () => advanceBefore(run, stopSec));
    },
  };
}
