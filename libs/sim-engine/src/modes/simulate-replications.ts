import { SimulationError } from '../errors/simulation-error.js';
import type { CompiledPlant } from '../model/compiled-plant.js';
import type {
  CompletedReplication,
  DeadlockedReplication,
} from '../replication/replication-result.js';
import {
  eventShareOf,
  type ResolvedRunOptions,
} from '../replication/run-options.js';
import { simulateReplication } from '../replication/simulate-replication.js';
import { checkSliceCount } from './check-slice-count.js';

/**
 * Runs the given replications of a compiled plant, in order, after checking
 * that their series fit the slice limit. The event limit is the call's:
 * each replication gets the floor of it over the replications. Only the
 * first one records the log, when asked.
 *
 * @param compiled - The plant compiled for one scenario.
 * @param replications - The replication numbers, at least one.
 * @param options - The safety limits, whether to record the log and, for
 *   the continue mode, the saved state.
 * @returns Every replication, in the order given.
 * @throws {SimulationError} `SIMULATION_LIMIT_EXCEEDED` before any
 *   replication runs when the slices pass their limit, and as soon as a
 *   replication passes its share of the event limit, with its number;
 *   `PLANT_DEADLOCK` after every replication ran, when some locked up
 *   (RN-SIM-017).
 *
 * @example
 * const pilots = simulateReplications(compiled, [100, 101], options);
 */
export function simulateReplications(
  compiled: CompiledPlant,
  replications: readonly number[],
  options: ResolvedRunOptions,
): CompletedReplication[] {
  checkSliceCount(compiled, replications.length, options.limits);

  const shared: ResolvedRunOptions = {
    ...options,
    limits: {
      ...options.limits,
      eventCount: eventShareOf(options.limits, replications.length),
    },
  };
  const unlogged: ResolvedRunOptions = { ...shared, recordLog: false };
  const completed: CompletedReplication[] = [];
  const deadlocked: DeadlockedReplication[] = [];

  for (const [position, replication] of replications.entries()) {
    const result = simulateReplication(
      compiled,
      replication,
      position === 0 ? shared : unlogged,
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
        replicationCount: replications.length,
        first: {
          replication: firstDeadlock.replication,
          tSec: firstDeadlock.deadlock.tSec,
          elementIds: firstDeadlock.deadlock.elementIds,
        },
      },
      `${String(deadlocked.length)} of ${String(replications.length)} replications deadlocked, first replication ${String(firstDeadlock.replication)} at ${String(firstDeadlock.deadlock.tSec)} s.`,
    );
  }

  return completed;
}
