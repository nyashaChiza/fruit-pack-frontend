import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import api from './api';
import { MAP_STYLE_URL, MapLibre } from './maps';
import { colors, radius, shadows } from './theme';

const { Map, Camera, Marker } = MapLibre ?? ({} as NonNullable<typeof MapLibre>);

type Tracking = {
  stage: 'unassigned' | 'pickup' | 'delivery' | 'delivered';
  driver: { name: string; latitude: number | null; longitude: number | null; last_seen: string | null } | null;
  destination_address: string | null;
  destination_latitude: number | null;
  destination_longitude: number | null;
  pickups: { supplier_id: number; name: string; status: string }[];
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
  const km = data.stage === 'delivery' && driverPos && dest ? kmBetween(driverPos, dest) : null;
  const seen = ago(data.driver?.last_seen ?? null);

  return (
    <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Live tracking</Text>
        <Text style={styles.status}>{status}</Text>
        {km != null && <Text style={styles.meta}>About {km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`} away (straight line)</Text>}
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
  pickupRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  map: { height: 240 },
});
