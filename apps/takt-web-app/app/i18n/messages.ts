import en from './messages/en.json' with { type: 'json' };
import portuguese from './messages/pt-BR.json' with { type: 'json' };
import type { Locale } from './locale.js';

/** The interface texts, as ICU messages grouped by feature. */
export type Messages = typeof portuguese;

/** The interface texts of each language. */
export const MESSAGES: Readonly<Record<Locale, Messages>> = {
  'pt-BR': portuguese,
  en,
};
