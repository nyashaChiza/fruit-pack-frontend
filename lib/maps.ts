import Constants, { ExecutionEnvironment } from 'expo-constants';

// OpenFreeMap's "liberty" style — free vector tiles, no API key or account
// required (unlike react-native-maps on Android, which is Google Maps-only
// and needs a billing-account-backed key). See https://openfreemap.org
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

// MapLibre ships its own native code, which Expo Go doesn't include. Load it
// only in dev/production builds so the rest of the app still runs in Expo Go;
// screens render a fallback when this is null.
export const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const MapLibre: typeof import('@maplibre/maplibre-react-native') | null = IS_EXPO_GO
  ? null
  : require('@maplibre/maplibre-react-native');
