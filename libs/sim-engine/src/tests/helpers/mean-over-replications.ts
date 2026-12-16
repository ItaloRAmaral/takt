import type { CompiledPlant } from '../../model/compiled-plant.js';
import type { CompletedReplication } from '../../replication/replication-result.js';
import type { ResolvedRunOptions } from '../../replication/run-options.js';
import { simulateReplication } from '../../replication/simulate-replication.js';
import { requireCompleted } from './require-completed.js';

/**
 * The mean of a value read from replications 0 to `replicationCount − 1` of
 * a plant.
 *
 * @param plant - The plant, from `compilePlant`.
 * @param replicationCount - How many replications to run.
 * @param options - The run options.
 * @param read - Reads the value from one completed replication.
 * @returns The mean of the values.
 * @throws {Error} When a replication deadlocks.
 *
 * @example
 * const mean = meanOverReplications(compiled, 1000, options, (result) => result.indicators.exitCount);
 */
export function meanOverReplications(
  plant: CompiledPlant,
  replicationCount: number,
  options: ResolvedRunOptions,
  read: (result: CompletedReplication) => number,
): number {
  let total = 0;

  for (let replication = 0; replication < replicationCount; replication += 1) {
    total += read(
      requireCompleted(simulateReplication(plant, replication, options)),
    );
  }

  return total / replicationCount;
}
