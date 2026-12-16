import { SimulationError } from '../errors/simulation-error.js';
import type { CompiledPlant } from '../model/compiled-plant.js';
import type { SimulationLimits } from '../replication/run-options.js';
import { SERIES_SLICE_SEC } from '../stats/series.js';

/**
 * Checks, before any replication runs, that the series of a call fit the
 * slice limit: the replications times the slices of 60 s of each, a shorter
 * last slice counting whole. A continuation counts only its own duration.
 *
 * @param compiled - The plant compiled for the scenario that runs.
 * @param replicationCount - The replications of the call.
 * @param limits - The safety limits.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` with `limit:
 *   'sliceCount'` and no replication when the slices pass the limit.
 *
 * @example
 * checkSliceCount(compiled, 30, DEFAULT_SIMULATION_LIMITS);
 */
export function checkSliceCount(
  compiled: CompiledPlant,
  replicationCount: number,
  limits: SimulationLimits,
): void {
  const sliceCount =
    replicationCount * Math.ceil(compiled.durationSec / SERIES_SLICE_SEC);

  if (sliceCount > limits.sliceCount) {
    throw new SimulationError(
      'SIMULATION_LIMIT_EXCEEDED',
      { limit: 'sliceCount', replication: null },
      `The call has ${String(sliceCount)} slices of ${String(SERIES_SLICE_SEC)} s, above the limit of ${String(limits.sliceCount)}.`,
    );
  }
}
