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
