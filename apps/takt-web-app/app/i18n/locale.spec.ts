import { makeLocaleStorage } from '../tests/helpers/make-locale-storage.js';
import {
  LOCALE_STORAGE_KEY,
  detectInitialLocale,
  initialLocale,
  openLocaleStorage,
  storeLocale,
} from './locale.js';

describe('locale', () => {
  it.each([{ languages: ['pt-BR'] }, { languages: ['pt-PT'] }])(
    'RN-I18-001: opens in Portuguese for a Portuguese browser ($languages)',
    ({ languages }) => {
      const locale = detectInitialLocale(languages);

      expect(locale).toBe('pt-BR');
    },
  );

  it.each([{ languages: ['en-US'] }, { languages: ['EN-gb'] }])(
    'RN-I18-001: opens in English for an English browser ($languages)',
    ({ languages }) => {
      const locale = detectInitialLocale(languages);

      expect(locale).toBe('en');
    },
  );

  it.each([{ languages: ['es'] }, { languages: [] }])(
    'RN-I18-001: opens in Portuguese for any other browser language ($languages)',
    ({ languages }) => {
      const locale = detectInitialLocale(languages);

      expect(locale).toBe('pt-BR');
    },
  );

  it('RN-I18-001: takes the first supported language in the browser order', () => {
    const languages = ['es', 'en-GB', 'pt'];

    const locale = detectInitialLocale(languages);

    expect(locale).toBe('en');
  });

  it('RN-I18-001: opens in the browser language when nothing is stored', () => {
    const storage = makeLocaleStorage();

    const locale = initialLocale(['en'], storage);

    expect(locale).toBe('en');
  });

  it('RN-I18-001: the stored choice wins over the browser language', () => {
    const storage = makeLocaleStorage({ [LOCALE_STORAGE_KEY]: 'en' });

    const locale = initialLocale(['pt-BR'], storage);

    expect(locale).toBe('en');
  });

  it.each([{ stored: 'fr' }, { stored: '' }, { stored: '{"a":1}' }])(
    'RN-I18-001: ignores the stored value $stored, which is not a language',
    ({ stored }) => {
      const storage = makeLocaleStorage({ [LOCALE_STORAGE_KEY]: stored });

      const locale = initialLocale(['en'], storage);

      expect(locale).toBe('en');
    },
  );

  it('RN-I18-001: stores the chosen language', () => {
    const storage = makeLocaleStorage();

    storeLocale(storage, 'en');

    expect(storage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
  });

  it('UC-I18-001: opens the storage the browser gives', () => {
    const storage = makeLocaleStorage();

    const opened = openLocaleStorage(() => storage);

    expect(opened).toBe(storage);
  });

  it('UC-I18-001: a blocked storage opens as no storage', () => {
    const getStorage = () => {
      throw new Error('denied');
    };

    const opened = openLocaleStorage(getStorage);

    expect(opened).toBeNull();
  });

  it('UC-I18-001: with no storage, opens in the browser language', () => {
    const languages = ['en'];

    const locale = initialLocale(languages, null);

    expect(locale).toBe('en');
  });

  it('UC-I18-001: a storage that refuses to read opens in the browser language', () => {
    const storage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => undefined,
    };

    const locale = initialLocale(['en'], storage);

    expect(locale).toBe('en');
  });

  it('UC-I18-001: a storage that refuses to write keeps the page working', () => {
    const setItem = vi.fn(() => {
      throw new Error('denied');
    });

    storeLocale({ getItem: () => null, setItem }, 'en');

    expect(setItem).toHaveBeenCalledWith(LOCALE_STORAGE_KEY, 'en');
  });
});
