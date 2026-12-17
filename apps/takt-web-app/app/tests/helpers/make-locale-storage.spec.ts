import { makeLocaleStorage } from './make-locale-storage.js';

describe('makeLocaleStorage', () => {
  it('returns the entries it starts with', () => {
    const storage = makeLocaleStorage({ 'takt.locale': 'en' });

    const value = storage.getItem('takt.locale');

    expect(value).toBe('en');
  });

  it('returns null for a key it does not hold', () => {
    const storage = makeLocaleStorage();

    const value = storage.getItem('takt.locale');

    expect(value).toBeNull();
  });

  it('returns what was set', () => {
    const storage = makeLocaleStorage();

    storage.setItem('takt.locale', 'pt-BR');

    expect(storage.getItem('takt.locale')).toBe('pt-BR');
  });
});
