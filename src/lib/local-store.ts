import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small JSON helpers over AsyncStorage. Everything a guest does lives here, on the phone.
 * Failures are swallowed: losing a save should never crash the app.
 */
export async function loadJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function saveJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: the next change will try again.
  }
}

export const StorageKeys = {
  preferences: 'thryve:preferences:v1',
  habits: 'thryve:habits:v1',
  account: 'thryve:account:v1',
  /** Placeholder activity (stands in for phone step data). Stays on this phone. */
  activity: 'thryve:activity:v1',
} as const;
