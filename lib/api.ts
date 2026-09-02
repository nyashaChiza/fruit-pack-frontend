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

export default api;

