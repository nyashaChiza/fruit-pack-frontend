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
  pickups: { supplier_id: number; name: string; status: string; picked_up_at?: string | null }[];
  eta_minutes?: number | null;
  eta_at?: string | null;
  eta_partial?: boolean;
  distance_km?: number | null;
};

type Step = { key: string; label: string; state: 'done' | 'current' | 'upcoming'; time?: string | null };

const POLL_MS = 10000;
const STALE_MIN = 5;

function parseApiDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  // Some databases return UTC timestamps without a zone suffix.
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function minutesSince(iso: string | null | undefined): number | null {
  const d = parseApiDate(iso);
  return d ? Math.round((Date.now() - d.getTime()) / 60000) : null;
}

function updatedText(mins: number | null): string {
  if (mins == null) return 'Waiting for location';
  if (mins <= 0) return 'Updated just now';
  return mins === 1 ? 'Updated 1 min ago' : `Updated ${mins} min ago`;
}

function kmBetween(a: [number, number], b: [number, number]) {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function buildSteps(data: Tracking, placedAt?: string | null): Step[] {
  const steps: Step[] = [{ key: 'placed', label: 'Order placed', state: 'done', time: formatClock(placedAt) }];
  let currentAssigned = false;
  for (const p of data.pickups) {
    if (p.status === 'picked_up') {
      steps.push({ key: `p${p.supplier_id}`, label: `Collected from ${p.name}`, state: 'done', time: formatClock(p.picked_up_at) });
    } else if (!currentAssigned) {
      currentAssigned = true;
      steps.push({ key: `p${p.supplier_id}`, label: `Collecting from ${p.name}`, state: 'current' });
    } else {
      steps.push({ key: `p${p.supplier_id}`, label: `Collect from ${p.name}`, state: 'upcoming' });
    }
  }
  steps.push({ key: 'way', label: 'On the way to you', state: data.stage === 'delivery' ? 'current' : 'upcoming' });
  steps.push({ key: 'done', label: 'Delivered', state: 'upcoming' });
  return steps;
}

export default function LiveTracking({ orderId, placedAt }: { orderId: number | string; placedAt?: string | null }) {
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

  const driverName = data.driver?.name ?? 'Your driver';
  const pending = data.pickups.filter((p) => p.status !== 'picked_up');
  const status =
    data.stage === 'pickup'
      ? `${driverName} is collecting your items${pending.length ? ` from ${pending.map((p) => p.name).join(', ')}` : ''}.`
      : `${driverName} has your order and is on the way.`;

  const steps = buildSteps(data, placedAt);
  const stepsDone = steps.filter((s) => s.state === 'done').length;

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
  const seenMins = minutesSince(data.driver?.last_seen ?? null);
  const stale = driverPos == null || seenMins == null || seenMins > STALE_MIN;

  return (
    <View style={styles.card}>
      {/* Map */}
      <View style={styles.mapWrap}>
        {MapLibre && (driverPos || dest) ? (
          <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
            {bounds ? (
              <Camera bounds={bounds} padding={{ top: 50, right: 50, bottom: 50, left: 50 }} />
            ) : (
              <Camera center={(driverPos ?? dest) as [number, number]} zoom={14} />
            )}
            {dest && (
              <Marker lngLat={dest} anchor="center">
                <View style={styles.homeMarker}>
                  <Ionicons name="home" size={15} color="#fff" />
                </View>
              </Marker>
            )}
            {driverPos && (
              <Marker lngLat={driverPos} anchor="center">
                <View style={styles.driverHalo}>
                  <View style={styles.driverMarker}>
                    <Ionicons name="bicycle" size={19} color="#fff" />
                  </View>
                </View>
              </Marker>
            )}
          </Map>
        ) : (
          <View style={[styles.map, styles.mapFallback]}>
            <Ionicons name="map-outline" size={22} color={colors.inkSoft} />
            <Text style={styles.metaText}>
              {driverPos || dest ? "Map preview isn't available in Expo Go." : "Waiting for your driver's location…"}
            </Text>
          </View>
        )}
        <View style={styles.pill}>
          <View style={[styles.pillDot, { backgroundColor: stale ? colors.berry : colors.primary }]} />
          <Text style={styles.pillText}>{updatedText(seenMins)}</Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* ETA hero */}
        {etaText ? (
          <View style={styles.eta}>
            <View style={styles.etaCaptionRow}>
              <Text style={styles.etaCaption}>Estimated arrival</Text>
              <View style={styles.estimateTag}>
                <Text style={styles.estimateTagText}>Estimate</Text>
              </View>
            </View>
            <Text style={styles.etaValue}>
              {data.eta_partial ? 'Over ' : ''}{etaText}
            </Text>
            {etaClock ? (
              <View style={styles.etaClockRow}>
                <Ionicons name="time-outline" size={16} color={colors.citrus} />
                <Text style={styles.etaClock}>arrives {etaClock}</Text>
              </View>
            ) : null}
            {km != null ? <Text style={styles.etaKm}>About {formatKm(km)} away</Text> : null}
          </View>
        ) : null}

        <Text style={styles.status}>{status}</Text>

        {/* Progress */}
        <View style={{ marginTop: 14 }}>
          <View style={styles.progressHead}>
            <Text style={styles.progressLabel}>Delivery progress</Text>
            <Text style={styles.progressCount}>{stepsDone} of {steps.length} steps</Text>
          </View>
          <ProgressBar done={stepsDone} total={steps.length} />
        </View>

        {/* Steps timeline */}
        <View style={{ marginTop: 16 }}>
          {steps.map((s, i) => {
            const last = i === steps.length - 1;
            return (
              <View key={s.key} style={styles.stepRow}>
                <View style={styles.rail}>
                  {s.state === 'done' ? (
                    <View style={[styles.node, { backgroundColor: colors.primary }]}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  ) : s.state === 'current' ? (
                    <View style={[styles.node, styles.nodeCurrent]}>
                      <View style={styles.nodeDot} />
                    </View>
                  ) : (
                    <View style={[styles.node, { backgroundColor: colors.line }]} />
                  )}
                  {!last && (
                    <View style={[styles.connector, { backgroundColor: s.state === 'done' ? colors.primary : colors.line }]} />
                  )}
                </View>
                <View style={[styles.stepBody, last && { paddingBottom: 0 }]}>
                  {s.state === 'current' ? (
                    <View style={styles.currentChip}>
                      <Text style={styles.currentChipText}>{s.label}</Text>
                    </View>
                  ) : (
                    <Text style={[styles.stepLabel, s.state === 'upcoming' && { color: colors.inkSoft, fontWeight: '500' }]}>
                      {s.label}
                    </Text>
                  )}
                  {s.time ? <Text style={styles.stepTime}>{s.time}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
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
    overflow: 'hidden',
    ...shadows.card,
  },
  mapWrap: { height: 260, backgroundColor: colors.surfaceSoft },
  map: { height: 260 },
  mapFallback: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  metaText: { fontSize: 12, color: colors.inkSoft },
  pill: {
    position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  pillDot: { width: 8, height: 8, borderRadius: 4 },
  pillText: { fontSize: 11, fontWeight: '600', color: colors.inkSoft, textTransform: 'uppercase', letterSpacing: 0.6 },
  homeMarker: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colors.berry,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  driverHalo: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(30,123,79,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  driverMarker: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  body: { padding: 16 },
  eta: {
    backgroundColor: colors.primaryDeep, borderRadius: radius.xl, padding: 20,
    alignItems: 'center', marginBottom: 14,
  },
  etaCaptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  etaCaption: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.8 },
  estimateTag: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  estimateTagText: { fontSize: 10, fontWeight: '700', color: '#fff', textTransform: 'uppercase', letterSpacing: 0.6 },
  etaValue: { fontSize: 32, lineHeight: 38, fontWeight: '800', color: '#fff', marginTop: 4, letterSpacing: -0.6 },
  etaClockRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  etaClock: { fontSize: 18, fontWeight: '700', color: colors.citrus },
  etaKm: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 6 },
  status: { fontSize: 15, fontWeight: '700', color: colors.primary, textAlign: 'center', lineHeight: 21 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { fontSize: 12, fontWeight: '600', color: colors.inkSoft },
  progressCount: { fontSize: 12, fontWeight: '700', color: colors.ink },
  stepRow: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', width: 24 },
  node: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  nodeCurrent: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.citrus },
  nodeDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.citrus },
  connector: { width: 2, flex: 1, minHeight: 14, marginVertical: 2 },
  stepBody: {
    flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingBottom: 14, paddingTop: 2,
  },
  stepLabel: { flexShrink: 1, fontSize: 13, fontWeight: '700', color: colors.ink },
  stepTime: { fontSize: 12, fontWeight: '600', color: colors.inkSoft },
  currentChip: { backgroundColor: colors.citrusSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, flexShrink: 1 },
  currentChipText: { fontSize: 13, fontWeight: '700', color: colors.citrusText },
});
