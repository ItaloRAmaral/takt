import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import type { AppState, AppStore } from './app-store.js';

/** Hands the app store to the component tree. */
export const AppStoreContext = createContext<AppStore | null>(null);

/**
 * Returns the app store, for the actions that need it whole.
 *
 * @returns The store of the nearest `AppProviders`.
 * @throws {Error} When called outside `AppProviders`, a defect of the app.
 */
export function useAppStoreApi(): AppStore {
  const store = useContext(AppStoreContext);

  if (store === null) {
    throw new Error('useAppStoreApi must be called inside AppProviders');
  }

  return store;
}

/**
 * Reads a slice of the app state and re-renders when it changes.
 *
 * @param selector - Picks the slice from the state.
 * @returns The slice.
 */
export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useStore(useAppStoreApi(), selector);
}
