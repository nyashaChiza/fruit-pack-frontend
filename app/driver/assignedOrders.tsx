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
import { getToken, getDriverDetails, logout } from '../../lib/auth';
import BottomNav from '../../lib/BottomNav';
import EmptyState from '../../lib/EmptyState';
import { useToast } from '../../lib/Toast';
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

export default function AssignedOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();
  const [driverDetails, setDriverDetails] = useState(null);
  const [driverProfileMissing, setDriverProfileMissing] = useState(false);

  useEffect(() => {
    const fetchDriverDetails = async () => {
      try {
        const token = await getToken();
        const driverDetails = await getDriverDetails(token);
        setDriverDetails(driverDetails);
      } catch (err) {
        setDriverProfileMissing(true);
        setLoading(false);
      }
    };
    fetchDriverDetails();
  }, []);

  useEffect(() => {
    const fetchAssignedOrders = async () => {
      if (!driverDetails) return; // Wait for driverDetails to be loaded
      try {
        const token = await getToken();
        if (!token) return;

        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get(`/orders/driver/${driverDetails.id}/orders`);
        setOrders(res.data);
      } catch (err) {
        showToast(err.response?.data?.detail || 'Could not fetch orders', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedOrders();
  }, [driverDetails]); // <-- depend on driverDetails

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Assigned Orders</Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : driverProfileMissing ? (
          <EmptyState
            icon="person-remove-outline"
            title="No driver profile"
            message="This account isn't linked to a driver profile yet."
          />
        ) : orders.length === 0 ? (
          <EmptyState
            icon="clipboard-outline"
            title="No assigned orders"
            message="Orders assigned to you will show up here."
          />
        ) : (
          orders.map((order) => {
            const badge = statusStyles(order.delivery_status);
            return (
              <TouchableOpacity key={order.id} style={styles.card} activeOpacity={0.8} onPress={() => router.push({ pathname: '/driver/orders/[id]', params: { orderId: order.id } })}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Order #{order.id}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: badge.backgroundColor }]}>
                    <Text style={[styles.statusBadgeText, { color: badge.color }]}>
                      {order.delivery_status}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardRow}>
                  <Ionicons name="person-outline" size={14} color={colors.inkSoft} />
                  <Text style={styles.cardText}>{order.customer_name}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Ionicons name="location-outline" size={14} color={colors.inkSoft} />
                  <Text style={styles.cardText}>{order.destination_address}</Text>
                </View>
                <View style={styles.cardRow}>
                  <Ionicons name="card-outline" size={14} color={colors.inkSoft} />
                  <Text style={styles.cardText}>Payment: {order.payment_status} · {order.payment_method}</Text>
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
        flexGrow: 1,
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
    statusBadge: {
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
