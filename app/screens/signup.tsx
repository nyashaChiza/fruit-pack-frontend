// app/(auth)/signup.tsx
import { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import api from '../../lib/api';
import { router } from 'expo-router';
import { useToast } from '../../lib/Toast';
import { getErrorMessage } from '../../lib/errors';
import { colors, radius, shadows } from '../../lib/theme';
import PasswordInput from '../../lib/PasswordInput';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();
  // Only flag a mismatch once they've started typing the confirmation.
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  async function handleSignup() {
    if (!email || !password || !confirmPassword || !username || !fullName) {
      showToast('Please fill in all fields.', 'error');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      showToast('Enter a valid email address.', 'error');
      return;
    }
    if (password.length < 8) {
      showToast('Password must be at least 8 characters.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }

    try {
      setLoading(true);
      const payload = {
        email: email.trim(),
        username: username.trim(),
        full_name: fullName.trim(),
        password,
        is_active: true,
      };
      await api.post('users/', payload);
      showToast('Account created! You can now log in.', 'success');
      router.replace('/screens/login');
    } catch (e: any) {
      showToast(getErrorMessage(e, 'Signup failed. Please try again.'), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={[colors.heroStart, colors.heroEnd]} style={{ flex: 1 }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.overlay} />

        <View style={styles.card}>
          <View style={styles.logoCircle}>
            <Ionicons name="person-add" size={24} color={colors.primary} />
          </View>
          <Text style={styles.title}>Create Your Account</Text>
          <Text style={styles.subtitle}>Join Fruit-Pack in a few seconds</Text>

          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor={colors.inkSoft}
            value={fullName}
            onChangeText={setFullName}
          />
          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor={colors.inkSoft}
            value={username}
            onChangeText={setUsername}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.inkSoft}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <PasswordInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.inkSoft}
            value={password}
            onChangeText={setPassword}
          />
          <PasswordInput
            style={[styles.input, passwordsMismatch && styles.inputError]}
            placeholder="Confirm Password"
            placeholderTextColor={colors.inkSoft}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          {passwordsMismatch && <Text style={styles.errorText}>Passwords do not match</Text>}

          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.85}
            onPress={handleSignup}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Signing up...' : 'Sign Up'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.backButton]}
            activeOpacity={0.85}
            onPress={() => router.push('/')}
          >
            <Text style={[styles.buttonText, styles.backButtonText]}>Back</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 28,
    width: '86%',
    ...shadows.raised,
  },
  logoCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 22,
  },
  input: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: radius.sm,
    marginBottom: 12,
    fontSize: 16,
    color: colors.ink,
  },
  inputError: {
    borderColor: colors.danger,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    marginTop: -6,
    marginBottom: 10,
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: 10,
  },
  backButton: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  backButtonText: {
    color: colors.inkMid,
  },
});
