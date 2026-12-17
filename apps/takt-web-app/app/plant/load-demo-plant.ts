import { validatePlant, type Plant } from '@takt/plant-schema';

/**
 * Validates the demo plant the app ships with. An invalid demo plant is a
 * defect of the package, not an error the user can fix.
 *
 * @param json - The parsed demo plant document.
 * @returns The validated plant.
 * @throws {Error} When the document is invalid; the issues are its `cause`.
 */
export function loadDemoPlant(json: unknown): Plant {
  const validation = validatePlant(json);

  if (!validation.valid) {
    const codes = validation.issues.map((issue) => issue.code).join(', ');

    throw new Error(`Invalid demo plant: ${codes}`, {
      cause: validation.issues,
    });
  }

  return validation.plant;
}
