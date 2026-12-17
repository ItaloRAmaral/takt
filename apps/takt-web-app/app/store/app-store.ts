import type { Plant } from '@takt/plant-schema';
import type { RunResult } from '@takt/sim-engine';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Locale } from '../i18n/locale.js';

/** Where the run of the scenario is. */
export type RunState =
  | { readonly status: 'idle' }
  | { readonly status: 'running' }
  | { readonly status: 'done'; readonly result: RunResult }
  | { readonly status: 'failed' };

/** What the app keeps between renders: the plant, the language and the run. */
export interface AppState {
  readonly plant: Plant;
  readonly locale: Locale;
  readonly run: RunState;
  readonly localeChosen: (locale: Locale) => void;
  readonly runStarted: () => void;
  readonly runFinished: (result: RunResult) => void;
  readonly runFailed: () => void;
}

/** The app store. */
export type AppStore = StoreApi<AppState>;

/**
 * Creates the app store, with no run yet.
 *
 * @param initial - The plant and the language the app opens with.
 * @returns A new store.
 */
export function createAppStore(initial: {
  plant: Plant;
  locale: Locale;
}): AppStore {
  return createStore<AppState>()((set) => ({
    plant: initial.plant,
    locale: initial.locale,
    run: { status: 'idle' },
    localeChosen: (locale) => {
      set({ locale });
    },
    runStarted: () => {
      set({ run: { status: 'running' } });
    },
    runFinished: (result) => {
      set({ run: { status: 'done', result } });
    },
    runFailed: () => {
      set({ run: { status: 'failed' } });
    },
  }));
}
