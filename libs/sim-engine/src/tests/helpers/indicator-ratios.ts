import type { ReplicationIndicators } from '../../replication/replication-result.js';

/**
 * How many times a station processed each part that left the line, at a
 * sink or a scrap: its finishes over the parts that left.
 *
 * @param indicators - The indicators of a replication.
 * @param stationId - The station.
 * @returns The passes per part that left.
 * @throws {Error} When the indicators have no such station.
 *
 * @example
 * const passes = passesPerLeftPart(result.indicators, 'm1');
 */
export function passesPerLeftPart(
  indicators: ReplicationIndicators,
  stationId: string,
): number {
  const station = indicators.stations.find(
    ({ elementId }) => elementId === stationId,
  );

  if (station === undefined) {
    throw new Error(`The indicators have no station ${stationId}.`);
  }

  return station.finishCount / (indicators.exitCount + indicators.scrapCount);
}

/**
 * The share of the parts that left the line that left at a scrap.
 *
 * @param indicators - The indicators of a replication.
 * @returns The share, from 0 to 1.
 *
 * @example
 * const share = scrapShare(result.indicators);
 */
export function scrapShare(indicators: ReplicationIndicators): number {
  return indicators.scrapCount / (indicators.exitCount + indicators.scrapCount);
}
