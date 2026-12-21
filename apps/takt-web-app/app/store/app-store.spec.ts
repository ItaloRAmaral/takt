import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { loadDemoPlant } from '../plant/load-demo-plant.js';
import { DEMO_RUN_RESULT } from '../tests/helpers/demo-run-result.js';
import { makeAppStore } from '../tests/helpers/make-app-store.js';
import { createAppStore } from './app-store.js';

describe('app store', () => {
  it('starts idle with the given plant and language', () => {
    const plant = loadDemoPlant(demoLine);

    const store = createAppStore({ plant, locale: 'en' });

    expect(store.getState()).toMatchObject({
      plant,
      locale: 'en',
      run: { status: 'idle' },
    });
  });

  it('runStarted marks the run as running', () => {
    const store = makeAppStore();

    store.getState().runStarted();

    expect(store.getState().run).toEqual({ status: 'running' });
  });

  it('runFinished keeps the result', () => {
    const store = makeAppStore();
    store.getState().runStarted();

    store.getState().runFinished(DEMO_RUN_RESULT);

    expect(store.getState().run).toEqual({
      status: 'done',
      result: DEMO_RUN_RESULT,
    });
  });

  it('runFailed marks the run as failed', () => {
    const store = makeAppStore();
    store.getState().runStarted();

    store.getState().runFailed();

    expect(store.getState().run).toEqual({ status: 'failed' });
  });

  it('UC-I18-001: choosing a language keeps the run', () => {
    const store = makeAppStore();
    store.getState().runFinished(DEMO_RUN_RESULT);

    store.getState().localeChosen('en');

    expect(store.getState()).toMatchObject({
      locale: 'en',
      run: { status: 'done', result: DEMO_RUN_RESULT },
    });
  });
});
