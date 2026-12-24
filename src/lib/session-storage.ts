import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Where Supabase keeps the signed-in session.
 *
 * On iOS and Android it goes in the device keychain / keystore via expo-secure-store.
 * SecureStore values are limited to about 2 KB and a session can be larger, so the value
 * is split into numbered chunks. On web (no SecureStore) it falls back to AsyncStorage.
 */
const CHUNK = 1800;

const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

async function removeChunks(key: string) {
  const count = Number((await SecureStore.getItemAsync(`${key}.n`)) ?? 0);
  await Promise.all(
    Array.from({ length: count }, (_, index) => SecureStore.deleteItemAsync(`${key}.${index}`))
  );
  await SecureStore.deleteItemAsync(`${key}.n`);
}

const secureChunkedStorage = {
  async getItem(name: string): Promise<string | null> {
    const key = safeKey(name);
    const count = Number((await SecureStore.getItemAsync(`${key}.n`)) ?? 0);
    if (!count) return null;
    const parts = await Promise.all(
      Array.from({ length: count }, (_, index) => SecureStore.getItemAsync(`${key}.${index}`))
    );
    return parts.some((part) => part === null) ? null : parts.join('');
  },
  async setItem(name: string, value: string): Promise<void> {
    const key = safeKey(name);
    await removeChunks(key);
    const parts = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g')) ?? [''];
    await Promise.all(parts.map((part, index) => SecureStore.setItemAsync(`${key}.${index}`, part)));
    await SecureStore.setItemAsync(`${key}.n`, String(parts.length));
  },
  async removeItem(name: string): Promise<void> {
    await removeChunks(safeKey(name));
  },
};

export const sessionStorage = Platform.OS === 'web' ? AsyncStorage : secureChunkedStorage;
