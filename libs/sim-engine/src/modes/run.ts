import type { Plant } from '@takt/plant-schema';
import { itemAt } from '../collections/item-at.js';
import { SimulationError } from '../errors/simulation-error.js';
import { compilePlant } from '../model/compile-plant.js';
import { describeStructure } from '../model/describe-structure.js';
import type {
  CompletedReplication,
  DeadlockedReplication,
} from '../replication/replication-result.js';
import type { RunOptions } from '../replication/run-options.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import { ENGINE_VERSION } from '../version.js';
import type { RunIndicators, RunResult, RunWarning } from './run-result.js';
import { summarizeRun } from './summarize-run.js';

/**
 * The mean active fraction of the bottleneck above which a shift warns that
 * it mostly measures the line filling up (RN-SIM-011). An estimate, from the
 * heavy-traffic approximation for exponential variability and a cycle of
 * about 60 s over 8 h.
 */
export const SHIFT_LOAD_WARNING_RATIO = 0.85;

/**
 * Runs every replication of a scenario, from 0 to N − 1, and summarizes
 * them: each indicator as a mean with its 95% interval (RN-SIM-003), the
 * bottleneck across replications (RN-SIM-020) and, in a shift, the warning
 * of a loaded bottleneck (RN-SIM-011). In the steady state, the indicators
 * count only the window after the warm-up (RN-SIM-008). In the continue
 * mode, replication i resumes the saved replication i from where it ended
 * (RN-SIM-007). Only replication 0 records the log. Every result carries the
 * state of each replication at its end, which the continue mode resumes.
 *
 * @param plant - A plant accepted by `validatePlant`.
 * @param scenarioId - One of the plant's scenarios, in any mode.
 * @param options - The safety limits, whether to record the log and, for
 *   the continue mode, the saved state it resumes.
 * @returns The estimates, every replication and what reproduces the result.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` as soon as a limit
 *   is passed, with the replication of an event limit; `INVALID_PLANT` as
 *   `compilePlant`; `PLANT_DEADLOCK` after every replication ran, when some
 *   locked up (RN-SIM-017).
 * @throws {Error} Without a code, a defect of the caller, as `compilePlant`.
 *
 * @example
 * const result = run(plant, 'base', { limits, recordLog: true });
 */
export function run(
  plant: Plant,
  scenarioId: string,
  options: RunOptions,
): RunResult {
  const compiled = compilePlant(plant, scenarioId, options);
  const scenario = itemAt(
    plant.scenarios,
    plant.scenarios.findIndex(({ id }) => id === scenarioId),
  );
  const unlogged: RunOptions = { ...options, recordLog: false };
  const completed: CompletedReplication[] = [];
  const deadlocked: DeadlockedReplication[] = [];

  for (
    let replication = 0;
    replication < scenario.replicationCount;
    replication += 1
  ) {
    const result = simulateReplication(
      compiled,
      replication,
      replication === 0 ? options : unlogged,
    );

    if (result.outcome === 'completed') {
      completed.push(result);
    } else {
      deadlocked.push(result);
    }
  }

  const firstDeadlock = deadlocked[0];

  if (firstDeadlock !== undefined) {
    throw new SimulationError(
      'PLANT_DEADLOCK',
      {
        deadlockedCount: deadlocked.length,
        replicationCount: scenario.replicationCount,
        first: {
          replication: firstDeadlock.replication,
          tSec: firstDeadlock.deadlock.tSec,
          elementIds: firstDeadlock.deadlock.elementIds,
        },
      },
      `${String(deadlocked.length)} of ${String(scenario.replicationCount)} replications deadlocked, first replication ${String(firstDeadlock.replication)} at ${String(firstDeadlock.deadlock.tSec)} s.`,
    );
  }

  const { indicators, series } = summarizeRun(completed);

  return {
    engineVersion: ENGINE_VERSION,
    rng: 'MRG32k3a',
    scenarioId,
    mode: scenario.mode,
    seed: scenario.seed,
    replicationCount: scenario.replicationCount,
    startSec: compiled.startSec,
    durationSec: compiled.durationSec,
    warmupSec: compiled.warmupSec,
    indicators,
    series,
    replications: completed.map(
      ({ replication, indicators, series, finalState }) => ({
        replication,
        indicators,
        series,
        finalState,
      }),
    ),
    log: itemAt(completed, 0).log,
    warnings: scenario.mode === 'shift' ? warningsOf(indicators) : [],
    savedState: {
      engineVersion: ENGINE_VERSION,
      seed: scenario.seed,
      endSec: compiled.endSec,
      structure: describeStructure(plant),
      replications: completed.map(({ saved }) => saved),
    },
  };
}

function warningsOf(indicators: RunIndicators): RunWarning[] {
  const bottleneck = indicators.stations.find(
    ({ elementId }) => elementId === indicators.bottleneck.elementId,
  );
  const activeRatio = bottleneck?.activeRatio.mean ?? null;

  if (
    bottleneck === undefined ||
    activeRatio === null ||
    activeRatio <= SHIFT_LOAD_WARNING_RATIO
  ) {
    return [];
  }

  return [
    {
      code: 'HIGH_BOTTLENECK_LOAD',
      elementId: bottleneck.elementId,
      activeRatio,
    },
  ];
}
