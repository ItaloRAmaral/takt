import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { makeLocaleStorage } from '../tests/helpers/make-locale-storage.js';
import { chooseLocale } from './choose-locale.js';
import { LOCALE_STORAGE_KEY } from './locale.js';

describe('chooseLocale', () => {
  it('RN-I18-001: choosing a language changes it and stores it', () => {
    const store = makeAppStore();
    const storage = makeLocaleStorage();

    chooseLocale(store, storage, 'en');

    expect(store.getState().locale).toBe('en');
    expect(storage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
  });
});
