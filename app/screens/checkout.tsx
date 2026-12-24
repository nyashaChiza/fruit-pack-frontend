import React, { useContext, useEffect, useRef, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Linking,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { CartContext } from '../../lib/CartContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../lib/api';
import { getToken, getUserDetails, logout } from '../../lib/auth';
import * as Font from 'expo-font';
import * as Location from 'expo-location';
import type { CameraRef } from '@maplibre/maplibre-react-native';
import BottomNav from '../../lib/BottomNav';
import { useToast } from '../../lib/Toast';
import { getErrorMessage } from '../../lib/errors';
import { MAP_STYLE_URL, MapLibre } from '../../lib/maps';
import { colors, radius, shadows } from '../../lib/theme';

const { Map, Camera, Marker } = MapLibre ?? ({} as NonNullable<typeof MapLibre>);

export default function CheckoutScreen() {
  const { cartItems, clearCart } = useContext(CartContext);
  const router = useRouter();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<'card' | 'cash' | null>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationError, setLocationError] = useState('');
  const [email, setEmail] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const cameraRef = useRef<CameraRef>(null);
  // MapLibre's <Camera center=.../> prop is controlled: passing it on every
  // render would re-center the map on every tap. Capture it once, the first
  // time a location is available, and drive later moves imperatively via
  // cameraRef.flyTo instead (see shareLiveLocation).
  const initialCameraRef = useRef<{ center: [number, number]; zoom: number } | null>(null);
  const paymentPendingRef = useRef(false);

  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const user = await getUserDetails(token);
        setEmail(user.email || '');
        setName((prev) => prev || user.full_name || '');
      } catch (err) {
        console.error('Failed to load user details:', err);
      }
    })();
  }, []);

  const shareLiveLocation = async () => {
    try {
      // Ask for location permissions
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast('Location permission is required to share your live location.', 'error');
        return;
      }

      // Get current location
      let location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;
      setLatitude(latitude);
      setLongitude(longitude);
      cameraRef.current?.flyTo({ center: [longitude, latitude] });
    } catch (error) {
      showToast('Failed to get location.', 'error');
    }
  };


  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Permission to access location was denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setLatitude(location.coords.latitude);
      setLongitude(location.coords.longitude);
    })();
  }, []);

  useEffect(() => {
    // Only fires when built as a standalone/dev-client app, since Expo Go
    // doesn't claim the app's own "fruitpack://" URL scheme.
    const handleDeepLink = ({ url }: { url: string }) => {
      if (url.includes('orders')) {
        paymentPendingRef.current = false;
        router.replace('/screens/orders');
      }
    };
    const subscription = Linking.addEventListener('url', handleDeepLink);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Fallback for Expo Go, where the "fruitpack://" callback can't reopen
    // the app: once you manually switch back after paying, check the order.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && paymentPendingRef.current) {
        paymentPendingRef.current = false;
        router.replace('/screens/orders');
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    Font.loadAsync({
      MyFont: require('../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  const handlePlaceOrder = async () => {
    if (placingOrder) return; // guards against double-tap firing duplicate orders
    if (!name || !address || !phone || !selectedMethod) {
      showToast('Please fill in all fields and select a payment method.', 'error');
      return;
    }
    if (!latitude || !longitude) {
      showToast('Please select your delivery location on the map.', 'error');
      return;
    }
    if (!email) {
      showToast('Could not determine your account email. Please log out and back in.', 'error');
      return;
    }

    setPlacingOrder(true);
    try {
      const token = await getToken();
      if (!token) {
        showToast('Please log in first.', 'error');
        return;
      }

      const payload = {
        email,
        full_name: name,
        address,
        latitude,
        longitude,
        phone,
        payment_method: selectedMethod,
        items: cartItems.map(item => ({
          product_id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
        })),
      };

      const response = await api.post('cart/checkout/', payload);
      const { order_id, payment_url } = response.data;

      if (selectedMethod === 'card' && payment_url) {
        const supported = await Linking.canOpenURL(payment_url);
        if (!supported) {
          showToast('Could not open the Paystack payment page.', 'error');
          return;
        }
        // The order is already created server-side at this point, so clear
        // the cart now; the deep-link/AppState listeners above handle the
        // return trip once you're back from the Paystack payment page.
        clearCart();
        paymentPendingRef.current = true;
        await Linking.openURL(payment_url);
        return;
      }

      showToast(`Order #${order_id} created!`, 'success');
      clearCart();
      router.replace('/screens/orders');
    } catch (err: any) {
      console.error('Checkout error:', err.response?.data || err.message);
      showToast(getErrorMessage(err, 'Something went wrong placing your order.'), 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <Text style={styles.header}>Checkout</Text>

          <View style={styles.card}>
            <Text style={styles.subHeader}>Order Summary</Text>
            {cartItems.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <Text style={styles.itemText}>
                  {item.name} × {item.quantity}
                </Text>
                <Text style={styles.itemPrice}>R{(item.price * item.quantity).toFixed(2)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalText}>Total:</Text>
              <Text style={styles.totalText}>R{total }</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.subHeader}>Shipping Information</Text>
            <TextInput
              placeholder="Full Name"
              placeholderTextColor={colors.inkSoft}
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
            <TextInput
              placeholder="Shipping Address"
              placeholderTextColor={colors.inkSoft}
              value={address}
              onChangeText={setAddress}
              style={styles.input}
            />
            <TextInput
              placeholder="Phone Number"
              placeholderTextColor={colors.inkSoft}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>

          <View style={[styles.card, styles.mapCard]}>
            <Text style={[styles.subHeader, styles.mapHeader]}>
              {MapLibre ? 'Tap the Map to Set Your Location' : 'Your Delivery Location'}
            </Text>
            {latitude && longitude ? (
              <>
                {(() => {
                  if (!initialCameraRef.current) {
                    initialCameraRef.current = { center: [longitude, latitude], zoom: 15 };
                  }
                  return null;
                })()}
                {MapLibre ? (
                <Map
                  style={styles.map}
                  mapStyle={MAP_STYLE_URL}
                  onPress={(e) => {
                    const [lng, lat] = e.nativeEvent.lngLat;
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                >
                  <Camera ref={cameraRef} {...initialCameraRef.current} />
                  <Marker lngLat={[longitude, latitude]} anchor="bottom">
                    <Ionicons name="location" size={36} color={colors.primary} />
                  </Marker>
                </Map>
                ) : (
                  <View style={styles.mapLoading}>
                    <Ionicons name="location" size={36} color={colors.primary} />
                    <Text style={{ color: colors.inkSoft, marginTop: 6 }}>
                      Map preview isn't available in Expo Go
                    </Text>
                  </View>
                )}
                <View style={styles.mapFooter}>
                  <Text style={styles.locationText}>
                    {latitude.toFixed(5)}, {longitude.toFixed(5)}
                  </Text>
                  <TouchableOpacity
                    style={styles.locationButton}
                    activeOpacity={0.85}
                    onPress={shareLiveLocation}
                  >
                    <Ionicons name="navigate" size={16} color="#fff" />
                    <Text style={styles.locationButtonText}>Use My Location</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <View style={styles.mapLoading}>
                <Text style={{ color: colors.inkSoft }}>{locationError || 'Finding Your Location...'}</Text>
              </View>
            )}
          </View>


          <View style={styles.card}>
            <Text style={styles.subHeader}>Select Payment Method</Text>
            {['card', 'cash'].map(method => (
              <TouchableOpacity
                key={method}
                style={[
                  styles.paymentOption,
                  selectedMethod === method && styles.paymentOptionSelected,
                ]}
                activeOpacity={0.8}
                onPress={() => setSelectedMethod(method as any)}
              >
                <Ionicons
                  name={method === 'card' ? 'card-outline' : 'cash-outline'}
                  size={20}
                  color={selectedMethod === method ? colors.primaryDark : colors.inkSoft}
                />
                <Text
                  style={[
                    styles.paymentText,
                    selectedMethod === method && styles.paymentTextSelected,
                  ]}
                >
                  {/* Paystack Checkout shows Google Pay inside the card flow
                      when it's enabled on the dashboard and the device supports it. */}
                  {method === 'card' ? 'CARD / GOOGLE PAY' : 'CASH'}
                </Text>
                <Ionicons
                  name={selectedMethod === method ? 'radio-button-on' : 'radio-button-off'}
                  size={20}
                  color={selectedMethod === method ? colors.primary : colors.lineStrong}
                  style={{ marginLeft: 'auto' }}
                />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.confirmButton, placingOrder && styles.confirmButtonDisabled]}
            activeOpacity={0.85}
            onPress={handlePlaceOrder}
            disabled={placingOrder}
          >
            <Text style={styles.confirmButtonText}>
              {placingOrder ? 'Placing Order...' : 'Place Order'}
            </Text>
          </TouchableOpacity>


        </ScrollView>

        {/* Fixed Bottom Navigation */}
        <BottomNav variant="customer" active="cart" />
      </View>
    </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 160, // room for nav
  },
  header: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  subHeader: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    color: colors.ink,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 14,
    ...shadows.card,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemText: {
    fontSize: 15,
    color: colors.inkMid,
  },
  itemPrice: {
    fontSize: 15,
    color: colors.ink,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
  },
  totalText: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  input: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.sm,
    marginBottom: 10,
    fontSize: 15,
    color: colors.ink,
  },
  mapCard: {
    height: 360,
    padding: 0,
    overflow: 'hidden',
  },
  mapHeader: {
    marginBottom: 0,
    padding: 16,
    paddingBottom: 10,
  },
  map: {
    flex: 1,
  },
  mapLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
  },
  locationText: {
    color: colors.inkMid,
    fontSize: 13,
    fontWeight: '600',
  },
  locationButton: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  confirmButton: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.card,
  },
  confirmButtonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  paymentOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    marginVertical: 5,
    backgroundColor: colors.surfaceSoft,
  },
  paymentOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryFaint,
  },
  paymentText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.inkMid,
  },
  paymentTextSelected: {
    color: colors.primaryDark,
  },
});
