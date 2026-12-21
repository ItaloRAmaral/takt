import { makeAppStore } from './make-app-store.js';

describe('makeAppStore', () => {
  it('makes a store with the demo plant in Portuguese', () => {
    const store = makeAppStore();

    expect(store.getState()).toMatchObject({
      plant: { id: 'demo_line' },
      locale: 'pt-BR',
    });
  });

  it('takes the language it is given', () => {
    const store = makeAppStore({ locale: 'en' });

    expect(store.getState().locale).toBe('en');
  });
});
