import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { LOCALE_STORAGE_KEY } from './i18n/locale.js';
import { loadAppData } from './load-app-data.js';
import { makeLocaleStorage } from './tests/helpers/make-locale-storage.js';

describe('loadAppData', () => {
  it('RN-I18-001: loads the stored language and the demo plant', () => {
    const storage = makeLocaleStorage({ [LOCALE_STORAGE_KEY]: 'en' });

    const data = loadAppData(['pt-BR'], () => storage, demoLine);

    expect(data).toMatchObject({
      locale: 'en',
      plant: { id: 'demo_line' },
      storage,
    });
  });

  it('UC-I18-001: a blocked storage loads the browser language with no storage', () => {
    const getStorage = () => {
      throw new Error('denied');
    };

    const data = loadAppData(['en'], getStorage, demoLine);

    expect(data).toMatchObject({ locale: 'en', storage: null });
  });
});
