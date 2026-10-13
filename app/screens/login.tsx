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
import { login, getUserDetails } from '../../lib/auth';
import { useRouter } from 'expo-router';
import { useToast } from '../../lib/Toast';
import { colors, radius, shadows } from '../../lib/theme';
import PasswordInput from '../../lib/PasswordInput';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null); // <-- Add this line
  const router = useRouter();
  const { showToast } = useToast();

  async function handleLogin() {
    if (!username || !password) {
      showToast('Enter your username and password.', 'error');
      return;
    }
    try {
      setLoading(true);
      const response = await login(username, password);

      const userDetails = await getUserDetails(response);

      // Save user details in state
      setUser(response); // <-- Save user info

      showToast('Welcome back!', 'success');

      if (userDetails.role === 'driver') {
        router.replace('/driver/home');
        return;
      }
      router.replace('/screens/home');
    } catch (err: any) {
      showToast(err?.message || 'Login failed. Please try again.', 'error');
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
            <Ionicons name="person" size={26} color={colors.primary} />
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Log in to continue shopping</Text>

          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor={colors.inkSoft}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
          <PasswordInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={colors.inkSoft}
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={styles.forgotLink}
            onPress={() => router.push('/screens/forgot-password')}
            hitSlop={8}
          >
            <Text style={styles.forgotLinkText}>Forgot password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.85}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Login'}</Text>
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  forgotLinkText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '600',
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
