import {
  PLANT_LIMITS,
  type Connection,
  type Plant,
  type PlantElement,
} from '@takt/plant-schema';
import {
  makeBuffer,
  makeFixedStation,
  makePlant,
  makeScenario,
  makeSink,
  makeSource,
} from './make-plant.js';

const GRID_COLS = PLANT_LIMITS.gridCells;

/**
 * A serial line built to hold the most parts: a source with exponential
 * arrivals every 1 s and a queue of 10,000, then `stationCount` stations of
 * fixed 1 s cycles, each after a buffer of capacity 1, the last with a fixed
 * 600 s cycle, and a sink. The last station blocks the whole line, so the
 * source queue keeps one part per arrival until it is full. Its only scenario
 * is an 8 h shift with 5 replications, so `makeChainPlant(249)` has the 500
 * elements of the plant schema limit.
 *
 * @param stationCount - The number of stations, at least 1.
 * @returns The plant.
 *
 * @example
 * const plant = makeChainPlant(249);
 */
export function makeChainPlant(stationCount: number): Plant {
  const chain: PlantElement[] = [
    makeSource({
      params: {
        interarrival: { dist: 'exponential', meanSec: 1 },
        queueCapacity: 10_000,
      },
    }),
  ];

  for (let k = 1; k <= stationCount; k++) {
    chain.push(
      makeBuffer({ id: `b${String(k)}`, params: { capacity: 1 } }),
      makeFixedStation({
        id: `m${String(k)}`,
        cycleSec: k === stationCount ? 600 : 1,
      }),
    );
  }

  chain.push(makeSink());

  const elements = chain.map((element, i): PlantElement => ({
    ...element,
    pos: [i % GRID_COLS, Math.floor(i / GRID_COLS)],
  }));
  const connections: Connection[] = [];
  let previous: PlantElement | undefined;

  for (const element of elements) {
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

  return makePlant({
    grid: { cols: GRID_COLS, rows: Math.ceil(elements.length / GRID_COLS) },
    elements,
    connections,
    scenarios: [makeScenario({ replicationCount: 5 })],
  });
}
