import type { Connection, Plant, PlantElement } from '@takt/plant-schema';
import {
  makeBuffer,
  makePlant,
  makeScenario,
  makeSink,
  makeSource,
  makeStation,
} from './make-plant.js';

const STATIONS_PER_LINE = 4;

function makeLine(line: number): PlantElement[] {
  const prefix = `l${String(line)}`;
  const elements: PlantElement[] = [makeSource({ id: `${prefix}_src` })];

  for (let k = 1; k <= STATIONS_PER_LINE; k++) {
    elements.push(
      makeStation({
        id: `${prefix}_m${String(k)}`,
        params: {
          cycle: { dist: 'exponential', meanSec: 50 },
          idealCycleSec: 50,
          defectRate: 0,
          failure: null,
        },
      }),
      makeBuffer({ id: `${prefix}_b${String(k)}`, params: { capacity: 5 } }),
    );
  }

  elements.push(makeSink({ id: `${prefix}_snk` }));

  return elements;
}

/**
 * A wide plant for measuring the engine: `lineCount` parallel lines of 10
 * elements each, every line a source with exponential arrivals every 60 s,
 * four exponential stations of mean 50 s each followed by a buffer of
 * capacity 5, and a sink. Each line takes one row of the grid. Its only
 * scenario is an 8 h shift with 5 replications, so `makeWidePlant(50)` has the
 * 500 elements of the plant schema limit.
 *
 * @param lineCount - The number of lines.
 * @returns The plant.
 *
 * @example
 * const plant = makeWidePlant(50);
 */
export function makeWidePlant(lineCount: number): Plant {
  const elements: PlantElement[] = [];
  const connections: Connection[] = [];

  for (let line = 1; line <= lineCount; line++) {
    const lineElements = makeLine(line);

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
    grid: { cols: 10, rows: lineCount },
    elements,
    connections,
    scenarios: [makeScenario({ replicationCount: 5 })],
  });
}
