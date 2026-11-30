import type {
  CompletedReplication,
  ReplicationResult,
} from '../../replication/replication-result.js';

/**
 * The result of a replication that a test expects to complete.
 *
 * @param result - The result of `simulateReplication`.
 * @returns The same result, as a completed replication.
 * @throws {Error} When the replication deadlocked.
 *
 * @example
 * const result = requireCompleted(simulateReplication(compiled, 0, options));
 */
export function requireCompleted(
  result: ReplicationResult,
): CompletedReplication {
  if (result.outcome === 'deadlocked') {
    throw new Error(
      `Replication ${String(result.replication)} deadlocked at ${String(result.deadlock.tSec)} s.`,
    );
  }

  return result;
}
