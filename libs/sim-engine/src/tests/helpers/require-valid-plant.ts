import { validatePlant, type Plant } from '@takt/plant-schema';

/**
 * A plant document that a test expects to be valid, such as an example file
 * of the plant schema.
 *
 * @param document - The parsed document.
 * @returns The validated plant.
 * @throws {Error} When `validatePlant` refuses the document.
 *
 * @example
 * const plant = requireValidPlant(JSON.parse(text));
 */
export function requireValidPlant(document: unknown): Plant {
  const validation = validatePlant(document);

  if (!validation.valid) {
    throw new Error(
      `The plant is invalid: ${validation.issues.map(({ code }) => code).join(', ')}.`,
    );
  }

  return validation.plant;
}
