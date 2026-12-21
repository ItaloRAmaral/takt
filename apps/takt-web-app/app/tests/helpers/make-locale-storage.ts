import type { LocaleStorage } from '../../i18n/locale.js';

/**
 * Makes an in-memory browser storage, so a test never touches the real one.
 *
 * @param entries - What the storage holds at the start.
 * @returns The storage.
 */
export function makeLocaleStorage(
  entries: Readonly<Record<string, string>> = {},
): LocaleStorage {
  const stored = new Map(Object.entries(entries));

  return {
    getItem: (key) => stored.get(key) ?? null,
    setItem: (key, value) => {
      stored.set(key, value);
    },
  };
}
