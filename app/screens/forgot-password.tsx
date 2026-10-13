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
import { useRouter } from 'expo-router';
import { requestPasswordReset, resetPassword } from '../../lib/auth';
import { useToast } from '../../lib/Toast';
import { getErrorMessage } from '../../lib/errors';
import { colors, radius, shadows } from '../../lib/theme';
import PasswordInput from '../../lib/PasswordInput';

const MIN_PASSWORD_LENGTH = 8;

export default function ForgotPassword() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSendCode() {
    if (!email.trim()) {
      showToast('Enter the email address on your account.', 'error');
      return;
    }
    try {
      setLoading(true);
      await requestPasswordReset(email);
      setStep('reset');
      showToast('If that email has an account, a code is on its way.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not send the code. Please try again.'), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      setLoading(true);
      await requestPasswordReset(email);
      showToast('If that email has an account, a new code is on its way.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not resend the code.'), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (code.trim().length !== 6) {
      showToast('Enter the 6-digit code from your email.', 'error');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      showToast(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`, 'error');
      return;
    }
    if (password !== confirm) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    try {
      setLoading(true);
      await resetPassword(email, code, password);
      showToast('Password updated. Please log in.', 'success');
      router.replace('/screens/login');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not reset your password.'), 'error');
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
            <Ionicons name="key-outline" size={26} color={colors.primary} />
          </View>
          <Text style={styles.title}>Reset Password</Text>

          {step === 'email' ? (
            <>
              <Text style={styles.subtitle}>
                Enter your account email and we will send you a 6-digit code.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={colors.inkSoft}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                activeOpacity={0.85}
                onPress={handleSendCode}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Sending...' : 'Send Code'}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.subtitle}>
                Enter the code we sent to {email.trim()} and choose a new password.
              </Text>
              <TextInput
                style={[styles.input, styles.codeInput]}
                placeholder="6-digit code"
                placeholderTextColor={colors.inkSoft}
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
              />
              <PasswordInput
                style={styles.input}
                placeholder="New password"
                placeholderTextColor={colors.inkSoft}
                value={password}
                onChangeText={setPassword}
              />
              <PasswordInput
                style={styles.input}
                placeholder="Confirm new password"
                placeholderTextColor={colors.inkSoft}
                value={confirm}
                onChangeText={setConfirm}
              />
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                activeOpacity={0.85}
                onPress={handleReset}
                disabled={loading}
              >
                <Text style={styles.buttonText}>{loading ? 'Updating...' : 'Reset Password'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.linkRow} onPress={handleResend} disabled={loading} hitSlop={8}>
                <Text style={styles.linkText}>Did not get a code? Resend</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={[styles.button, styles.backButton]}
            activeOpacity={0.85}
            onPress={() => router.replace('/screens/login')}
          >
            <Text style={[styles.buttonText, styles.backButtonText]}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.06)' },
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
  codeInput: { letterSpacing: 6, fontWeight: '700', textAlign: 'center', fontSize: 20 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonDisabled: { opacity: 0.6 },
  backButton: { backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.line },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  backButtonText: { color: colors.inkMid },
  linkRow: { alignSelf: 'center', marginTop: 14 },
  linkText: { color: colors.primaryDark, fontSize: 13, fontWeight: '600' },
});
