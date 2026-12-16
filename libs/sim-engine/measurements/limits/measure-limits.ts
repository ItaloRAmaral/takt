import type { Plant, PlantElement, Scenario } from '@takt/plant-schema';
import { itemAt } from '../../src/collections/item-at.js';
import type { CompiledPlant } from '../../src/model/compiled-plant.js';
import { compilePlant } from '../../src/model/compile-plant.js';
import { run } from '../../src/modes/run.js';
import {
  DEFAULT_SIMULATION_LIMITS,
  type ResolvedRunOptions,
} from '../../src/replication/run-options.js';
import {
  advanceBefore,
  finishReplication,
  startReplication,
} from '../../src/replication/simulate-replication.js';
import { makeChainPlant } from '../../src/tests/helpers/chain-plant.js';
import { makeWidePlant } from '../../src/tests/helpers/wide-plant.js';

/** The steps and the times of one replication, run several times. */
export interface ReplicationTiming {
  /** The events processed plus the parts moved, as the event limit counts. */
  readonly stepCount: number;
  /** The time of each timed run, in milliseconds, after one untimed run. */
  readonly elapsedMs: readonly number[];
}

/** The size of a `run` result, as JSON. */
export interface RunSize {
  /** The simulated time of each replication, in seconds. */
  readonly durationSec: number;
  /** The replications of the run. */
  readonly replicationCount: number;
  /** The parts in the final states of every replication. */
  readonly partCount: number;
  /** The bytes of the whole result, without the log. */
  readonly resultBytes: number;
  /** The bytes of the final states of every replication and the saved state. */
  readonly stateBytes: number;
}

/** The size of the log of replication 0 of the 1 h run, as JSON. */
export interface LogSize {
  /** The events of the log. */
  readonly eventCount: number;
  /** The bytes of the log. */
  readonly bytes: number;
}

/** What one reference plant costs in the running environment. */
export interface PlantCost {
  /** Replication 0 of the 8 h shift. */
  readonly replication: ReplicationTiming;
  /** The run with 5 replications, of 1 h and of 8 h. */
  readonly runs: readonly RunSize[];
  /** The log of the 1 h run. */
  readonly log: LogSize;
}

/** What one environment measured. */
export interface LimitsMeasurement {
  /** `<engine>-<platform>`, for example `firefox-linux`. */
  readonly environment: string;
  /** The exact versions: Node and V8, or the browser's user agent. */
  readonly details: string;
  /** The cost of each reference plant. */
  readonly plants: Readonly<Record<'demo' | 'wide' | 'chain', PlantCost>>;
  /**
   * Replication 0 of a 72 h shift of the demo plant: as it is, with fixed
   * cycles, and with every cycle replaced by a truncated normal of the same
   * mean, timed 15 times each, one after the other in turn.
   */
  readonly truncatedNormal: {
    readonly fixed: ReplicationTiming;
    readonly truncatedNormal: ReplicationTiming;
  };
}

const SCENARIO_ID = 'base';
const TIMED_RUN_COUNT = 3;
const COMPARED_RUN_COUNT = 15;
const REPLICATION_COUNT = 5;
const LOG_DURATION_SEC = 3600;
const SHIFT_SEC = 28_800;
const RUN_DURATIONS_SEC = [LOG_DURATION_SEC, SHIFT_SEC];
const LONG_SHIFT_SEC = 259_200;

const options: ResolvedRunOptions = {
  limits: {
    ...DEFAULT_SIMULATION_LIMITS,
    eventCount: Number.MAX_SAFE_INTEGER,
    sliceCount: Number.MAX_SAFE_INTEGER,
  },
  recordLog: false,
};

function byteLength(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

function withScenario(
  plant: Plant,
  changes: Partial<Pick<Scenario, 'durationH' | 'replicationCount'>>,
): Plant {
  return {
    ...plant,
    scenarios: plant.scenarios.map((scenario) =>
      scenario.id === SCENARIO_ID ? { ...scenario, ...changes } : scenario,
    ),
  };
}

function withTruncatedNormalCycles(plant: Plant): Plant {
  return {
    ...plant,
    elements: plant.elements.map((element): PlantElement => {
      if (
        element.type !== 'production.station' ||
        element.params.cycle.dist !== 'fixed'
      ) {
        return element;
      }

      const meanSec = element.params.cycle.valueSec;
      const standardDeviationSec = meanSec / 4;

      return {
        ...element,
        params: {
          ...element.params,
          cycle: {
            dist: 'truncatedNormal',
            meanSec,
            standardDeviationSec,
            minSec: meanSec - 2 * standardDeviationSec,
            maxSec: meanSec + 2 * standardDeviationSec,
          },
        },
      };
    }),
  };
}

function compileShift(plant: Plant, durationSec: number): CompiledPlant {
  return compilePlant(
    withScenario(plant, { durationH: durationSec / 3600 }),
    SCENARIO_ID,
    options,
  );
}

function runReplication(compiled: CompiledPlant): number {
  const replication = startReplication(compiled, 0, options);

  if (advanceBefore(replication, Infinity) !== null) {
    throw new Error('A reference plant deadlocked.');
  }

  finishReplication(replication);

  return replication.counts.stepCount;
}

function timeReplication(compiled: CompiledPlant, now: () => number): number {
  const startMs = now();

  runReplication(compiled);

  return now() - startMs;
}

function timeReplications(
  plants: readonly CompiledPlant[],
  timedRunCount: number,
  now: () => number,
): ReplicationTiming[] {
  const timings = plants.map((compiled) => ({
    compiled,
    stepCount: runReplication(compiled),
    elapsedMs: [] as number[],
  }));

  for (let i = 0; i < timedRunCount; i++) {
    for (const timing of timings) {
      timing.elapsedMs.push(timeReplication(timing.compiled, now));
    }
  }

  return timings.map(({ stepCount, elapsedMs }) => ({ stepCount, elapsedMs }));
}

function measureRun(plant: Plant, durationSec: number): RunSize {
  const sized = withScenario(plant, {
    durationH: durationSec / 3600,
    replicationCount: REPLICATION_COUNT,
  });
  const result = run(sized, SCENARIO_ID, options);
  const finalStates = result.replications.map(({ finalState }) => finalState);

  return {
    durationSec,
    replicationCount: REPLICATION_COUNT,
    partCount: finalStates.reduce((sum, { parts }) => sum + parts.length, 0),
    resultBytes: byteLength(result),
    stateBytes: byteLength(finalStates) + byteLength(result.savedState),
  };
}

function measureLog(plant: Plant): LogSize {
  const sized = withScenario(plant, {
    durationH: LOG_DURATION_SEC / 3600,
    replicationCount: REPLICATION_COUNT,
  });
  const { log } = run(sized, SCENARIO_ID, { ...options, recordLog: true });

  if (log === null) {
    throw new Error('A run with the log returned none.');
  }

  return { eventCount: log.length, bytes: byteLength(log) };
}

function compareTruncatedNormal(
  demoPlant: Plant,
  now: () => number,
): LimitsMeasurement['truncatedNormal'] {
  const timings = timeReplications(
    [
      compileShift(demoPlant, LONG_SHIFT_SEC),
      compileShift(withTruncatedNormalCycles(demoPlant), LONG_SHIFT_SEC),
    ],
    COMPARED_RUN_COUNT,
    now,
  );

  return { fixed: itemAt(timings, 0), truncatedNormal: itemAt(timings, 1) };
}

function measurePlant(plant: Plant, now: () => number): PlantCost {
  return {
    replication: itemAt(
      timeReplications([compileShift(plant, SHIFT_SEC)], TIMED_RUN_COUNT, now),
      0,
    ),
    runs: RUN_DURATIONS_SEC.map((durationSec) =>
      measureRun(plant, durationSec),
    ),
    log: measureLog(plant),
  };
}

/**
 * Measures, in the running environment, what the reference plants cost: the
 * steps and the time of replication 0 of an 8 h shift, the bytes of a run
 * with 5 replications of 1 h and of 8 h, split into the final and saved
 * states and the rest, the bytes of the log of the 1 h run, and the time of
 * 72 h of the demo plant with its fixed cycles and with truncated normal
 * ones, timed in turn. The sub-plan 9 limits come from these numbers.
 *
 * @param environment - `<engine>-<platform>`.
 * @param details - The exact versions of the environment.
 * @param demoPlant - The demo plant of the plant schema, validated.
 * @param now - The clock, in milliseconds.
 * @returns The measurement.
 *
 * @example
 * const measurement = measureLimits('node-linux', 'Node v24', demoPlant, () => performance.now());
 */
export function measureLimits(
  environment: string,
  details: string,
  demoPlant: Plant,
  now: () => number,
): LimitsMeasurement {
  return {
    environment,
    details,
    plants: {
      demo: measurePlant(demoPlant, now),
      wide: measurePlant(makeWidePlant(50), now),
      chain: measurePlant(makeChainPlant(249), now),
    },
    truncatedNormal: compareTruncatedNormal(demoPlant, now),
  };
}

/**
 * The steps of every timed replication of a measurement, which must be the
 * same in every environment.
 *
 * @param measurement - The measurement.
 * @returns The steps, by plant.
 *
 * @example
 * const steps = countSteps(measurement);
 */
export function countSteps(
  measurement: LimitsMeasurement,
): Readonly<Record<string, number>> {
  return {
    demo: measurement.plants.demo.replication.stepCount,
    wide: measurement.plants.wide.replication.stepCount,
    chain: measurement.plants.chain.replication.stepCount,
    fixedLong: measurement.truncatedNormal.fixed.stepCount,
    truncatedNormalLong: measurement.truncatedNormal.truncatedNormal.stepCount,
  };
}
