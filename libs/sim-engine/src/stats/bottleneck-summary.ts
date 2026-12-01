import { itemAt } from '../collections/item-at.js';
import { estimateMean } from './estimate.js';

/** The bottleneck across replications and how sure it is (RN-SIM-020). */
export interface BottleneckSummary {
  /** The station with the highest mean active fraction; `null` without stations. */
  readonly elementId: string | null;
  /** The station with the second highest mean; `null` with fewer than 2 stations. */
  readonly runnerUpId: string | null;
  /**
   * Whether the 95% interval of the paired difference between the bottleneck
   * and the runner-up lies above 0; `true` for a single station, `false`
   * without stations.
   */
  readonly distinguishable: boolean;
  /** The stations that were the bottleneck in some replication, in plant order. */
  readonly leaderCounts: readonly {
    readonly elementId: string;
    readonly replicationCount: number;
  }[];
}

interface RankedStation {
  readonly elementId: string;
  readonly activeRatios: readonly number[];
  readonly mean: number;
}

/**
 * Summarizes the bottleneck across replications: the station with the
 * highest mean active fraction, the first in the plant on a tie, and
 * whether it differs from the runner-up by the paired-difference interval
 * (Law, WSC 2023, section 6; Roser, Nakano and Tanaka 2001).
 *
 * @param stations - Every station in plant order, with its active fraction
 *   in each replication, in replication order.
 * @param leaderIds - The bottleneck of each replication.
 * @returns The bottleneck, the runner-up, whether they are distinguishable,
 *   and how often each station led.
 * @throws {Error} A defect, without `code`, when a station has no replication.
 *
 * @example
 * summarizeBottleneck([{ elementId: 'm1', activeRatios: [0.5, 0.6] }], ['m1', 'm1']);
 */
export function summarizeBottleneck(
  stations: readonly {
    readonly elementId: string;
    readonly activeRatios: readonly number[];
  }[],
  leaderIds: readonly (string | null)[],
): BottleneckSummary {
  let leader: RankedStation | null = null;
  let runnerUp: RankedStation | null = null;

  for (const station of stations) {
    const ranked = { ...station, mean: meanOf(station) };

    if (leader === null || ranked.mean > leader.mean) {
      runnerUp = leader;
      leader = ranked;
    } else if (runnerUp === null || ranked.mean > runnerUp.mean) {
      runnerUp = ranked;
    }
  }

  return {
    elementId: leader?.elementId ?? null,
    runnerUpId: runnerUp?.elementId ?? null,
    distinguishable: isDistinguishable(leader, runnerUp),
    leaderCounts: stations
      .map(({ elementId }) => ({
        elementId,
        replicationCount: leaderIds.filter((id) => id === elementId).length,
      }))
      .filter(({ replicationCount }) => replicationCount > 0),
  };
}

function meanOf(station: {
  readonly elementId: string;
  readonly activeRatios: readonly number[];
}): number {
  const { mean } = estimateMean(station.activeRatios);

  if (mean === null) {
    throw new Error(`The station ${station.elementId} has no replication.`);
  }

  return mean;
}

function isDistinguishable(
  leader: RankedStation | null,
  runnerUp: RankedStation | null,
): boolean {
  if (leader === null) {
    return false;
  }

  if (runnerUp === null) {
    return true;
  }

  const { mean, halfWidth } = estimateMean(
    leader.activeRatios.map(
      (ratio, replication) =>
        ratio - itemAt(runnerUp.activeRatios, replication),
    ),
  );

  return mean !== null && halfWidth !== null && mean - halfWidth > 0;
}
