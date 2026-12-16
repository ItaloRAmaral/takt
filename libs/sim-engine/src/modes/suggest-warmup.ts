import type { Plant } from '@takt/plant-schema';
import { compilePlant } from '../model/compile-plant.js';
import type { CompletedReplication } from '../replication/replication-result.js';
import {
  DEFAULT_SIMULATION_LIMITS,
  type ResolvedRunOptions,
  type RunOptions,
  type SimulationLimits,
} from '../replication/run-options.js';
import { meanSeriesOf, type MeanSeriesSlice } from '../stats/mean-series.js';
import { MSER_BATCH_SIZE, MSER_MIN_OBSERVATION_COUNT } from '../stats/mser.js';
import { SERIES_SLICE_SEC } from '../stats/series.js';
import {
  cutsOf,
  suggestedWarmupMinOf,
  type WarmupCuts,
} from '../stats/warmup-cuts.js';
import { ENGINE_VERSION } from '../version.js';
import { simulateReplications } from './simulate-replications.js';
import type { WarmupSuggestion } from './warmup-suggestion.js';

/**
 * The first pilot replication: one past the most replications a scenario
 * may have, so no run uses the pilots' substreams.
 */
const PILOT_FIRST_REPLICATION = 100;

/** How many pilot replications run (AutoSimOA). */
const PILOT_COUNT = 5;

/** How many times the pilots run before giving up (AutoSimOA). */
const MAX_ATTEMPT_COUNT = 10;

/**
 * Each new attempt adds ⌊b₀ / 10⌋ batches, b₀ being those of the first
 * attempt (AutoSimOA, ⌊z·b₀⌋ with z = 10%).
 */
const EXTENSION_BATCH_DIVISOR = 10;

interface Attempt {
  readonly attemptCount: number;
  readonly spentStepCount: number;
  readonly sliceCount: number;
  readonly series: readonly MeanSeriesSlice[];
  readonly cuts: WarmupCuts;
  readonly warmupMin: number | null;
}

/**
 * Suggests the warm-up of a steady-state scenario (UC-SIM-003, RN-SIM-009):
 * runs 5 pilot replications, 100 to 104, as a shift from an empty line,
 * cuts the mean series of throughput, WIP and lead time by MSER-5 and
 * suggests the largest cut. While a cut is invalid, it runs the pilots
 * again from 0 with 10% more batches, up to 10 attempts. The scenario's
 * warm-up is ignored. The event limit is the call's: the pilots of each
 * attempt share what the earlier attempts left.
 *
 * @param plant - A plant accepted by `validatePlant`.
 * @param scenarioId - One of the plant's scenarios, in the steady state.
 * @param options - The safety limits, {@link DEFAULT_SIMULATION_LIMITS}
 *   when absent.
 * @returns The suggestion, the cut of each indicator, the mean series and
 *   what reproduces them.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` when the slices of
 *   an attempt pass their limit, and as soon as a pilot passes its share of
 *   the event limit; `INVALID_PLANT` as `compilePlant`; `PLANT_DEADLOCK`
 *   when a pilot locked up (RN-SIM-017).
 * @throws {Error} Without a code, a defect of the caller: an unknown
 *   scenario, or one that is not a steady state.
 *
 * @example
 * const suggestion = suggestWarmup(plant, 'base', { limits });
 */
export function suggestWarmup(
  plant: Plant,
  scenarioId: string,
  options: Pick<RunOptions, 'limits'> = {},
): WarmupSuggestion {
  const limits = options.limits ?? DEFAULT_SIMULATION_LIMITS;
  const scenario = plant.scenarios.find(({ id }) => id === scenarioId);

  if (scenario === undefined) {
    throw new Error(`The plant has no scenario "${scenarioId}".`);
  }

  if (scenario.mode !== 'steadyState') {
    throw new Error(`The scenario "${scenarioId}" is not a steady state.`);
  }

  const durationSec = Math.round(scenario.durationH * 3600);
  const initialSliceCount = Math.max(
    Math.ceil(durationSec / SERIES_SLICE_SEC),
    MSER_MIN_OBSERVATION_COUNT,
  );
  const extensionSliceCount =
    MSER_BATCH_SIZE *
    Math.floor(
      Math.floor(initialSliceCount / MSER_BATCH_SIZE) / EXTENSION_BATCH_DIVISOR,
    );
  const pilotReplications = [...Array(PILOT_COUNT).keys()].map(
    (pilot) => PILOT_FIRST_REPLICATION + pilot,
  );
  const runAttempt = (
    attemptCount: number,
    earlierStepCount: number,
  ): Attempt => {
    const sliceCount =
      initialSliceCount + (attemptCount - 1) * extensionSliceCount;
    const pilots = runPilots(plant, scenarioId, sliceCount, pilotReplications, {
      ...limits,
      eventCount: limits.eventCount - earlierStepCount,
    });
    const series = meanSeriesOf(pilots.map(({ series }) => series));
    const cuts = cutsOf(series);

    return {
      attemptCount,
      spentStepCount:
        earlierStepCount +
        pilots.reduce((sum, { stepCount }) => sum + stepCount, 0),
      sliceCount,
      series,
      cuts,
      warmupMin: suggestedWarmupMinOf(cuts),
    };
  };

  let attempt = runAttempt(1, 0);

  while (
    attempt.warmupMin === null &&
    attempt.attemptCount < MAX_ATTEMPT_COUNT
  ) {
    attempt = runAttempt(attempt.attemptCount + 1, attempt.spentStepCount);
  }

  return {
    engineVersion: ENGINE_VERSION,
    rng: 'MRG32k3a',
    scenarioId,
    seed: scenario.seed,
    pilotReplications,
    attemptCount: attempt.attemptCount,
    pilotDurationSec: attempt.sliceCount * SERIES_SLICE_SEC,
    warmupMin: attempt.warmupMin,
    cuts: attempt.cuts,
    series: attempt.series,
  };
}

function runPilots(
  plant: Plant,
  scenarioId: string,
  sliceCount: number,
  pilotReplications: readonly number[],
  limits: SimulationLimits,
): CompletedReplication[] {
  const pilotOptions: ResolvedRunOptions = { limits, recordLog: false };
  const pilotPlant: Plant = {
    ...plant,
    scenarios: plant.scenarios.map((scenario) =>
      scenario.id === scenarioId
        ? {
            ...scenario,
            mode: 'shift',
            warmupMin: null,
            durationH: (sliceCount * SERIES_SLICE_SEC) / 3600,
          }
        : scenario,
    ),
  };
  const compiled = compilePlant(pilotPlant, scenarioId, pilotOptions);
  return simulateReplications(compiled, pilotReplications, pilotOptions);
}
