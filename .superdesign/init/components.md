# Shared UI components (Fruit-Pack mobile app)

Reusable React Native components in `lib/`.

### `lib/BottomNav.tsx`

```tsx
// lib/BottomNav.tsx
// Shared bottom navigation bar: a floating pill card with an expanding
// active-tab indicator. Presentational only — navigation targets and
// logout behavior are identical to the previous inline nav blocks.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { logout } from './auth';
import { colors, radius, shadows } from './theme';

type CustomerTab = 'home' | 'cart' | 'orders';

type Props = {
  variant?: 'customer' | 'driver';
  active?: CustomerTab | null;
};

export default function BottomNav({ variant = 'customer', active = null }: Props) {
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/screens/login');
  };

  const Item = ({
    icon,
    activeIcon,
    label,
    isActive,
    onPress,
    muted = false,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
    label: string;
    isActive?: boolean;
    onPress: () => void;
    muted?: boolean;
  }) => (
    <TouchableOpacity
      style={[styles.item, isActive && styles.itemActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={isActive ? activeIcon : icon}
        size={21}
        color={isActive ? colors.primaryDark : muted ? colors.lineStrong : colors.inkSoft}
      />
      {isActive && <Text style={styles.labelActive}>{label}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {variant === 'customer' ? (
          <>
            <Item
              icon="home-outline"
              activeIcon="home"
              label="Home"
              isActive={active === 'home'}
              onPress={() => router.push('/screens/home')}
            />
            <Item
              icon="cart-outline"
              activeIcon="cart"
              label="Cart"
              isActive={active === 'cart'}
              onPress={() => router.push('/screens/cart')}
            />
            <Item
              icon="receipt-outline"
              activeIcon="receipt"
              label="Orders"
              isActive={active === 'orders'}
              onPress={() => router.push('/screens/orders')}
            />
            <Item
              icon="log-out-outline"
              activeIcon="log-out"
              label="Logout"
              muted
              onPress={handleLogout}
            />
          </>
        ) : (
          <>
            <Item
              icon="home-outline"
              activeIcon="home"
              label="Home"
              isActive={active === 'home'}
              onPress={() => router.push('/driver/home')}
            />
            <Item
              icon="log-out-outline"
              activeIcon="log-out"
              label="Logout"
              muted
              onPress={handleLogout}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 8,
    ...shadows.raised,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    gap: 6,
  },
  itemActive: {
    backgroundColor: colors.primarySoft,
    flexGrow: 1,
  },
  labelActive: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
```

### `lib/EmptyState.tsx`

```tsx
// lib/EmptyState.tsx
// Shared icon + message empty state, used across list screens so a genuinely
// empty result reads as intentional instead of a blank/broken screen.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from './theme';

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
};

export default function EmptyState({ icon, title, message }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={30} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 4,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
  },
});
```

### `lib/Toast.tsx`

```tsx
// lib/Toast.tsx
// Lightweight in-app toast notification, replacing native Alert.alert for
// non-blocking feedback (errors, confirmations). Auto-dismisses, tap to
// dismiss early. No extra dependencies — built on RN's Animated API.
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows } from './theme';

type ToastType = 'success' | 'error' | 'info';

type ToastState = {
  visible: boolean;
  message: string;
  type: ToastType;
};

type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const ICONS: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

const TONES: Record<ToastType, { bg: string; fg: string }> = {
  success: { bg: colors.success, fg: '#fff' },
  error: { bg: colors.danger, fg: '#fff' },
  info: { bg: colors.ink, fg: '#fff' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '', type: 'info' });
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, { toValue: -100, duration: 220, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => setToast((t) => ({ ...t, visible: false })));
  }, [translateY, opacity]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ visible: true, message, type });
      translateY.setValue(-100);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start();
      timerRef.current = setTimeout(hide, 3200);
    },
    [translateY, opacity, hide]
  );

  const tone = TONES[toast.type];

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast.visible && (
        <SafeAreaView style={styles.wrapper} edges={['top']} pointerEvents="box-none">
          <Animated.View
            style={[styles.toast, { backgroundColor: tone.bg, transform: [{ translateY }], opacity }]}
          >
            <TouchableOpacity style={styles.content} activeOpacity={0.9} onPress={hide}>
              <Ionicons name={ICONS[toast.type]} size={20} color={tone.fg} />
              <Text style={[styles.message, { color: tone.fg }]} numberOfLines={3}>
                {toast.message}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </SafeAreaView>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    alignItems: 'center',
  },
  toast: {
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: radius.lg,
    width: '92%',
    maxWidth: 520,
    ...shadows.raised,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
```

### `lib/PasswordInput.tsx`

```tsx
import { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, type TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './theme';

// A password field with an eye button that toggles visibility. Takes the same
// props as TextInput; `style` is the screen's normal input style.
export default function PasswordInput({ style, ...props }: TextInputProps) {
  const [visible, setVisible] = useState(false);
  const { marginBottom } = StyleSheet.flatten(style) ?? {};

  return (
    <View style={[styles.wrap, { marginBottom }]}>
      <TextInput
        {...props}
        style={[style, styles.input]}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity
        style={styles.eye}
        onPress={() => setVisible((v) => !v)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
      >
        <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.inkSoft} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    justifyContent: 'center',
  },
  input: {
    paddingRight: 48,
    marginBottom: 0,
  },
  eye: {
    position: 'absolute',
    right: 12,
  },
});
```

### `lib/ProgressBar.tsx`

```tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from './theme';

export default function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (done / total) * 100)) : 0;
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: done }}>
      <View style={[styles.fill, { width: `${pct}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
});
```

### `lib/DeliveryRoute.tsx`

```tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import { MAP_STYLE_URL, MapLibre } from './maps';
import { colors, radius, shadows } from './theme';
import ProgressBar from './ProgressBar';
import { formatClock, formatKm, formatMinutes } from './eta';

const { Map, Camera, Marker } = MapLibre ?? ({} as NonNullable<typeof MapLibre>);

export type RouteStop = {
  kind: 'pickup' | 'dropoff';
  supplier_id: number | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  items: { name: string; quantity: number }[];
  distance_km?: number | null;
  eta_minutes?: number | null;
};

export type OrderRoute = {
  order_id: number;
  stage: 'unassigned' | 'pickup' | 'delivery' | 'delivered';
  stops: RouteStop[];
  progress_done?: number;
  progress_total?: number;
  eta_minutes_total?: number | null;
  eta_at?: string | null;
  eta_partial?: boolean;
};

type Props = {
  route: OrderRoute;
  myLocation: { latitude: number; longitude: number } | null;
  confirmingSupplierId: number | null;
  onNavigate: (stop: RouteStop) => void;
  onConfirmPickup: (stop: RouteStop) => void;
};

const isDone = (s: RouteStop) => s.status === 'picked_up' || s.status === 'delivered';

export default function DeliveryRoute({ route, myLocation, confirmingSupplierId, onNavigate, onConfirmPickup }: Props) {
  const stops = route.stops;
  const current = stops.find((s) => !isDone(s)) ?? null;
  const currentIndex = current ? stops.indexOf(current) : stops.length;
  const located = stops.filter((s) => s.latitude != null && s.longitude != null);

  const points: [number, number][] = located.map((s) => [s.longitude as number, s.latitude as number]);
  if (myLocation) points.push([myLocation.longitude, myLocation.latitude]);

  let bounds: LngLatBounds | null = null;
  if (points.length > 1) {
    const lngs = points.map((p) => p[0]);
    const lats = points.map((p) => p[1]);
    bounds = [
      Math.min(...lngs) - 0.01, Math.min(...lats) - 0.01,
      Math.max(...lngs) + 0.01, Math.max(...lats) + 0.01,
    ] as LngLatBounds;
  }

  const headline =
    route.stage === 'pickup' && current
      ? `Step ${currentIndex + 1} of ${stops.length}: collect from ${current.name}`
      : route.stage === 'delivery'
      ? `Step ${stops.length} of ${stops.length}: deliver to the customer`
      : 'Delivered';

  return (
    <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Your route</Text>
        <Text style={styles.headline}>{headline}</Text>
        <View style={{ marginTop: 10 }}>
          <ProgressBar done={route.progress_done ?? 0} total={route.progress_total ?? stops.length} />
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {route.progress_done ?? 0} of {route.progress_total ?? stops.length} stops done
            </Text>
            {route.eta_minutes_total != null && route.stage !== 'delivered' ? (
              <Text style={styles.progressText}>
                {route.eta_partial ? 'At least ' : ''}~{formatMinutes(route.eta_minutes_total)} to finish
                {formatClock(route.eta_at) ? ` · ${formatClock(route.eta_at)}` : ''}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {MapLibre && located.length > 0 ? (
        <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
          {bounds ? (
            <Camera bounds={bounds} padding={{ top: 40, right: 40, bottom: 40, left: 40 }} />
          ) : (
            <Camera center={points[0]} zoom={14} />
          )}
          {located.map((s) => (
            <Marker key={`${s.kind}-${s.supplier_id ?? 'drop'}`} lngLat={[s.longitude as number, s.latitude as number]} anchor="bottom">
              <Ionicons
                name={s.kind === 'pickup' ? 'storefront' : 'location'}
                size={s.kind === 'pickup' ? 28 : 34}
                color={isDone(s) ? colors.inkSoft : s.kind === 'pickup' ? colors.warning : colors.danger}
              />
            </Marker>
          ))}
          {myLocation && (
            <Marker lngLat={[myLocation.longitude, myLocation.latitude]} anchor="center">
              <Ionicons name="navigate-circle" size={28} color={colors.primary} />
            </Marker>
          )}
        </Map>
      ) : (
        <View style={styles.notice}>
          <Ionicons name="map-outline" size={14} color={colors.inkSoft} />
          <Text style={styles.noticeText}>
            {MapLibre
              ? 'No stop locations are set yet — follow the list below.'
              : "Map preview isn't available in Expo Go — use Navigate below."}
          </Text>
        </View>
      )}

      <View style={styles.list}>
        {stops.map((s, i) => {
          const done = isDone(s);
          const isCurrent = s === current;
          const noLocation = s.latitude == null || s.longitude == null;
          return (
            <View key={`${s.kind}-${s.supplier_id ?? 'drop'}`} style={[styles.stop, isCurrent && styles.stopCurrent]}>
              <View style={[styles.badge, done && { backgroundColor: colors.primary }]}>
                {done ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : (
                  <Text style={styles.badgeText}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stopTitle}>
                  {s.kind === 'pickup' ? `Pick up · ${s.name}` : `Deliver · ${s.name}`}
                </Text>
                {s.address ? <Text style={styles.stopMeta}>{s.address}</Text> : null}
                {!done && s.eta_minutes != null ? (
                  <Text style={[styles.stopMeta, { color: colors.primaryDark, fontWeight: '600' }]}>
                    {formatKm(s.distance_km)} · ~{formatMinutes(s.eta_minutes)} from your position
                  </Text>
                ) : null}
                {noLocation && !done ? (
                  <Text style={[styles.stopMeta, { color: colors.warning }]}>No map location set for this stop.</Text>
                ) : null}
                {s.kind === 'pickup' && s.items.length > 0 ? (
                  <Text style={styles.stopMeta}>
                    {s.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                  </Text>
                ) : null}

                {isCurrent && (
                  <View style={styles.actions}>
                    {!noLocation && (
                      <TouchableOpacity style={styles.navButton} activeOpacity={0.85} onPress={() => onNavigate(s)}>
                        <Ionicons name="navigate" size={16} color="#fff" />
                        <Text style={styles.navButtonText}>Navigate</Text>
                      </TouchableOpacity>
                    )}
                    {s.kind === 'pickup' && (
                      <TouchableOpacity
                        style={styles.confirmButton}
                        activeOpacity={0.85}
                        disabled={confirmingSupplierId === s.supplier_id}
                        onPress={() => onConfirmPickup(s)}
                      >
                        {confirmingSupplierId === s.supplier_id ? (
                          <ActivityIndicator size="small" color={colors.primaryDark} />
                        ) : (
                          <Text style={styles.confirmButtonText}>I've collected this</Text>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    marginBottom: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  header: { padding: 16, paddingBottom: 10 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  headline: { fontSize: 13, color: colors.primaryDark, fontWeight: '600', marginTop: 2 },
  map: { height: 240 },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, gap: 8, flexWrap: 'wrap' },
  progressText: { fontSize: 12, color: colors.inkSoft },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 8 },
  noticeText: { fontSize: 12, color: colors.inkSoft, flex: 1 },
  list: { padding: 12, gap: 8 },
  stop: {
    flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surfaceSoft,
  },
  stopCurrent: { borderColor: colors.primary, backgroundColor: colors.primaryFaint },
  badge: {
    width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.lineStrong,
  },
  badgeText: { fontSize: 12, fontWeight: '700', color: colors.inkMid },
  stopTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  stopMeta: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  navButton: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary,
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md,
  },
  navButtonText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  confirmButton: {
    minWidth: 140, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.md,
    borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface,
  },
  confirmButtonText: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
});
```

### `lib/LiveTracking.tsx`

```tsx
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import api from './api';
import { MAP_STYLE_URL, MapLibre } from './maps';
import { colors, radius, shadows } from './theme';
import ProgressBar from './ProgressBar';
import { formatClock, formatKm, formatMinutes } from './eta';

const { Map, Camera, Marker } = MapLibre ?? ({} as NonNullable<typeof MapLibre>);

type Tracking = {
  stage: 'unassigned' | 'pickup' | 'delivery' | 'delivered';
  driver: { name: string; latitude: number | null; longitude: number | null; last_seen: string | null } | null;
  destination_address: string | null;
  destination_latitude: number | null;
  destination_longitude: number | null;
  pickups: { supplier_id: number; name: string; status: string }[];
  progress_done?: number;
  progress_total?: number;
  eta_minutes?: number | null;
  eta_at?: string | null;
  eta_partial?: boolean;
  distance_km?: number | null;
};

const POLL_MS = 10000;

function kmBetween(a: [number, number], b: [number, number]) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function ago(iso: string | null) {
  if (!iso) return null;
  // The API sends UTC without a zone suffix on some databases.
  const t = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`).getTime();
  const mins = Math.round((Date.now() - t) / 60000);
  if (!Number.isFinite(mins)) return null;
  return mins <= 0 ? 'just now' : mins === 1 ? '1 min ago' : `${mins} min ago`;
}

export default function LiveTracking({ orderId }: { orderId: number | string }) {
  const [data, setData] = useState<Tracking | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${orderId}/tracking`);
      setData(res.data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [orderId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  if (!data && !failed) return null;
  if (!data || (data.stage !== 'pickup' && data.stage !== 'delivery')) return null;

  const driverPos: [number, number] | null =
    data.driver?.latitude != null && data.driver?.longitude != null
      ? [data.driver.longitude as number, data.driver.latitude as number]
      : null;
  const dest: [number, number] | null =
    data.destination_latitude != null && data.destination_longitude != null
      ? [data.destination_longitude, data.destination_latitude]
      : null;

  const pending = data.pickups.filter((p) => p.status !== 'picked_up');
  const status =
    data.stage === 'pickup'
      ? `${data.driver?.name ?? 'Your driver'} is collecting your items${pending.length ? ` from ${pending.map((p) => p.name).join(', ')}` : ''}.`
      : `${data.driver?.name ?? 'Your driver'} has your order and is on the way.`;

  const points = [driverPos, dest].filter(Boolean) as [number, number][];
  let bounds: LngLatBounds | null = null;
  if (points.length === 2) {
    bounds = [
      Math.min(points[0][0], points[1][0]) - 0.01, Math.min(points[0][1], points[1][1]) - 0.01,
      Math.max(points[0][0], points[1][0]) + 0.01, Math.max(points[0][1], points[1][1]) + 0.01,
    ] as LngLatBounds;
  }
  const km = data.distance_km ?? (data.stage === 'delivery' && driverPos && dest ? kmBetween(driverPos, dest) : null);
  const etaText = formatMinutes(data.eta_minutes);
  const etaClock = formatClock(data.eta_at);
  const seen = ago(data.driver?.last_seen ?? null);

  return (
    <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Live tracking</Text>
        {etaText ? (
          <View style={styles.etaBox}>
            <Text style={styles.etaLabel}>Estimated arrival</Text>
            <Text style={styles.etaValue}>
              {data.eta_partial ? 'Over ' : '~'}{etaText}{etaClock ? `  ·  ${etaClock}` : ''}
            </Text>
          </View>
        ) : null}
        <Text style={styles.status}>{status}</Text>
        {data.progress_total ? (
          <View style={{ marginTop: 10 }}>
            <ProgressBar done={data.progress_done ?? 0} total={data.progress_total} />
            <Text style={styles.meta}>{data.progress_done ?? 0} of {data.progress_total} steps done</Text>
          </View>
        ) : null}
        {km != null && <Text style={styles.meta}>About {formatKm(km)} away (straight line)</Text>}
        {data.stage === 'pickup' && data.pickups.length > 0 && (
          <View style={{ marginTop: 6 }}>
            {data.pickups.map((p) => (
              <View key={p.supplier_id} style={styles.pickupRow}>
                <Ionicons
                  name={p.status === 'picked_up' ? 'checkmark-circle' : 'ellipse-outline'}
                  size={16}
                  color={p.status === 'picked_up' ? colors.primary : colors.inkSoft}
                />
                <Text style={styles.meta}>{p.name}{p.status === 'picked_up' ? ' · collected' : ''}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {MapLibre && (driverPos || dest) ? (
        <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
          {bounds ? (
            <Camera bounds={bounds} padding={{ top: 40, right: 40, bottom: 40, left: 40 }} />
          ) : (
            <Camera center={(driverPos ?? dest) as [number, number]} zoom={14} />
          )}
          {dest && (
            <Marker lngLat={dest} anchor="bottom">
              <Ionicons name="home" size={30} color={colors.danger} />
            </Marker>
          )}
          {driverPos && (
            <Marker lngLat={driverPos} anchor="center">
              <Ionicons name="bicycle" size={30} color={colors.primary} />
            </Marker>
          )}
        </Map>
      ) : (
        <Text style={[styles.meta, { padding: 16 }]}>
          {driverPos || dest ? "Map preview isn't available in Expo Go." : "Waiting for your driver's location…"}
        </Text>
      )}
      {seen && <Text style={[styles.meta, { padding: 12, paddingTop: 8 }]}>Driver location updated {seen}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface, marginBottom: 14, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.line, ...shadows.card,
  },
  header: { padding: 16, paddingBottom: 10 },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  status: { fontSize: 14, color: colors.primaryDark, fontWeight: '600', marginTop: 4 },
  meta: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  etaBox: { marginTop: 8, padding: 12, borderRadius: radius.md, backgroundColor: colors.primaryFaint, borderWidth: 1, borderColor: colors.primarySoft },
  etaLabel: { fontSize: 12, color: colors.inkSoft, fontWeight: '600' },
  etaValue: { fontSize: 22, color: colors.primaryDark, fontWeight: '800', marginTop: 2 },
  pickupRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  map: { height: 240 },
});
```

### `lib/eta.ts`

```ts
// Display helpers for the server's delivery estimates (straight-line based, so
// always shown with "about"/"~").
export function formatMinutes(min: number | null | undefined): string | null {
  if (min == null) return null;
  if (min < 1) return 'less than a minute';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatClock(iso: string | null | undefined): string | null {
  if (!iso) return null;
  // Some databases return UTC timestamps without a zone suffix.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatKm(km: number | null | undefined): string | null {
  if (km == null) return null;
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}
```

### `lib/maps.ts`

```ts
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
```
