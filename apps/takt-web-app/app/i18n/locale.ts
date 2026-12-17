/** A language the interface is available in. */
export type Locale = 'pt-BR' | 'en';

/** The key the chosen language is kept under in the browser storage. */
export const LOCALE_STORAGE_KEY = 'takt.locale';

const DEFAULT_LOCALE: Locale = 'pt-BR';

/** The part of the browser storage that keeps the chosen language. */
export interface LocaleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Picks the interface language from the browser languages: the first one
 * that is Portuguese or English, in any regional variant, else Portuguese.
 *
 * @param languages - The browser languages as BCP 47 tags, in preference order.
 * @returns The interface language.
 */
export function detectInitialLocale(languages: readonly string[]): Locale {
  const supported = languages
    .map(localeOfLanguageTag)
    .find((locale) => locale !== null);

  return supported ?? DEFAULT_LOCALE;
}

/**
 * Opens the browser storage, which the browser may refuse to give.
 *
 * @param getStorage - Returns the storage; it may throw when storage is blocked.
 * @returns The storage, or `null` when it is blocked.
 */
export function openLocaleStorage(
  getStorage: () => LocaleStorage,
): LocaleStorage | null {
  try {
    return getStorage();
  } catch {
    return null;
  }
}

/**
 * Picks the language the interface opens in: the stored choice, else the
 * browser language.
 *
 * @param languages - The browser languages as BCP 47 tags, in preference order.
 * @param storage - The browser storage, or `null` when it is blocked.
 * @returns The interface language.
 */
export function initialLocale(
  languages: readonly string[],
  storage: LocaleStorage | null,
): Locale {
  return readStoredLocale(storage) ?? detectInitialLocale(languages);
}

/**
 * Keeps the chosen language for the next visits. When the storage is blocked
 * or refuses to write, the choice lasts until the page closes.
 *
 * @param storage - The browser storage, or `null` when it is blocked.
 * @param locale - The chosen language.
 */
export function storeLocale(
  storage: LocaleStorage | null,
  locale: Locale,
): void {
  try {
    storage?.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // The choice lasts until the page closes (UC-I18-001, 4a).
  }
}

function readStoredLocale(storage: LocaleStorage | null): Locale | null {
  try {
    const stored = storage?.getItem(LOCALE_STORAGE_KEY) ?? null;

    return isLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

/**
 * Tells whether a value is a language the interface is available in.
 *
 * @param value - The value to check.
 * @returns Whether it is a `Locale`.
 */
export function isLocale(value: string | null): value is Locale {
  return value === 'pt-BR' || value === 'en';
}

function localeOfLanguageTag(tag: string): Locale | null {
  const [language] = tag.toLowerCase().split('-');

  if (language === 'pt') {
    return 'pt-BR';
  }

  if (language === 'en') {
    return 'en';
  }

  return null;
}
