/** The OEE of one station over a shift and its three factors (RN-SIM-020). */
export interface StationOee {
  /** The share of the shift not under repair. */
  readonly availability: number;
  /**
   * The ideal cycle times the finished parts over the time not under repair,
   * with no ceiling at 1; `null` when the station was under repair all shift.
   */
  readonly performance: number | null;
  /**
   * The finished parts without a defect over the finished parts; `null`
   * when it finished none.
   */
  readonly quality: number | null;
  /** Availability × performance × quality; 0 when a factor is `null`. */
  readonly oee: number;
}

/**
 * Measures the OEE of a station over a shift (RN-SIM-020). The OEE comes
 * from its closed form, ideal cycle × good parts / shift, which equals the
 * product of the three factors and never divides by 0.
 *
 * @param fields - The shift length, the time under repair, the finished and
 *   defective parts and the ideal cycle, in seconds.
 * @returns The three factors and the OEE.
 *
 * @example
 * computeOee({ durationSec: 400, downSec: 60, finishCount: 2, defectCount: 0, idealCycleSec: 80 }); // oee 0.4
 */
export function computeOee(fields: {
  readonly durationSec: number;
  readonly downSec: number;
  readonly finishCount: number;
  readonly defectCount: number;
  readonly idealCycleSec: number;
}): StationOee {
  const { durationSec, downSec, finishCount, defectCount, idealCycleSec } =
    fields;
  const availableSec = durationSec - downSec;
  const goodCount = finishCount - defectCount;

  return {
    availability: availableSec / durationSec,
    performance:
      availableSec === 0 ? null : (idealCycleSec * finishCount) / availableSec,
    quality: finishCount === 0 ? null : goodCount / finishCount,
    oee: (idealCycleSec * goodCount) / durationSec,
  };
}

/**
 * Finds the bottleneck: the station with the highest active fraction,
 * processing or under repair, the first in the plant on a tie (Roser,
 * Nakano and Tanaka 2001; RN-SIM-020). It compares seconds, not ratios: a
 * sum of two rounded ratios can break a tie that the seconds keep.
 *
 * @param stations - The stations, in document order, with their seconds
 *   processing or under repair.
 * @returns The id of the bottleneck, or `null` without stations.
 *
 * @example
 * findBottleneck([{ elementId: 'm1', activeSec: 300 }]); // 'm1'
 */
export function findBottleneck(
  stations: readonly {
    readonly elementId: string;
    readonly activeSec: number;
  }[],
): string | null {
  let bottleneckId: string | null = null;
  let highestSec = -Infinity;

  for (const { elementId, activeSec } of stations) {
    if (activeSec > highestSec) {
      bottleneckId = elementId;
      highestSec = activeSec;
    }
  }

  return bottleneckId;
}
