import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { isActivityShape, isHabitsShape } from '@/data/saved-habits';
import { createSafeStore, isPlainObject } from '@/lib/safe-store';

export const StorageKeys = {
  preferences: 'thryve:preferences:v1',
  habits: 'thryve:habits:v1',
  account: 'thryve:account:v1',
  /** Placeholder activity (stands in for phone step data). Stays on this phone. */
  activity: 'thryve:activity:v1',
} as const;

/**
 * Small JSON helpers over AsyncStorage. Everything a guest does lives here, on the phone.
 * The rules that keep saved data safe are in `safe-store.ts`.
 */
const store = createSafeStore(AsyncStorage, {
  checks: {
    [StorageKeys.preferences]: isPlainObject,
    [StorageKeys.habits]: isHabitsShape,
    [StorageKeys.account]: isPlainObject,
    [StorageKeys.activity]: isActivityShape,
  },
});

export const { loadSaved, loadJson, saveJson, startFresh, failedKeys, subscribe } = store;

/** The keys that couldn't be opened, with the reason. Rerenders when that changes. */
export const useFailedKeys = () => useSyncExternalStore(subscribe, failedKeys, failedKeys);
