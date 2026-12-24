// Keeps the driver's position flowing to the API while they have an order out
// for delivery, including when the app is in the background (e.g. the driver
// is in Google Maps navigating). Background mode needs a native build with the
// expo-location plugin configured (see app.json); in Expo Go, or if the user
// declines "always" permission, it falls back to sharing only while the app is
// open.
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as SecureStore from 'expo-secure-store';
import api from './api';
import { IS_EXPO_GO } from './maps';

const TASK_NAME = 'fruitpack-driver-location';
const DRIVER_KEY = 'tracking_driver_id';
const IS_WEB = Platform.OS === 'web';

const UPDATE_OPTIONS = {
  accuracy: Location.Accuracy.Balanced,
  timeInterval: 15000, // at most every 15s...
  distanceInterval: 25, // ...or after moving 25m
};

async function postLocation(driverId: string | number, latitude: number, longitude: number) {
  try {
    // The api client attaches the stored token itself, so this also works in
    // the headless background task.
    await api.post(`/drivers/driver/${driverId}/location`, { latitude, longitude });
  } catch {
    // Best effort: the next update will try again.
  }
}

// Must be defined at module scope so the OS can wake it with the app closed.
if (!IS_WEB) {
  TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
    if (error) return;
    const locations = (data as { locations?: Location.LocationObject[] } | undefined)?.locations;
    const last = locations?.[locations.length - 1];
    if (!last) return;
    const driverId = await SecureStore.getItemAsync(DRIVER_KEY);
    if (!driverId) return;
    await postLocation(driverId, last.coords.latitude, last.coords.longitude);
  });
}

let foregroundSub: Location.LocationSubscription | null = null;

async function startForeground(driverId: string | number) {
  if (foregroundSub) return;
  foregroundSub = await Location.watchPositionAsync(UPDATE_OPTIONS, (loc) => {
    postLocation(driverId, loc.coords.latitude, loc.coords.longitude);
  });
}

export type SharingResult = { ok: boolean; background: boolean; reason?: string };

export async function startLocationSharing(driverId: string | number): Promise<SharingResult> {
  if (IS_WEB) return { ok: false, background: false, reason: 'unsupported' };

  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return { ok: false, background: false, reason: 'permission' };

  await SecureStore.setItemAsync(DRIVER_KEY, String(driverId));

  // Send one position straight away so the customer isn't waiting for movement.
  try {
    const here = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    await postLocation(driverId, here.coords.latitude, here.coords.longitude);
  } catch {
    // Fine; the watcher below will report once a fix is available.
  }

  if (!IS_EXPO_GO) {
    try {
      const bg = await Location.requestBackgroundPermissionsAsync();
      if (bg.status === 'granted') {
        if (!(await Location.hasStartedLocationUpdatesAsync(TASK_NAME))) {
          await Location.startLocationUpdatesAsync(TASK_NAME, {
            ...UPDATE_OPTIONS,
            pausesUpdatesAutomatically: false,
            showsBackgroundLocationIndicator: true,
            foregroundService: {
              notificationTitle: 'Fruit-Pack delivery in progress',
              notificationBody: 'Sharing your location with the customer.',
            },
          });
        }
        return { ok: true, background: true };
      }
    } catch (err) {
      console.warn('Background location unavailable, sharing while app is open:', err);
    }
  }

  await startForeground(driverId);
  return { ok: true, background: false };
}

export async function stopLocationSharing() {
  if (IS_WEB) return;
  try {
    foregroundSub?.remove();
    foregroundSub = null;
    if (await TaskManager.isTaskRegisteredAsync(TASK_NAME)) {
      if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) {
        await Location.stopLocationUpdatesAsync(TASK_NAME);
      }
    }
    await SecureStore.deleteItemAsync(DRIVER_KEY);
  } catch (err) {
    console.warn('Failed to stop location sharing:', err);
  }
}

/** Share while the driver has any order out for delivery; stop otherwise. */
export async function syncLocationSharing(driverId: string | number): Promise<SharingResult | null> {
  try {
    const res = await api.get(`/orders/driver/${driverId}/orders`); // shipped orders only
    if (Array.isArray(res.data) && res.data.length > 0) {
      return await startLocationSharing(driverId);
    }
    await stopLocationSharing();
  } catch (err) {
    console.warn('Could not sync location sharing:', err);
  }
  return null;
}
