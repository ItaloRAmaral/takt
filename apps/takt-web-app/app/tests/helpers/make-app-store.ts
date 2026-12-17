import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import type { Plant } from '@takt/plant-schema';
import type { Locale } from '../../i18n/locale.js';
import { loadDemoPlant } from '../../plant/load-demo-plant.js';
import { createAppStore, type AppStore } from '../../store/app-store.js';

const DEMO_PLANT = loadDemoPlant(demoLine);

/**
 * Makes a new app store with the demo plant in Portuguese, so each test owns
 * its store.
 *
 * @param initial - The plant or the language to use instead.
 * @returns A new store.
 */
export function makeAppStore(
  initial: Partial<{ plant: Plant; locale: Locale }> = {},
): AppStore {
  return createAppStore({ plant: DEMO_PLANT, locale: 'pt-BR', ...initial });
}
