import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import api from '../../../lib/api';
import { getToken, logout } from '../../../lib/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Font from 'expo-font';
import BottomNav from '../../../lib/BottomNav';
import EmptyState from '../../../lib/EmptyState';
import { useToast } from '../../../lib/Toast';
import { getErrorMessage } from '../../../lib/errors';
import { colors, radius, shadows } from '../../../lib/theme';
import LiveTracking from '../../../lib/LiveTracking';

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);

  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  useEffect(() => {
    const fetchToken = async () => {
      const savedToken = await getToken();
      setToken(savedToken);
    };
    fetchToken();
  }, []);

  useEffect(() => {
    if (!token || !orderId) return;
    const fetchOrder = async () => {
      try {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get(`/orders/${orderId}`);
        setOrder(res.data);
      } catch (err) {
        console.error('Error fetching order:', err);
        showToast(getErrorMessage(err, 'Failed to load order details.'), 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [token, orderId]);

  const confirmDelivery = async () => {
    try {
      await api.post(`/orders/${orderId}/confirm-delivery`);
      showToast('Order confirmed as completed!', 'success');
      router.replace('/screens/orders');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not confirm delivery.'), 'error');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!order || !fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <EmptyState icon="receipt-outline" title="Order not found" message="This order may have been removed." />
        <TouchableOpacity style={[styles.backButton, { marginTop: 4 }]} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statuses = [
    { key: 'pending', label: 'Ordered', description: 'Order received', icon: 'receipt-outline' as const },
    { key: 'processing', label: 'Processing', description: 'Preparing for delivery', icon: 'cube-outline' as const },
    { key: 'shipped', label: 'Shipped', description: 'On the way', icon: 'bicycle-outline' as const },
    { key: 'delivered', label: 'Delivered', description: 'Product delivered', icon: 'home-outline' as const },
    { key: 'completed', label: 'Completed', description: 'Order completed', icon: 'checkmark-done-outline' as const },
  ];
  const currentStatusIndex = statuses.findIndex(s => s.key === order.delivery_status);

  const deliveryBadge = badgeStyles(order.delivery_status);
  const paymentBadge = badgeStyles(order.payment_status);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <View style={styles.headerRow}>
              <TouchableOpacity style={styles.iconButton} activeOpacity={0.8} onPress={() => router.back()}>
                <Ionicons name="chevron-back" size={20} color={colors.ink} />
              </TouchableOpacity>
              <Text style={styles.heading}>Order Details</Text>
              <View style={{ width: 38 }} />
            </View>

            {/* Order Info Card */}
            <View style={styles.card}>
              <View style={styles.orderHeaderRow}>
                <View style={styles.orderIconCircle}>
                  <Ionicons name="receipt-outline" size={22} color={colors.primaryDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>Order #{order.id}</Text>
                  <Text style={styles.price}>R{order.total.toFixed(2)}</Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.label}>Date</Text>
                <Text style={styles.metaValue}>{new Date(order.created).toLocaleString()}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.label}>Delivery Status</Text>
                <View style={[styles.badge, { backgroundColor: deliveryBadge.backgroundColor }]}>
                  <Text style={[styles.badgeText, { color: deliveryBadge.color }]}>{order.delivery_status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.label}>Payment Status</Text>
                <View style={[styles.badge, { backgroundColor: paymentBadge.backgroundColor }]}>
                  <Text style={[styles.badgeText, { color: paymentBadge.color }]}>{order.payment_status}</Text>
                </View>
              </View>
            </View>

            {/* Live driver tracking */}
            {order.delivery_status === 'shipped' && <LiveTracking orderId={order.id} placedAt={order.created} />}

            {/* Delivery Code */}
            {order.delivery_status === 'shipped' && order.delivery_code != null && (
              <View style={[styles.card, styles.codeCard]}>
                <View style={styles.codeIconCircle}>
                  <Ionicons name="key-outline" size={20} color={colors.primaryDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.codeCardLabel}>Delivery Code</Text>
                  <Text style={styles.codeCardHint}>Give this to your driver to confirm delivery</Text>
                </View>
                <Text style={styles.codeCardValue}>{order.delivery_code}</Text>
              </View>
            )}

            {/* Order Items */}
            <View style={styles.card}>
              <Text style={styles.subheading}>Items</Text>
              {order.items?.length > 0 ? (
                order.items.map(item => (
                  <View key={item.id} style={styles.item}>
                    <View style={styles.itemIconCircle}>
                      <Ionicons name="nutrition-outline" size={16} color={colors.primaryDark} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>{item.name}</Text>
                      <Text style={styles.itemMeta}>Qty: {item.quantity}</Text>
                    </View>
                    <Text style={styles.itemPrice}>R{item.price.toFixed(2)}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.itemMeta}>No items found.</Text>
              )}
            </View>

            {/* Timeline */}
            <View style={styles.card}>
              <Text style={styles.subheading}>Order Status Timeline</Text>
              {statuses.map((status, index) => {
                const isDone = index <= currentStatusIndex;
                const isLast = index === statuses.length - 1;
                return (
                  <View key={status.key} style={styles.timelineItem}>
                    <View style={styles.timelineIconColumn}>
                      <View
                        style={[
                          styles.statusCircle,
                          { backgroundColor: isDone ? colors.primary : colors.surfaceSoft, borderColor: isDone ? colors.primary : colors.lineStrong },
                        ]}
                      >
                        <Ionicons
                          name={isDone ? 'checkmark' : status.icon}
                          size={14}
                          color={isDone ? '#fff' : colors.inkSoft}
                        />
                      </View>
                      {!isLast && (
                        <View style={[styles.timelineLine, { backgroundColor: index < currentStatusIndex ? colors.primary : colors.line }]} />
                      )}
                    </View>
                    <View style={styles.timelineTextColumn}>
                      <Text style={{
                        color: isDone ? colors.ink : colors.inkSoft,
                        fontWeight: index === currentStatusIndex ? '700' : '500',
                        fontSize: 15,
                      }}>
                        {status.label}
                      </Text>
                      <Text style={{ fontSize: 12, color: colors.inkSoft }}>{status.description}</Text>
                    </View>
                  </View>
                );
              })}

              {order.delivery_status === 'delivered' && (
                <TouchableOpacity style={styles.cartButton} activeOpacity={0.85} onPress={confirmDelivery}>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
                  <Text style={styles.cartButtonText}>Confirm Delivery</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>

          {/* Bottom Navigation */}
          <BottomNav variant="customer" active="orders" />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const badgeStyles = (status: string) => {
  if (status === 'delivered' || status === 'completed' || status === 'paid') {
    return { backgroundColor: colors.successSoft, color: colors.success };
  }
  if (status === 'cancelled' || status === 'unpaid') {
    return { backgroundColor: colors.dangerSoft, color: colors.danger };
  }
  return { backgroundColor: colors.warningSoft, color: colors.warning };
};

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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  codeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(30,123,79,0.2)',
  },
  codeIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(30,123,79,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeCardLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  codeCardHint: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 1,
  },
  codeCardValue: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 4,
    color: colors.primaryDeep,
  },
  orderHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  orderIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  price: {
    fontSize: 20,
    color: colors.primaryDark,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    marginTop: 8,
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
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft,
  },
  itemIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemName: {
    fontWeight: '700',
    fontSize: 15,
    color: colors.ink,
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
  statusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineItem: {
    flexDirection: 'row',
  },
  timelineIconColumn: {
    alignItems: 'center',
    marginRight: 12,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 20,
  },
  timelineTextColumn: {
    paddingBottom: 16,
    paddingTop: 2,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  cartButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: 12,
  },
  backButtonText: {
    fontSize: 15,
    color: colors.inkMid,
    fontWeight: '600',
  },
});
