import { useTranslations } from 'use-intl';
import { useAppStore, useAppStoreApi } from '../store/app-store-context.js';
import { chooseLocale } from './choose-locale.js';
import { isLocale, type Locale, type LocaleStorage } from './locale.js';

const LANGUAGE_NAMES: Readonly<Record<Locale, string>> = {
  'pt-BR': 'Português',
  en: 'English',
};

/** Lets the user switch the interface language; each name is in its own language. */
export function LanguageSelect({ storage }: { storage: LocaleStorage | null }) {
  const t = useTranslations('language');
  const store = useAppStoreApi();
  const locale = useAppStore((state) => state.locale);

  return (
    <label>
      {t('label')}{' '}
      <select
        value={locale}
        onChange={(event) => {
          const chosen = event.target.value;

          if (isLocale(chosen)) {
            chooseLocale(store, storage, chosen);
          }
        }}
      >
        {Object.entries(LANGUAGE_NAMES).map(([value, name]) => (
          <option key={value} value={value} lang={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
