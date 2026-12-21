import type { AppStore } from '../store/app-store.js';
import { storeLocale, type Locale, type LocaleStorage } from './locale.js';

/**
 * Switches the interface language and keeps the choice for the next visits.
 *
 * @param store - The app store.
 * @param storage - The browser storage, or `null` when it is blocked.
 * @param locale - The chosen language.
 */
export function chooseLocale(
  store: AppStore,
  storage: LocaleStorage | null,
  locale: Locale,
): void {
  store.getState().localeChosen(locale);
  storeLocale(storage, locale);
}
