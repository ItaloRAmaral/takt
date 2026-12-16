import {
  PLANT_LIMITS,
  type Connection,
  type Plant,
  type PlantElement,
} from '@takt/plant-schema';
import {
  makeFixedSource,
  makeFixedStation,
  makePlant,
  makeScenario,
  makeSink,
} from './make-plant.js';

/**
 * A plant built to hold one part per arrival: `lineCount` lines of a source
 * with fixed arrivals every 1 s and a queue of 10,000, a station with a
 * fixed cycle of one year and a sink. The station takes the first part and
 * never finishes it, so each arrival is one event and one part held until the
 * queue is full. Each line takes one row of the grid. Its only scenario is an
 * 8 h shift with 5 replications.
 *
 * @param lineCount - The number of lines.
 * @returns The plant.
 *
 * @example
 * const plant = makeHoldPlant(50);
 */
export function makeHoldPlant(lineCount: number): Plant {
  const elements: PlantElement[] = [];
  const connections: Connection[] = [];

  for (let line = 1; line <= lineCount; line++) {
    const prefix = `l${String(line)}`;
    const lineElements: PlantElement[] = [
      makeFixedSource({
        id: `${prefix}_src`,
        intervalSec: 1,
        queueCapacity: PLANT_LIMITS.capacity,
      }),
      makeFixedStation({ id: `${prefix}_m1`, cycleSec: PLANT_LIMITS.timeSec }),
      makeSink({ id: `${prefix}_snk` }),
    ];

    let previous: PlantElement | undefined;

    for (const [col, element] of lineElements.entries()) {
      elements.push({ ...element, pos: [col, line - 1] });

      if (previous !== undefined) {
        connections.push({
          id: `c${String(connections.length + 1)}`,
          from: previous.id,
          to: element.id,
          kind: 'direct',
        });
      }

      previous = element;
    }
  }

  return makePlant({
    grid: { cols: 3, rows: lineCount },
    elements,
    connections,
    scenarios: [makeScenario({ replicationCount: 5 })],
  });
}
