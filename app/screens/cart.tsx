// screens/cart.tsx
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useEffect, useState } from 'react';
import * as Font from 'expo-font';
import { useCart } from '../../lib/CartContext';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getToken, logout } from '../../lib/auth';
import BottomNav from '../../lib/BottomNav';
import { colors, radius, shadows } from '../../lib/theme';

const { width } = Dimensions.get('window');

export default function CartScreen() {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const router = useRouter();
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  const handleCheckout = () => {
    router.push('screens/checkout');
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={[
              styles.container,
              { paddingBottom: 220 }, // Ensure enough space for bottom nav
            ]}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.heading}>Your Cart</Text>
            <Text style={styles.subheading}>
              {cart.length === 0
                ? 'Ready when you are'
                : `${cart.length} item${cart.length > 1 ? 's' : ''} in your basket`}
            </Text>

            {cart.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="cart-outline" size={32} color={colors.primary} />
                </View>
                <Text style={styles.emptyText}>Your cart is empty.</Text>
              </View>
            ) : (
              cart.map((item) => (
                <View key={item.id} style={styles.card}>
                  <Image
                    source={{ uri: item.image_name }}
                    style={styles.image}
                  />
                  <View style={styles.info}>
                    <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.price}>R{item.price.toFixed(2)}</Text>

                    <View style={styles.controlsRow}>
                      <View style={styles.controls}>
                        <TouchableOpacity
                          onPress={() =>
                            updateQuantity(item.id, Math.max(item.quantity - 1, 1))
                          }
                          style={styles.qtyButton}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="remove" size={18} color={colors.primaryDark} />
                        </TouchableOpacity>
                        <Text style={styles.qtyCount}>{item.quantity}</Text>
                        <TouchableOpacity
                          onPress={() => updateQuantity(item.id, item.quantity + 1)}
                          style={styles.qtyButton}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="add" size={18} color={colors.primaryDark} />
                        </TouchableOpacity>
                      </View>

                      <TouchableOpacity
                        onPress={() => removeFromCart(item.id)}
                        style={styles.removeButton}
                        activeOpacity={0.7}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* Checkout Summary */}
          {cart.length > 0 && (
            <View style={styles.checkoutCard}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.total}>R{total.toFixed(2)}</Text>
              </View>

              <TouchableOpacity
                style={styles.checkoutButton}
                onPress={handleCheckout}
                activeOpacity={0.85}
              >
                <Text style={styles.checkoutText}>Checkout</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          )}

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
    paddingBottom: 220,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
  },
  subheading: {
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: 2,
    marginBottom: 18,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 48,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 15,
    color: colors.inkSoft,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    ...shadows.card,
  },
  image: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    marginRight: 12,
    backgroundColor: colors.primaryFaint,
  },
  info: {
    flex: 1,
    justifyContent: 'space-between',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  price: {
    fontSize: 15,
    color: colors.primaryDark,
    fontWeight: '800',
    marginTop: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
    padding: 2,
  },
  qtyButton: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm - 2,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCount: {
    marginHorizontal: 14,
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    minWidth: 18,
    textAlign: 'center',
  },
  removeButton: {
    backgroundColor: colors.dangerSoft,
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutCard: {
    position: 'absolute',
    bottom: 78,
    left: 12,
    width: width - 24,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.raised,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: {
    fontSize: 15,
    color: colors.inkSoft,
    fontWeight: '600',
  },
  total: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.ink,
  },
  checkoutButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
