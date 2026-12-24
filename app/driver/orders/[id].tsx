import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../../lib/api';
import { getToken, getDriverDetails, logout } from '../../../lib/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Font from 'expo-font';
import * as Location from 'expo-location';
import type { LngLatBounds } from '@maplibre/maplibre-react-native';
import BottomNav from '../../../lib/BottomNav';
import EmptyState from '../../../lib/EmptyState';
import { useToast } from '../../../lib/Toast';
import { MAP_STYLE_URL, MapLibre } from '../../../lib/maps';
import { colors, radius, shadows } from '../../../lib/theme';
import DeliveryRoute, { type OrderRoute, type RouteStop } from '../../../lib/DeliveryRoute';
import { syncLocationSharing } from '../../../lib/locationTask';

const { Map, Camera, Marker } = MapLibre ?? ({} as NonNullable<typeof MapLibre>);

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();

  const [order, setOrder] = useState(null);
  const [driverDetails, setDriverDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [myLocation, setMyLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState('');
  const [deliveryCode, setDeliveryCode] = useState('');
  const [route, setRoute] = useState<OrderRoute | null>(null);
  const [confirmingSupplierId, setConfirmingSupplierId] = useState<number | null>(null);

  // Load fonts
  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  // Driver profile is optional here — a missing one shouldn't block viewing
  // the order, it should just disable driver-only actions like claiming it.
  useEffect(() => {
    const fetchDriver = async () => {
      try {
        const token = await getToken();
        const driver = await getDriverDetails(token);
        setDriverDetails(driver);
      } catch (err) {
        // No linked driver profile — fine, claimOrder guards against this.
      }
    };
    fetchDriver();
  }, []);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) {
        setLoading(false);
        return;
      }
      try {
        const token = await getToken();
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get(`/orders/${orderId}`);
        setOrder(res.data);
      } catch (err) {
        console.error('Failed to load order:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    const fetchMyLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationError('Location permission denied');
          return;
        }
        const location = await Location.getCurrentPositionAsync({});
        setMyLocation({ latitude: location.coords.latitude, longitude: location.coords.longitude });
      } catch (err) {
        setLocationError('Could not get your location');
      }
    };
    fetchMyLocation();
  }, []);

  // Once the order is out for delivery, load its pickup-then-deliver route.
  // If the API doesn't have the route endpoint (older server), the screen just
  // keeps showing the single delivery map.
  const deliveryStatus = (order as any)?.delivery_status;
  useEffect(() => {
    if (deliveryStatus !== 'shipped') return;
    api
      .get(`/orders/${orderId}/route`)
      .then((res) => setRoute(res.data))
      .catch(() => setRoute(null));
  }, [deliveryStatus, orderId]);

  // Keep the customer's live map fed while this driver has an order out.
  useEffect(() => {
    if (deliveryStatus === 'shipped' && driverDetails?.id) {
      syncLocationSharing(driverDetails.id);
    }
  }, [deliveryStatus, driverDetails?.id]);

  const confirmPickup = async (stop: RouteStop) => {
    if (stop.supplier_id == null) return;
    setConfirmingSupplierId(stop.supplier_id);
    try {
      const res = await api.post(`/orders/${orderId}/pickups/${stop.supplier_id}/confirm`);
      setRoute(res.data);
      showToast(
        res.data.stage === 'delivery' ? 'All items collected — head to the customer.' : 'Pickup confirmed.',
        'success'
      );
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to confirm pickup', 'error');
    } finally {
      setConfirmingSupplierId(null);
    }
  };

  const openNavigation = async (toLat?: number | null, toLng?: number | null) => {
    const lat = toLat ?? order.destination_latitude;
    const lng = toLng ?? order.destination_longitude;
    if (lat == null || lng == null) {
      showToast('This stop has no map location set.', 'error');
      return;
    }
    // No Google services: the in-app map is OpenFreeMap, and "navigate" hands
    // off to whatever map app the phone has. On Android a standard geo: link
    // opens the user's chosen maps app (OsmAnd, Organic Maps, Google, ...);
    // on iOS it opens Apple Maps. If nothing handles it, fall back to
    // OpenStreetMap's own routing page in the browser.
    const webUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${lat}%2C${lng}`;
    const appUrl = Platform.select({
      ios: `maps://?daddr=${lat},${lng}&dirflg=d`,
      android: `geo:${lat},${lng}?q=${lat},${lng}`,
      default: webUrl,
    });
    try {
      await Linking.openURL(appUrl);
    } catch (err) {
      Linking.openURL(webUrl);
    }
  };

  const claimOrder = async () => {
    if (!driverDetails?.id) {
      showToast('No driver profile linked to this account.', 'error');
      return;
    }

    try {
      await api.post(`/claims/claim/order/${orderId}/driver/${driverDetails.id}`);
      showToast('Order claimed successfully!', 'success');
      router.replace('/driver/home');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to claim order', 'error');
    }
  };

  const deliverOrder = async () => {
    if (!deliveryCode.trim()) {
      showToast('Ask the customer for their delivery code.', 'error');
      return;
    }
    try {
      setLoading(true);
      await api.put(`/orders/${orderId}/status`, {
        status: 'delivered',
        delivery_code: parseInt(deliveryCode, 10),
      });
      showToast('Order marked as delivered!', 'success');
      // Stop sharing location if this was the driver's last active order.
      if (driverDetails?.id) await syncLocationSharing(driverDetails.id);
      router.replace('/driver/home');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to update order status', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!fontsLoaded || !order) {
    return (
      <View style={styles.loadingContainer}>
        <EmptyState icon="receipt-outline" title="Order not found" message="This order may have been removed." />
        <TouchableOpacity style={[styles.backButton, { marginTop: 4 }]} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Text style={styles.heading}>Order Details</Text>

            {/* Order Info */}
            <View style={styles.card}>
              <Text style={styles.title}>Order #{order.id}</Text>
              <Text style={styles.price}>R{order.total.toFixed(2)}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Date</Text>
                <Text style={styles.metaValue}>{new Date(order.created).toLocaleString()}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Delivery Status</Text>
                <Text style={styles.status}>{order.delivery_status}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Payment Status</Text>
                <Text style={styles.status}>{order.payment_status}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Payment Method</Text>
                <Text style={styles.status}>{order.payment_method}</Text>
              </View>
            </View>
            <View style={styles.card}>
              <Text style={styles.subheading}>Customer</Text>
              <View style={styles.customerRow}>
                <Ionicons name="person-outline" size={16} color={colors.inkSoft} />
                <Text style={styles.customerText}>{order.customer_name}</Text>
              </View>
              <View style={styles.customerRow}>
                <Ionicons name="location-outline" size={16} color={colors.inkSoft} />
                <Text style={styles.customerText}>{order.destination_address}</Text>
              </View>
              <View style={styles.customerRow}>
                <Ionicons name="call-outline" size={16} color={colors.inkSoft} />
                <Text style={styles.customerText}>{order.customer_phone}</Text>
              </View>

            </View>

            {/* Pickup-then-deliver route */}
            {route && order.delivery_status === 'shipped' && (
              <DeliveryRoute
                route={route}
                myLocation={myLocation}
                confirmingSupplierId={confirmingSupplierId}
                onNavigate={(stop) => openNavigation(stop.latitude, stop.longitude)}
                onConfirmPickup={confirmPickup}
              />
            )}

            {/* Delivery Map */}
            {!route && order.destination_latitude != null && order.destination_longitude != null && (
              <View style={[styles.card, styles.mapCard]}>
                <Text style={[styles.subheading, styles.mapHeader]}>Delivery Location</Text>
                {MapLibre ? (
                <Map style={styles.map} mapStyle={MAP_STYLE_URL}>
                  {myLocation ? (
                    <Camera
                      bounds={[
                        Math.min(myLocation.longitude, order.destination_longitude) - 0.01,
                        Math.min(myLocation.latitude, order.destination_latitude) - 0.01,
                        Math.max(myLocation.longitude, order.destination_longitude) + 0.01,
                        Math.max(myLocation.latitude, order.destination_latitude) + 0.01,
                      ] as LngLatBounds}
                      padding={{ top: 40, right: 40, bottom: 40, left: 40 }}
                    />
                  ) : (
                    <Camera center={[order.destination_longitude, order.destination_latitude]} zoom={14} />
                  )}
                  <Marker
                    lngLat={[order.destination_longitude, order.destination_latitude]}
                    anchor="bottom"
                  >
                    <Ionicons name="location" size={34} color={colors.danger} />
                  </Marker>
                  {myLocation && (
                    <Marker lngLat={[myLocation.longitude, myLocation.latitude]} anchor="center">
                      <Ionicons name="navigate-circle" size={28} color={colors.primary} />
                    </Marker>
                  )}
                </Map>
                ) : (
                  <View style={styles.mapNotice}>
                    <Ionicons name="map-outline" size={14} color={colors.inkSoft} />
                    <Text style={[styles.mapNoticeText, { color: colors.inkSoft }]}>
                      Map preview isn't available in Expo Go — use Navigate below.
                    </Text>
                  </View>
                )}
                {!myLocation && locationError ? (
                  <View style={styles.mapNotice}>
                    <Ionicons name="warning-outline" size={14} color={colors.warning} />
                    <Text style={styles.mapNoticeText}>{locationError} — showing destination only.</Text>
                  </View>
                ) : null}
                <TouchableOpacity style={styles.navigateButton} activeOpacity={0.85} onPress={() => openNavigation()}>
                  <Ionicons name="navigate" size={18} color="#fff" />
                  <Text style={styles.navigateButtonText}>Navigate</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Items */}
            <View style={styles.card}>
              <Text style={styles.subheading}>Items</Text>
              {order.items?.length > 0 ? (
                order.items.map(item => (
                  <View key={item.id} style={styles.item}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <View style={styles.itemMetaRow}>
                      <Text style={styles.itemMeta}>Qty: {item.quantity}</Text>
                      <Text style={styles.itemPrice}>R{item.price.toFixed(2)}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.itemMeta}>No items found.</Text>
              )}
            </View>

              <View style={styles.card}>
                <Text style={styles.subheading}>Actions</Text>
                {order.delivery_status === 'pending' && (
                <TouchableOpacity style={styles.cartButton} activeOpacity={0.85} onPress={claimOrder}>
                  <Text style={styles.cartButtonText}>Claim Order</Text>
                </TouchableOpacity>
                )}
                {order.delivery_status === 'shipped' && route?.stage === 'pickup' && (
                  <Text style={styles.codeHint}>
                    Collect the items from each supplier above first. The delivery code unlocks once everything is picked up.
                  </Text>
                )}
                {order.delivery_status === 'shipped' && (!route || route.stage === 'delivery') && (
                  <>
                    <Text style={styles.codeLabel}>Delivery Code</Text>
                    <Text style={styles.codeHint}>Ask the customer for the code shown on their order.</Text>
                    <TextInput
                      style={styles.codeInput}
                      placeholder="Enter code"
                      placeholderTextColor={colors.inkSoft}
                      value={deliveryCode}
                      onChangeText={setDeliveryCode}
                      keyboardType="number-pad"
                      maxLength={5}
                    />
                    <TouchableOpacity style={styles.cartButton} activeOpacity={0.85} onPress={deliverOrder}>
                      <Text style={styles.cartButtonText}>Mark As Delivered</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>

          </ScrollView>
          {/* Bottom Nav */}
          <BottomNav variant="driver" active={null} />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingTop: 24, paddingBottom: 120 },
  loadingContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    marginBottom: 14,
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 2,
  },
  price: {
    fontSize: 22,
    color: colors.primaryDark,
    fontWeight: '800',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  metaLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  metaValue: {
    fontSize: 13,
    color: colors.inkMid,
    fontWeight: '500',
  },
  subheading: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 12,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  customerText: {
    fontSize: 15,
    color: colors.inkMid,
    flex: 1,
  },
  mapCard: {
    padding: 0,
    overflow: 'hidden',
  },
  mapHeader: {
    padding: 16,
    paddingBottom: 10,
    marginBottom: 0,
  },
  map: {
    height: 220,
  },
  mapNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  mapNoticeText: {
    fontSize: 12,
    color: colors.warning,
    flex: 1,
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    margin: 16,
    marginTop: 12,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  navigateButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  item: {
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft,
  },
  itemName: {
    fontWeight: '700',
    fontSize: 15,
    color: colors.ink,
    marginBottom: 4,
  },
  itemMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemMeta: {
    fontSize: 13,
    color: colors.inkSoft,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  status: {
    fontWeight: '700',
    color: colors.primaryDark,
    textTransform: 'capitalize',
    fontSize: 14,
  },
  codeLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 2,
  },
  codeHint: {
    fontSize: 12,
    color: colors.inkSoft,
    marginBottom: 10,
  },
  codeInput: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.sm,
    marginBottom: 12,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
    color: colors.ink,
  },
  cartButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: 4,
  },
  cartButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '700',
  },
  backButton: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  backButtonText: {
    fontSize: 15,
    color: colors.inkMid,
    fontWeight: '600',
  },
});
