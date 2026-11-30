import { itemAt } from '../collections/item-at.js';
import { slotTimeSec } from '../events/event-queue.js';
import { timeWeightedAverage } from '../stats/time-weighted.js';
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

/**
 * Describes the line at the end of a replication: the parts still inside,
 * each station's state, processing left, repair left and next failure, each
 * conveyor's belt, and each source's next arrival.
 *
 * @param run - The replication, at its end.
 * @returns The final state, in the order of the plant document.
 *
 * @example
 * const finalState = describeFinalState(run);
 */
export function describeFinalState(run: Run): FinalState {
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
        remainingSec: remainingSecOf(run, station, status),
        repairRemainingSec: down
          ? slotTimeSec(queue, itemAt(run.repairSlotByElement, station.index)) -
            plant.durationSec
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
    conveyors: run.conveyors.map((conveyor) => describeConveyor(run, conveyor)),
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
 * Sums up the indicators of a replication over the whole shift.
 *
 * @param run - The replication, at its end.
 * @returns The indicators.
 *
 * @example
 * const indicators = summarizeIndicators(run);
 */
export function summarizeIndicators(run: Run): ReplicationIndicators {
  const { plant, counts } = run;
  const durationSec = plant.durationSec;
  const sources = run.sources.map((source) => ({
    elementId: source.id,
    arrivalCount: itemAt(run.arrivalCountByElement, source.index),
    lostArrivalCount: itemAt(run.lostCountByElement, source.index),
  }));

  return {
    throughputPerHour: (counts.exitCount * 3600) / durationSec,
    wipAverage: timeWeightedAverage(run.wip, durationSec),
    leadTimeAverageSec:
      counts.exitCount === 0 ? null : counts.leadTimeSumSec / counts.exitCount,
    arrivalCount: run.arrivalSecByPart.length,
    lostArrivalCount: sources.reduce(
      (total, { lostArrivalCount }) => total + lostArrivalCount,
      0,
    ),
    exitCount: counts.exitCount,
    scrapCount: counts.scrapCount,
    reworkCount: counts.reworkCount,
    stations: run.stations.map((station) => {
      const clock = itemAt(run.statusClockByElement, station.index);

      return {
        elementId: station.id,
        busyRatio: timeWeightedAverage(clock.busy, durationSec),
        blockedRatio: timeWeightedAverage(clock.blocked, durationSec),
        starvedRatio: timeWeightedAverage(clock.starved, durationSec),
        downRatio: timeWeightedAverage(clock.down, durationSec),
        finishCount: itemAt(run.finishCountByElement, station.index),
        defectCount: itemAt(run.defectCountByElement, station.index),
      };
    }),
    sources,
  };
}

function remainingSecOf(
  run: Run,
  station: Station,
  status: StationStatus,
): number | null {
  if (status === 'busy') {
    return (
      slotTimeSec(run.queue, itemAt(run.slotByElement, station.index)) -
      run.plant.durationSec
    );
  }

  return status === 'down' && holdsPartInProcess(run, station)
    ? itemAt(run.pausedRemainingSecByElement, station.index)
    : null;
}
