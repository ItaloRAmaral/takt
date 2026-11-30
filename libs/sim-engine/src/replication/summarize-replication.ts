import { itemAt } from '../collections/item-at.js';
import { slotTimeSec } from '../events/event-queue.js';
import { timeWeightedAverage } from '../stats/time-weighted.js';
import type {
  FinalState,
  FinalStation,
  ReplicationIndicators,
} from './replication-result.js';
import type { Run } from './run-state.js';

/**
 * Describes the line at the end of a replication: the parts still inside,
 * each station's state and each source's next arrival.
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
    stations: run.slotElements
      .filter((element) => element.kind === 'station')
      .map((station): FinalStation => {
        const slot = itemAt(run.slotByElement, station.index);

        if (itemAt(run.partsByElement, station.index).length === 0) {
          return {
            elementId: station.id,
            status: 'starved',
            remainingSec: null,
          };
        }

        if (itemAt(run.availableSinceSec, station.index) !== Infinity) {
          return {
            elementId: station.id,
            status: 'blocked',
            remainingSec: null,
          };
        }

        return {
          elementId: station.id,
          status: 'busy',
          remainingSec: slotTimeSec(queue, slot) - plant.durationSec,
        };
      }),
    sources: run.slotElements
      .filter((element) => element.kind === 'source')
      .map((source) => ({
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
  const sources = run.slotElements
    .filter((element) => element.kind === 'source')
    .map((source) => ({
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
    stations: run.slotElements
      .filter((element) => element.kind === 'station')
      .map((station) => {
        const clock = itemAt(run.statusClockByElement, station.index);

        return {
          elementId: station.id,
          busyRatio: timeWeightedAverage(clock.busy, durationSec),
          blockedRatio: timeWeightedAverage(clock.blocked, durationSec),
          starvedRatio: timeWeightedAverage(clock.starved, durationSec),
          finishCount: itemAt(run.finishCountByElement, station.index),
          defectCount: itemAt(run.defectCountByElement, station.index),
        };
      }),
    sources,
  };
}
