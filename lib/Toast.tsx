// lib/Toast.tsx
// Lightweight in-app toast notification, replacing native Alert.alert for
// non-blocking feedback (errors, confirmations). Auto-dismisses, tap to
// dismiss early. No extra dependencies — built on RN's Animated API.
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows } from './theme';

type ToastType = 'success' | 'error' | 'info';

type ToastState = {
  visible: boolean;
  message: string;
  type: ToastType;
};

type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const ICONS: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
  success: 'checkmark-circle',
  error: 'alert-circle',
  info: 'information-circle',
};

const TONES: Record<ToastType, { bg: string; fg: string }> = {
  success: { bg: colors.success, fg: '#fff' },
  error: { bg: colors.danger, fg: '#fff' },
  info: { bg: colors.ink, fg: '#fff' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '', type: 'info' });
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, { toValue: -100, duration: 220, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => setToast((t) => ({ ...t, visible: false })));
  }, [translateY, opacity]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ visible: true, message, type });
      translateY.setValue(-100);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 260, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start();
      timerRef.current = setTimeout(hide, 3200);
    },
    [translateY, opacity, hide]
  );

  const tone = TONES[toast.type];

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast.visible && (
        <SafeAreaView style={styles.wrapper} edges={['top']} pointerEvents="box-none">
          <Animated.View
            style={[styles.toast, { backgroundColor: tone.bg, transform: [{ translateY }], opacity }]}
          >
            <TouchableOpacity style={styles.content} activeOpacity={0.9} onPress={hide}>
              <Ionicons name={ICONS[toast.type]} size={20} color={tone.fg} />
              <Text style={[styles.message, { color: tone.fg }]} numberOfLines={3}>
                {toast.message}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </SafeAreaView>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
    alignItems: 'center',
  },
  toast: {
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: radius.lg,
    width: '92%',
    maxWidth: 520,
    ...shadows.raised,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  message: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
});
