import type { ElementType, Plant } from '@takt/plant-schema';
import type { FinalState } from '@takt/sim-engine';

/** How many parts an element holds. */
export interface PartCount {
  readonly elementId: string;
  readonly partCount: number;
}

const ELEMENTS_THAT_HOLD_PARTS: ReadonlySet<ElementType> = new Set([
  'production.source',
  'production.station',
  'production.buffer',
  'production.conveyor',
]);

/**
 * Counts the parts each element holds in a final state, for the elements that
 * hold parts (not the sink or the scrap), in plant order.
 *
 * @param plant - The plant that ran.
 * @param finalState - The line at the end of a replication.
 * @returns One count per element, zero included.
 */
export function finalPartCounts(
  plant: Plant,
  finalState: FinalState,
): readonly PartCount[] {
  return plant.elements
    .filter((element) => ELEMENTS_THAT_HOLD_PARTS.has(element.type))
    .map((element) => ({
      elementId: element.id,
      partCount: finalState.parts.filter(
        (part) => part.elementId === element.id,
      ).length,
    }));
}
