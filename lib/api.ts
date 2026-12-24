// lib/api.ts
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// EXPO_PUBLIC_API_URL is read at build time, so it can point at a local dev
// tunnel (`expo start --tunnel`) for local runs and the deployed Vercel URL
// for production builds. See .env.example.
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://fruit-pack-api.vercel.app/';

const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the current auth token fresh on every request instead of relying on
// each screen to manually set api.defaults.headers.common — that pattern
// never got cleared on logout, so a stale token could survive into the next
// session on the same device. Reading from SecureStore here means logging
// out (which deletes the stored token) takes effect immediately.
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// --- Silent token refresh ----------------------------------------------------
// Access tokens last 30 minutes. When a request comes back 401 we trade the
// stored refresh token for a new access token and retry once, so drivers aren't
// logged out mid-delivery and the background location task keeps working.
// Concurrent 401s share a single refresh call.
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await SecureStore.getItemAsync('refresh_token');
  if (!refreshToken) return null;
  try {
    // Plain axios, not `api`, so this call skips the interceptors below.
    const res = await axios.post(
      `${API_URL.replace(/\/+$/, '')}/auth/refresh`,
      { refresh_token: refreshToken },
      { timeout: 20000 }
    );
    const token: string | undefined = res.data?.access_token;
    if (!token) return null;
    await SecureStore.setItemAsync('token', token);
    return token;
  } catch (err: any) {
    // Only a definite rejection means the session is over. A network blip
    // shouldn't log anyone out; the next request will try again.
    if (err?.response?.status === 401) {
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('refresh_token');
    }
    return null;
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url: string = original?.url ?? '';
    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      url.includes('/auth/token') ||
      url.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }
    original._retried = true;
    refreshing = refreshing ?? refreshAccessToken().finally(() => { refreshing = null; });
    const token = await refreshing;
    if (!token) return Promise.reject(error);
    original.headers.set('Authorization', `Bearer ${token}`);
    return api(original);
  }
);

export default api;

