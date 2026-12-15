import { itemAt } from '../collections/item-at.js';
import { slotTimeSec } from '../events/event-queue.js';
import { computeOee, findBottleneck } from '../stats/oee.js';
import { timeWeightedArea } from '../stats/time-weighted.js';
import { describeConveyor } from './conveyors.js';
import type {
  FinalState,
  FinalStation,
  ReplicationIndicators,
  StationStatus,
} from './replication-result.js';
import {
  holdsPartInProcess,
  statusOf,
  type Run,
  type Station,
} from './run-state.js';
import type { StatisticsSnapshot } from './statistics-snapshot.js';

/**
 * Describes the line at an instant: the parts inside, each station's state,
 * processing left, repair left and next failure, each conveyor's belt, and
 * each source's next arrival. At the end of a replication, it is the final
 * state.
 *
 * @param run - The replication, at the instant.
 * @param tSec - The instant, in seconds, from which the times left count.
 * @returns The state, in the order of the plant document.
 *
 * @example
 * const finalState = describeStateAt(run, run.plant.endSec);
 */
export function describeStateAt(run: Run, tSec: number): FinalState {
  const { plant, queue } = run;

  return {
    parts: plant.elements.flatMap((element) =>
      itemAt(run.partsByElement, element.index).map((partId) => ({
        partId,
        elementId: element.id,
        arrivalSec: itemAt(run.arrivalSecByPart, partId - 1),
        reworkCount: itemAt(run.reworkCountByPart, partId - 1),
      })),
    ),
    stations: run.stations.map((station): FinalStation => {
      const status = statusOf(run, station);
      const down = status === 'down';

      return {
        elementId: station.id,
        status,
        remainingSec: remainingSecOf(run, station, status, tSec),
        repairRemainingSec: down
          ? slotTimeSec(queue, itemAt(run.repairSlotByElement, station.index)) -
            tSec
          : null,
        nextFailureSec:
          station.failure === null || down
            ? null
            : slotTimeSec(
                queue,
                itemAt(run.failureSlotByElement, station.index),
              ),
      };
    }),
    conveyors: run.conveyors.map((conveyor) =>
      describeConveyor(run, conveyor, tSec),
    ),
    sources: run.sources.map((source) => ({
      elementId: source.id,
      nextArrivalSec: slotTimeSec(
        queue,
        itemAt(run.slotByElement, source.index),
      ),
    })),
  };
}

/**
 * Sums up the indicators of a replication over its window, with each
 * station's OEE, the bottleneck and the line's OEE (RN-SIM-020). The window
 * runs from the snapshot to the end: the whole shift for a snapshot at 0,
 * or the time after the warm-up in the steady state (RN-SIM-008).
 *
 * @param run - The replication, at its end.
 * @param snapshot - Its statistics when the window started.
 * @returns The indicators.
 *
 * @example
 * const indicators = summarizeIndicators(run, snapshot);
 */
export function summarizeIndicators(
  run: Run,
  snapshot: StatisticsSnapshot,
): ReplicationIndicators {
  const { plant, counts } = run;
  const endSec = plant.endSec;
  const windowSec = endSec - snapshot.tSec;
  const exitCount = counts.exitCount - snapshot.exitCount;
  const sources = run.sources.map((source) => ({
    elementId: source.id,
    arrivalCount: countInWindow(
      run.arrivalCountByElement,
      snapshot.arrivalCountByElement,
      source.index,
    ),
    lostArrivalCount: countInWindow(
      run.lostCountByElement,
      snapshot.lostCountByElement,
      source.index,
    ),
  }));
  const statusSecByStation = run.stations.map((station) => {
    const clock = itemAt(run.statusClockByElement, station.index);
    const before = itemAt(snapshot.statusSecByElement, station.index);

    return {
      busy: timeWeightedArea(clock.busy, endSec) - before.busy,
      blocked: timeWeightedArea(clock.blocked, endSec) - before.blocked,
      starved: timeWeightedArea(clock.starved, endSec) - before.starved,
      down: timeWeightedArea(clock.down, endSec) - before.down,
    };
  });
  const activeSecByStation = statusSecByStation.map(
    ({ busy, down }) => busy + down,
  );
  const stations = run.stations.map((station, position) => {
    const statusSec = itemAt(statusSecByStation, position);
    const finishCount = countInWindow(
      run.finishCountByElement,
      snapshot.finishCountByElement,
      station.index,
    );
    const defectCount = countInWindow(
      run.defectCountByElement,
      snapshot.defectCountByElement,
      station.index,
    );

    return {
      elementId: station.id,
      busyRatio: statusSec.busy / windowSec,
      blockedRatio: statusSec.blocked / windowSec,
      starvedRatio: statusSec.starved / windowSec,
      downRatio: statusSec.down / windowSec,
      activeRatio: itemAt(activeSecByStation, position) / windowSec,
      finishCount,
      defectCount,
      oee: computeOee({
        windowSec,
        downSec: statusSec.down,
        finishCount,
        defectCount,
        idealCycleSec: station.idealCycleSec,
      }),
    };
  });
  const bottleneckId = findBottleneck(
    run.stations.map((station, position) => ({
      elementId: station.id,
      activeSec: itemAt(activeSecByStation, position),
    })),
  );

  return {
    throughputPerHour: (exitCount * 3600) / windowSec,
    wipAverage:
      (timeWeightedArea(run.wip, endSec) - snapshot.wipArea) / windowSec,
    leadTimeAverageSec:
      exitCount === 0
        ? null
        : (counts.leadTimeSumSec - snapshot.leadTimeSumSec) / exitCount,
    arrivalCount: sources.reduce(
      (total, { arrivalCount }) => total + arrivalCount,
      0,
    ),
    lostArrivalCount: sources.reduce(
      (total, { lostArrivalCount }) => total + lostArrivalCount,
      0,
    ),
    exitCount,
    scrapCount: counts.scrapCount - snapshot.scrapCount,
    reworkCount: counts.reworkCount - snapshot.reworkCount,
    stations,
    bottleneckId,
    oee:
      stations.find(({ elementId }) => elementId === bottleneckId)?.oee ?? null,
    sources,
  };
}

function countInWindow(
  totals: readonly number[],
  before: readonly number[],
  index: number,
): number {
  return itemAt(totals, index) - itemAt(before, index);
}

function remainingSecOf(
  run: Run,
  station: Station,
  status: StationStatus,
  tSec: number,
): number | null {
  if (status === 'busy') {
    return (
      slotTimeSec(run.queue, itemAt(run.slotByElement, station.index)) - tSec
    );
  }

  return status === 'down' && holdsPartInProcess(run, station)
    ? itemAt(run.pausedRemainingSecByElement, station.index)
    : null;
}
