import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import api from '../../lib/api';
import { getToken, logout } from '../../lib/auth';
import BottomNav from '../../lib/BottomNav';
import EmptyState from '../../lib/EmptyState';
import { useToast } from '../../lib/Toast';
import { getErrorMessage } from '../../lib/errors';
import { colors, radius, shadows } from '../../lib/theme';

const statusStyles = (status: string) => {
  if (status === 'delivered' || status === 'completed') {
    return { backgroundColor: colors.successSoft, color: colors.success };
  }
  if (status === 'cancelled') {
    return { backgroundColor: colors.dangerSoft, color: colors.danger };
  }
  return { backgroundColor: colors.warningSoft, color: colors.warning };
};

export default function AvailableOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = await getToken();
        if (!token) return;

        const res = await api.get(`/orders/available/orders`);
        setOrders(res.data);
      } catch (err) {
        showToast(getErrorMessage(err, 'Could not load available orders.'), 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const handleOrderPress = (orderId) => {
    router.push({ pathname: '/driver/orders/[id]', params: { id: orderId } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Available Orders</Text>

            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
            ) : orders.length === 0 ? (
              <EmptyState
                icon="basket-outline"
                title="No available orders"
                message="Check back soon for new orders to claim."
              />
            ) : (
              orders.map((order) => {
                const badge = statusStyles(order.delivery_status);
                return (
                  <TouchableOpacity key={order.id} style={styles.card} activeOpacity={0.8} onPress={() => router.push({ pathname: '/driver/orders/[id]', params: { orderId: order.id } })}>
                    <View style={styles.cardHeader}>
                      <Text style={styles.cardTitle}>Order #{order.id}</Text>
                      <Text style={styles.cardPrice}>R{order.total.toFixed(2)}</Text>
                    </View>
                    <View style={styles.cardRow}>
                      <Ionicons name="person-outline" size={14} color={colors.inkSoft} />
                      <Text style={styles.cardText}>{order.customer_name}</Text>
                    </View>
                    <View style={styles.cardRow}>
                      <Ionicons name="location-outline" size={14} color={colors.inkSoft} />
                      <Text style={styles.cardText}>{order.destination_address}</Text>
                    </View>
                    <View style={styles.cardFooterRow}>
                      <View style={[styles.cardRow, styles.cardRowFlexible]}>
                        <Ionicons name="card-outline" size={14} color={colors.inkSoft} />
                        <Text style={styles.cardText} numberOfLines={1}>{order.payment_method}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: badge.backgroundColor }]}>
                        <Text style={[styles.statusBadgeText, { color: badge.color }]}>
                          {order.delivery_status}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
          <BottomNav variant="driver" active={null} />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingTop: 24,
    paddingBottom: 100,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    marginBottom: 16,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 12,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
  },
  cardPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  cardRowFlexible: {
    flex: 1,
    minWidth: 0,
    marginBottom: 0,
  },
  statusBadge: {
    flexShrink: 0,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  cardText: {
    fontSize: 14,
    color: colors.inkMid,
    flex: 1,
  },
});
