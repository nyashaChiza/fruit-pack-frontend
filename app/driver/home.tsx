// screens/driver/Home.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getToken,getUserDetails, getDriverDetails,logout } from '../../lib/auth';
import api from '../../lib/api';
import { useRouter } from 'expo-router';
import * as Font from 'expo-font';
import * as Location from 'expo-location';
import BottomNav from '../../lib/BottomNav';
import { useToast } from '../../lib/Toast';
import { colors, radius, shadows } from '../../lib/theme';
import { syncLocationSharing } from '../../lib/locationTask';

export default function DriverHomeScreen() {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [online, setOnline] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();
  const [token, setToken] = useState<string | null>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [driverDetails, setDriverDetails] = useState<any>(null);
  const [driverProfileMissing, setDriverProfileMissing] = useState(false);

    // Fetch user details and token on mount
    useEffect(() => {
        const fetchUserDetails = async () => {
            try {
                const savedToken = await getToken();
                setUserDetails(await getUserDetails(savedToken));
            } catch (err) {
                console.error('Failed to load user details:', err);
            }
        };
        fetchUserDetails();
    }, []);

    // Fetch driver details on mount
    useEffect(() => {
        const fetchDriverDetails = async () => {
            try {
                const savedToken = await getToken();
                setToken(savedToken);
                const driver = await getDriverDetails(savedToken);
                setDriverDetails(driver);
            } catch (err) {
                // This account has no linked driver profile — a real, expected
                // state (e.g. testing with a non-driver account), not a crash.
                setDriverProfileMissing(true);
            }
        };
        fetchDriverDetails();
    }, []);


    // Resume location sharing if the driver still has an order out for delivery
    // (e.g. they reopened the app), and stop it if they don't.
    useEffect(() => {
        if (driverDetails?.id) syncLocationSharing(driverDetails.id);
    }, [driverDetails?.id]);

    useEffect(() => {
        const fetchToken = async () => {
        const savedToken = await getToken();
        setToken(savedToken);
        };
        fetchToken();
    }, []);

  useEffect(() => {
    Font.loadAsync({
      'MyFont': require('../static/fonts/Inter-VariableFont_opsz,wght.ttf'),
    }).then(() => setFontsLoaded(true));
  }, []);

const handleToggleAvailability = async () => {
    if (!driverDetails?.id) {
        showToast('No driver profile linked to this account.', 'error');
        return;
    }
    const newStatus = online ? 'offline' : 'available';
    setOnline(!online);
    try {
        const token = await getToken();
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        await api.patch(`/drivers/${driverDetails.id}/status`, { status: newStatus });
    } catch (err: any) {
        showToast(err?.response?.data?.detail || 'Failed to update status', 'error');
        setOnline(online); // revert on error
    }
};

  const shareLiveLocation = async () => {
    if (!driverDetails?.id) {
      showToast('No driver profile linked to this account.', 'error');
      return;
    }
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

      // Get token for authorization
      const token = await getToken();
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      // Post location to the API
      await api.post(`/drivers/driver/${driverDetails.id}/location`, { latitude, longitude });

      showToast('Live location shared!', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Failed to share location', 'error');
    }
  };

  const Card = ({ title, icon, onPress }: { title: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) => (
    <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={onPress}>
      <View style={styles.cardIcon}>
        <Ionicons name={icon} size={20} color={colors.primaryDark} />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.inkSoft} />
    </TouchableOpacity>
  );

  if (!fontsLoaded) return null;

  const statusInfo =
    driverDetails?.status === 'busy'
      ? { label: 'Busy', bg: colors.warningSoft, fg: colors.warning }
      : driverDetails?.status === 'available'
      ? { label: 'Available', bg: colors.successSoft, fg: colors.success }
      : { label: 'Offline', bg: colors.dangerSoft, fg: colors.danger };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <LinearGradient colors={[colors.pageStart, colors.pageEnd]} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.headerText}>Welcome, {userDetails?.full_name || ''}</Text>
            {!driverProfileMissing && (
              <View style={styles.statusRow}>
                <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                  <View style={[styles.statusDot, { backgroundColor: statusInfo.fg }]} />
                  <Text style={[styles.statusText, { color: statusInfo.fg }]}>{statusInfo.label}</Text>
                </View>
                <Switch
                  value={online}
                  onValueChange={handleToggleAvailability}
                  trackColor={{ false: colors.lineStrong, true: colors.primarySoft }}
                  thumbColor={online ? colors.primary : '#f4f3f4'}
                />
              </View>
            )}
          </View>

          {driverProfileMissing && (
            <View style={styles.noticeCard}>
              <Ionicons name="information-circle-outline" size={20} color={colors.warning} />
              <Text style={styles.noticeText}>
                This account isn't linked to a driver profile yet. Some actions below won't work until an admin adds one.
              </Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Your Tasks</Text>

          <Card title="Assigned Orders" icon="clipboard-outline" onPress={() => router.push('/driver/assignedOrders')} />
          <Card title="Available Orders" icon="basket-outline" onPress={() => router.push('/driver/unassignedOrders')} />
          <Card title="Completed Deliveries" icon="checkmark-done-outline" onPress={() => router.push('/driver/deliveries')} />
          <Card title="Order Claims" icon="documents-outline" onPress={() => router.push('/driver/orderClaims')} />
          <Card title="Share Live Location" icon="location-outline" onPress={shareLiveLocation} />
        </ScrollView>

        <BottomNav variant="driver" active="home" />
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        position: 'relative', // Ensure relative positioning for absolute children
    },
    scrollContent: {
        padding: 16,
        paddingTop: 24,
        paddingBottom: 120, // Increased to avoid overlap with bottom menu
    },
    header: {
        marginBottom: 20,
    },
    headerText: {
        fontSize: 24,
        fontWeight: '800',
        color: colors.ink,
        letterSpacing: -0.4,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 13,
        fontWeight: '700',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: colors.ink,
        letterSpacing: -0.2,
        marginBottom: 12,
    },
    noticeCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        backgroundColor: colors.warningSoft,
        borderRadius: radius.lg,
        padding: 14,
        marginBottom: 20,
    },
    noticeText: {
        flex: 1,
        fontSize: 13,
        color: colors.warning,
        lineHeight: 18,
        fontWeight: '600',
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        padding: 16,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.line,
        marginBottom: 10,
        ...shadows.card,
    },
    cardIcon: {
        width: 40,
        height: 40,
        borderRadius: radius.sm,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    cardTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: colors.ink,
    },
});
