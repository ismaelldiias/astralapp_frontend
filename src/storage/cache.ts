import AsyncStorage from '@react-native-async-storage/async-storage';

export async function salvarCache<T>(key: string, data: T) {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export async function lerCache<T>(key: string): Promise<T | null> {
  const json = await AsyncStorage.getItem(key);
  return json ? (JSON.parse(json) as T) : null;
}

export async function removerCache(key: string) {
  await AsyncStorage.removeItem(key);
}
