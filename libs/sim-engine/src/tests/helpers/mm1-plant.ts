import type { Plant, Scenario } from '@takt/plant-schema';
import {
  makeLinePlant,
  makeScenario,
  makeSink,
  makeSource,
  makeStation,
} from './make-plant.js';
import { requireValidPlant } from './require-valid-plant.js';

/**
 * The M/M/1 queue of RN-SIM-009 as a plant: exponential arrivals every 75 s
 * into an unbounded queue and an exponential service of 60 s, so ρ = 0.8 and
 * the line holds L = 4 parts on average. By default its scenario is a steady
 * state of 510,000 s with a warm-up of 500 min and 10 replications.
 *
 * @param changes - Scenario fields to replace, and the duration in seconds.
 * @returns The validated plant.
 *
 * @example
 * const plant = makeMm1Plant({ warmupMin: 100 });
 */
export function makeMm1Plant(
  changes: Partial<Scenario> & { readonly durationSec?: number } = {},
): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'exponential', meanSec: 75 },
            queueCapacity: 10_000,
          },
        }),
        makeStation({
          params: {
            cycle: { dist: 'exponential', meanSec: 60 },
            idealCycleSec: 60,
            defectRate: 0,
            failure: null,
          },
        }),
        makeSink(),
      ],
      makeScenario({
        mode: 'steadyState',
        durationSec: 510_000,
        warmupMin: 500,
        replicationCount: 10,
        ...changes,
      }),
    ),
  );
}
