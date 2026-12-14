import { timeWeightedArea } from '../stats/time-weighted.js';
import type { StationStatus } from './replication-result.js';
import type { Run } from './run-state.js';

/**
 * The counters and areas of a replication at the end of the warm-up. The
 * indicators of the window are the totals at the end minus this snapshot,
 * so the statistics restart without touching the run, its series or its log
 * (RN-SIM-008).
 */
export interface StatisticsSnapshot {
  /** When it was taken: the end of the warm-up, in seconds. */
  readonly tSec: number;
  /** The area under the WIP up to `tSec`, in parts × seconds. */
  readonly wipArea: number;
  /** The seconds each element spent in each state up to `tSec`. */
  readonly statusSecByElement: readonly Readonly<
    Record<StationStatus, number>
  >[];
  /** The parts that left at the sinks before `tSec`. */
  readonly exitCount: number;
  /** The sum of their lead times, in seconds. */
  readonly leadTimeSumSec: number;
  /** The parts that left at the scraps before `tSec`. */
  readonly scrapCount: number;
  /** The parts sent to rework before `tSec`. */
  readonly reworkCount: number;
  /** The arrivals of each source before `tSec`, lost ones included. */
  readonly arrivalCountByElement: readonly number[];
  /** The arrivals each source lost before `tSec`. */
  readonly lostCountByElement: readonly number[];
  /** The parts each station finished before `tSec`. */
  readonly finishCountByElement: readonly number[];
  /** The finished parts that came out defective before `tSec`. */
  readonly defectCountByElement: readonly number[];
}

/**
 * Takes the snapshot of a replication's statistics at an instant, before
 * any event of that instant runs. The event count is left out: the event
 * limit counts the whole replication.
 *
 * @param run - The replication, with every instant before `tSec` handled.
 * @param tSec - The end of the warm-up on the absolute clock, in seconds:
 *   `plant.startSec + plant.warmupSec`.
 * @returns The snapshot.
 *
 * @example
 * const snapshot = takeStatisticsSnapshot(run, plant.startSec + plant.warmupSec);
 */
export function takeStatisticsSnapshot(
  run: Run,
  tSec: number,
): StatisticsSnapshot {
  const { exitCount, leadTimeSumSec, scrapCount, reworkCount } = run.counts;

  return {
    tSec,
    wipArea: timeWeightedArea(run.wip, tSec),
    statusSecByElement: run.statusClockByElement.map((clock) => ({
      busy: timeWeightedArea(clock.busy, tSec),
      blocked: timeWeightedArea(clock.blocked, tSec),
      starved: timeWeightedArea(clock.starved, tSec),
      down: timeWeightedArea(clock.down, tSec),
    })),
    exitCount,
    leadTimeSumSec,
    scrapCount,
    reworkCount,
    arrivalCountByElement: [...run.arrivalCountByElement],
    lostCountByElement: [...run.lostCountByElement],
    finishCountByElement: [...run.finishCountByElement],
    defectCountByElement: [...run.defectCountByElement],
  };
}
