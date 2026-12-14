import type { Plant } from '@takt/plant-schema';
import type { SavedStructure } from '../replication/saved-state.js';

/**
 * The structure of a plant, which a saved state must share to continue
 * (RN-SIM-007): the id and type of each element and the ends of each
 * connection, in document order, since the order of the connections breaks
 * ties between inputs (RN-SIM-018).
 *
 * @param plant - The plant.
 * @returns Its structure.
 *
 * @example
 * const structure = describeStructure(plant);
 */
export function describeStructure(plant: Plant): SavedStructure {
  return {
    elements: plant.elements.map(({ id, type }) => ({ id, type })),
    connections: plant.connections.map(({ from, to }) => ({ from, to })),
  };
}
