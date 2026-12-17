import type { Plant } from '@takt/plant-schema';
import {
  initialLocale,
  openLocaleStorage,
  type Locale,
  type LocaleStorage,
} from './i18n/locale.js';
import { loadDemoPlant } from './plant/load-demo-plant.js';

/** What the app needs before its first render. */
export interface AppData {
  readonly locale: Locale;
  readonly plant: Plant;
  readonly storage: LocaleStorage | null;
}

/**
 * Opens the browser storage, picks the language the app opens in and
 * validates the demo plant.
 *
 * @param languages - The browser languages as BCP 47 tags, in preference order.
 * @param getStorage - Returns the browser storage; it may throw when storage is blocked.
 * @param demoJson - The parsed demo plant document.
 * @returns The language, the plant and the storage, `null` when blocked.
 * @throws {Error} When the demo plant is invalid, a defect of the package.
 */
export function loadAppData(
  languages: readonly string[],
  getStorage: () => LocaleStorage,
  demoJson: unknown,
): AppData {
  const storage = openLocaleStorage(getStorage);

  return {
    locale: initialLocale(languages, storage),
    plant: loadDemoPlant(demoJson),
    storage,
  };
}
