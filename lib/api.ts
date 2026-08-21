// lib/api.ts
import axios from 'axios';

// EXPO_PUBLIC_API_URL is read at build time, so it can point at a local dev
// tunnel (`expo start --tunnel`) for local runs and the deployed Vercel URL
// for production builds. See .env.example.
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://fruit-pack-api.vercel.app/';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default api;

