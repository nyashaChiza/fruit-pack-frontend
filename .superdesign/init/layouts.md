# Layout components

Root layout (fonts, toast + cart providers, Stack navigator), bottom navigation and the gradient page background.

### `app/_layout.tsx`

```tsx
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useFonts, Poppins_400Regular } from '@expo-google-fonts/poppins';
import { CartProvider } from '../lib/CartContext';
import { ToastProvider } from '../lib/Toast';
// Registers the background location task; must run at app start.
import '../lib/locationTask';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    MyFont: require('../app/static/fonts/Inter-VariableFont_opsz,wght.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <ToastProvider>
      <CartProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </CartProvider>
    </ToastProvider>
  );
}
```

### `lib/BottomNav.tsx`

```tsx
// lib/BottomNav.tsx
// Shared bottom navigation bar: a floating pill card with an expanding
// active-tab indicator. Presentational only — navigation targets and
// logout behavior are identical to the previous inline nav blocks.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { logout } from './auth';
import { colors, radius, shadows } from './theme';

type CustomerTab = 'home' | 'cart' | 'orders';

type Props = {
  variant?: 'customer' | 'driver';
  active?: CustomerTab | null;
};

export default function BottomNav({ variant = 'customer', active = null }: Props) {
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/screens/login');
  };

  const Item = ({
    icon,
    activeIcon,
    label,
    isActive,
    onPress,
    muted = false,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
    label: string;
    isActive?: boolean;
    onPress: () => void;
    muted?: boolean;
  }) => (
    <TouchableOpacity
      style={[styles.item, isActive && styles.itemActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Ionicons
        name={isActive ? activeIcon : icon}
        size={21}
        color={isActive ? colors.primaryDark : muted ? colors.lineStrong : colors.inkSoft}
      />
      {isActive && <Text style={styles.labelActive}>{label}</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.container}>
        {variant === 'customer' ? (
          <>
            <Item
              icon="home-outline"
              activeIcon="home"
              label="Home"
              isActive={active === 'home'}
              onPress={() => router.push('/screens/home')}
            />
            <Item
              icon="cart-outline"
              activeIcon="cart"
              label="Cart"
              isActive={active === 'cart'}
              onPress={() => router.push('/screens/cart')}
            />
            <Item
              icon="receipt-outline"
              activeIcon="receipt"
              label="Orders"
              isActive={active === 'orders'}
              onPress={() => router.push('/screens/orders')}
            />
            <Item
              icon="log-out-outline"
              activeIcon="log-out"
              label="Logout"
              muted
              onPress={handleLogout}
            />
          </>
        ) : (
          <>
            <Item
              icon="home-outline"
              activeIcon="home"
              label="Home"
              isActive={active === 'home'}
              onPress={() => router.push('/driver/home')}
            />
            <Item
              icon="log-out-outline"
              activeIcon="log-out"
              label="Logout"
              muted
              onPress={handleLogout}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 24,
    zIndex: 100,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 8,
    ...shadows.raised,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    gap: 6,
  },
  itemActive: {
    backgroundColor: colors.primarySoft,
    flexGrow: 1,
  },
  labelActive: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
```

### `app/components/GradientBackground.tsx`

```tsx
// components/GradientBackground.tsx
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Props = {
  children: React.ReactNode;
  style?: ViewStyle;
};

const GradientBackground = ({ children, style }: Props) => {
  return (
    <LinearGradient
      colors={['#4dd179', '#1abc9c']}
      style={[styles.container, style]}
    >
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 50,
  },
});

export default GradientBackground;
```
