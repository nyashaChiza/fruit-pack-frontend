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
  SafeAreaView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../../lib/api';
import { getToken, getDriverDetails, logout } from '../../../lib/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Font from 'expo-font';
import * as Location from 'expo-location';
import MapView, { Marker } from 'react-native-maps';
import BottomNav from '../../../lib/BottomNav';
import EmptyState from '../../../lib/EmptyState';
import { useToast } from '../../../lib/Toast';
import { colors, radius, shadows } from '../../../lib/theme';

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

  const openNavigation = async () => {
    if (order.destination_latitude == null || order.destination_longitude == null) {
      showToast('This order has no delivery location set.', 'error');
      return;
    }
    const lat = order.destination_latitude;
    const lng = order.destination_longitude;
    const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
    // Prefer the Google Maps app (native turn-by-turn) when it's installed,
    // otherwise fall back to the web version, which still opens in the
    // Google Maps app on Android via app links.
    const appUrl = Platform.select({
      ios: `comgooglemaps://?daddr=${lat},${lng}&directionsmode=driving`,
      android: `google.navigation:q=${lat},${lng}`,
      default: webUrl,
    });
    try {
      const canOpenApp = await Linking.canOpenURL(appUrl);
      await Linking.openURL(canOpenApp ? appUrl : webUrl);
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

            {/* Delivery Map */}
            {order.destination_latitude != null && order.destination_longitude != null && (
              <View style={[styles.card, styles.mapCard]}>
                <Text style={[styles.subheading, styles.mapHeader]}>Delivery Location</Text>
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: myLocation
                      ? (myLocation.latitude + order.destination_latitude) / 2
                      : order.destination_latitude,
                    longitude: myLocation
                      ? (myLocation.longitude + order.destination_longitude) / 2
                      : order.destination_longitude,
                    latitudeDelta: myLocation
                      ? Math.max(Math.abs(myLocation.latitude - order.destination_latitude) * 2.2, 0.02)
                      : 0.02,
                    longitudeDelta: myLocation
                      ? Math.max(Math.abs(myLocation.longitude - order.destination_longitude) * 2.2, 0.02)
                      : 0.02,
                  }}
                >
                  <Marker
                    coordinate={{ latitude: order.destination_latitude, longitude: order.destination_longitude }}
                    title="Delivery destination"
                    description={order.destination_address}
                    pinColor={colors.danger}
                  />
                  {myLocation && (
                    <Marker
                      coordinate={myLocation}
                      title="Your location"
                      pinColor={colors.primary}
                    />
                  )}
                </MapView>
                {!myLocation && locationError ? (
                  <View style={styles.mapNotice}>
                    <Ionicons name="warning-outline" size={14} color={colors.warning} />
                    <Text style={styles.mapNoticeText}>{locationError} — showing destination only.</Text>
                  </View>
                ) : null}
                <TouchableOpacity style={styles.navigateButton} activeOpacity={0.85} onPress={openNavigation}>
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
                {order.delivery_status === 'shipped' && (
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
