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

export default function DriverClaims() {
  const [claims, setClaims] = useState([]);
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
    const fetchClaims = async () => {
      if (!driverDetails) return; // Wait for driverDetails to be loaded
      try {
        const token = await getToken();
        if (!token) return;

        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        const res = await api.get(`/claims/driver/${driverDetails.id}/claims`);
        setClaims(res.data);
      } catch (err) {
        showToast(err.response?.data?.detail || 'Could not fetch orders', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchClaims();
  }, [driverDetails]); // <-- depend on driverDetails

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
    <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Claims</Text>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : driverProfileMissing ? (
          <EmptyState
            icon="person-remove-outline"
            title="No driver profile"
            message="This account isn't linked to a driver profile yet."
          />
        ) : claims.length === 0 ? (
          <EmptyState
            icon="documents-outline"
            title="No claims yet"
            message="Your order claims will appear here."
          />
        ) : (
          claims.map((claim) => (
            <TouchableOpacity key={claim.id} style={styles.card} activeOpacity={0.8}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Claim #{claim.id}</Text>
                <View style={styles.statusBadge}>
                  <Text style={styles.statusBadgeText}>{claim.status}</Text>
                </View>
              </View>
              <View style={styles.cardRow}>
                <Ionicons name="cube-outline" size={14} color={colors.inkSoft} />
                <Text style={styles.cardText}>Order: {claim.order_id}</Text>
              </View>
              <View style={styles.cardRow}>
                <Ionicons name="calendar-outline" size={14} color={colors.inkSoft} />
                <Text style={styles.cardText}>{new Date(claim.created).toLocaleString()}</Text>
              </View>

            </TouchableOpacity>
          ))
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
        minHeight: '100%',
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
        backgroundColor: colors.primarySoft,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    statusBadgeText: {
        fontSize: 12,
        fontWeight: '700',
        color: colors.primaryDark,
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
