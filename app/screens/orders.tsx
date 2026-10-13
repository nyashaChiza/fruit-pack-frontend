import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import api from '../../lib/api';
import { getToken, getUserId, logout } from '../../lib/auth';
import * as Font from 'expo-font';
import BottomNav from '../../lib/BottomNav';
import { useToast } from '../../lib/Toast';
import { getErrorMessage } from '../../lib/errors';
import { colors, radius, shadows } from '../../lib/theme';

export default function OrdersListScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = await getToken();
        const userId = await getUserId(token);
        if (!token || !userId) {
          showToast('Please log in.', 'error');
          return;
        }

        const response = await api.get(`/orders/user/${userId}/orders`);
        setOrders(response.data);
      } catch (err: any) {
        // A 404 here means "no orders yet", not a real failure — leave the
        // list empty and let the empty state below handle it.
        if (err.response?.status !== 404) {
          console.error('Fetch orders error:', err.response?.data || err.message);
          showToast(getErrorMessage(err, 'Could not fetch orders.'), 'error');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  useEffect(() => {
    Font.loadAsync({
      MyFont: require('../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

  if (!fontsLoaded) return null;

  const statusStyles = (status: string) => {
    if (status === 'completed') {
      return { backgroundColor: colors.successSoft, color: colors.success };
    }
    if (status === 'cancelled') {
      return { backgroundColor: colors.dangerSoft, color: colors.danger };
    }
    return { backgroundColor: colors.warningSoft, color: colors.warning };
  };

  const renderOrder = ({ item }: { item: any }) => {
    const badge = statusStyles(item.delivery_status);
    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.8}
        onPress={() => router.push({ pathname: '/screens/orders/[id]', params: { orderId: item.id } })}
      >
        <View style={styles.orderHeader}>
          <Text style={styles.orderId}>Order #{item.id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: badge.backgroundColor }]}>
            <Text style={[styles.statusText, { color: badge.color }]}>
              {item.delivery_status}
            </Text>
          </View>
        </View>
        <Text style={styles.orderTotal}>
          R{typeof item.total === 'number' ? item.total.toFixed(2) : '0.00'}
        </Text>
        <View style={styles.orderMetaRow}>
          <Ionicons name="calendar-outline" size={14} color={colors.inkSoft} />
          <Text style={styles.orderMeta}>{new Date(item.created).toLocaleString()}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Use LinearGradient for background */}
    <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <View style={styles.container}>
          <Text style={styles.header}>My Orders</Text>
          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} />
          ) : orders.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="receipt-outline" size={32} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No orders yet</Text>
              <Text style={styles.emptyText}>
                Your orders will show up here once you place one.
              </Text>
              <TouchableOpacity
                style={styles.shopButton}
                activeOpacity={0.85}
                onPress={() => router.push('/screens/home')}
              >
                <Text style={styles.shopButtonText}>Start Shopping</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={orders.sort(
                (a, b) => new Date(b.created).getTime() - new Date(a.created).getTime()
              )}
              keyExtractor={(item) => item.id.toString()}
              renderItem={renderOrder}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 120 }}
            />
          )}
        </View>

        {/* Bottom Navigation */}
        <BottomNav variant="customer" active="orders" />
      </View>
    </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
    flex: 1,
  },
  header: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  orderTotal: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primaryDark,
    marginBottom: 6,
  },
  orderMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  orderMeta: {
    fontSize: 13,
    color: colors.inkSoft,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 64,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 24,
  },
  shopButton: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: radius.md,
  },
  shopButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});
