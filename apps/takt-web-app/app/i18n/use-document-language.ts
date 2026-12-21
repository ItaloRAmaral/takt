import { useEffect } from 'react';
import type { Locale } from './locale.js';

/**
 * Keeps the `lang` of the document in step with the interface language, so
 * screen readers and the browser read the page in that language.
 *
 * @param locale - The interface language.
 */
export function useDocumentLanguage(locale: Locale): void {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
}
