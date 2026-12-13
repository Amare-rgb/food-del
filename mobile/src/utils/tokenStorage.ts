import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ACCESS_TOKEN_KEY = 'fooddel.accessToken';
const REFRESH_TOKEN_KEY = 'fooddel.refreshToken';

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    const secureToken = await SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
    if (secureToken) return secureToken;

    const legacyToken = await AsyncStorage.getItem('token');
    if (!legacyToken || legacyToken.startsWith('local-token-')) return null;
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, legacyToken);
    await AsyncStorage.removeItem('token');
    return legacyToken;
  },
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  async clear(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      AsyncStorage.removeItem('token'),
    ]);
  },
};
