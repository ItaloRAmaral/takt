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
 * state of 510,000 s with a warm-up of 500 min and 10 replications. A source
 * queue of K − 1 makes it the M/M/1/K queue, of K parts at most.
 *
 * @param changes - Scenario fields to replace, and the duration in seconds.
 * @param queueCapacity - The capacity of the source queue; 10,000, which the
 *   M/M/1 with ρ = 0.8 practically never fills, by default.
 * @returns The validated plant.
 *
 * @example
 * const plant = makeMm1Plant({ warmupMin: 100 });
 */
export function makeMm1Plant(
  changes: Partial<Scenario> & { readonly durationSec?: number } = {},
  queueCapacity = 10_000,
): Plant {
  return requireValidPlant(
    makeLinePlant(
      [
        makeSource({
          params: {
            interarrival: { dist: 'exponential', meanSec: 75 },
            queueCapacity,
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
