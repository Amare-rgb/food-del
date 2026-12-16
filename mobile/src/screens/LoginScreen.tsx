import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, FONTS } from '../utils/theme';

// ✅ Simple email regex — catches obvious typos before hitting the server
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginScreen = ({ route, navigation }: any) => {
  const [email, setEmail] = useState(route?.params?.prefillEmail || '');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(
    route?.params?.notice || null
  );

  const { login, register } = useApp();

  useEffect(() => {
    if (route?.params?.prefillEmail) {
      setEmail(route.params.prefillEmail);
      setIsLogin(true);
      setErrorMsg(null);
    }
    if (route?.params?.notice) {
      setBannerNotice(route.params.notice);
    }
  }, [route?.params?.prefillEmail, route?.params?.notice]);

  // ═══════════════════════════════════════════
  // SUBMIT
  // ═══════════════════════════════════════════
  const handleSubmit = async () => {
    setErrorMsg(null);
    // ─── Validate ───
    if (!email.trim() || !password) {
      const msg = 'Please fill email and password';
      setErrorMsg(msg);
      return Alert.alert('Error', msg);
    }
    if (!EMAIL_RE.test(email.trim())) {
      const msg = 'Please enter a valid email address';
      setErrorMsg(msg);
      return Alert.alert('Error', msg);
    }
    if (!isLogin && !name.trim()) {
      const msg = 'Please enter your full name';
      setErrorMsg(msg);
      return Alert.alert('Error', msg);
    }
    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters';
      setErrorMsg(msg);
      return Alert.alert('Error', msg);
    }

    setLoading(true);
    try {
      let loggedInUser;

      if (isLogin) {
        console.log('🔐 Attempting login for:', email);
        loggedInUser = await login(email.trim().toLowerCase(), password);
      } else {
        console.log('📝 Attempting register for:', email);
        loggedInUser = await register(
          name.trim(),
          email.trim().toLowerCase(),
          password,
          phone.trim() || undefined
        );
      }

      console.log('✅ Auth success:', loggedInUser);

      // ✅ Normalize role — backend sends lowercase, but be safe
      const role = (loggedInUser.role || '').toLowerCase();
      const isAdmin = role === 'admin';
      const isSeller = role === 'seller';
      const isCourier = role === 'courier' || role === 'rider';

      Alert.alert(
        isAdmin
          ? 'Admin dashboard moved'
          : isSeller
          ? 'Welcome Seller 🏪'
          : isCourier
          ? 'Welcome Rider 🛵'
          : 'Welcome 👋',
        isAdmin
          ? 'Admin features are now available in the standalone web dashboard.'
          : `Signed in as ${loggedInUser.name}\nRole: ${role || 'customer'}`
      );
      // ✅ No manual navigation — AppNavigator re-renders on `user` change
    } catch (err: any) {
      console.error('❌ Auth Error:', err);
      console.error('❌ Response:', err?.response?.data);
      console.error('❌ Status:', err?.response?.status);

      let message = 'Something went wrong. Please try again.';

      if (err?.response) {
        message =
          err.response.data?.message ||
          err.response.data?.error ||
          `Server error (${err.response.status})`;
      } else if (err?.request) {
        message =
          'Cannot reach the server.\n\n' +
          '1. Is your backend running?\n' +
          '2. Is API_URL correct in utils/api.ts?';
      } else {
        message = err?.message || message;
      }

      setErrorMsg(message);
      Alert.alert(isLogin ? 'Login Failed' : 'Signup Failed', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {navigation?.canGoBack?.() ? (
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.dark} />
            </TouchableOpacity>
          ) : null}

          {/* ✅ Logo with graceful fallback */}
          <Image
            source={require('../public/logo.jpeg')}
            style={styles.logoImage}
            resizeMode="contain"
            // If the file is missing, Metro crashes — see note below
          />

          <Text style={styles.title}>
            {isLogin ? 'Welcome Back' : 'Create Customer Account'}
          </Text>
          <Text style={styles.subtitle}>
            {isLogin
              ? 'Sign in with your Student, Seller, Rider, or Admin account'
              : 'Sign up as a student or customer to order on campus'}
          </Text>

          {bannerNotice ? (
            <View style={styles.noticeBanner}>
              <Ionicons name="checkmark-circle" size={18} color="#15803D" />
              <Text style={styles.noticeText}>{bannerNotice}</Text>
            </View>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color="#B91C1C" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Name (register only) */}
          {!isLogin && (
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color={COLORS.gray} />
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                placeholderTextColor={COLORS.gray}
                editable={!loading}
              />
            </View>
          )}

          {/* Phone (register only) */}
          {!isLogin && (
            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={20} color={COLORS.gray} />
              <TextInput
                style={styles.input}
                placeholder="Phone (optional)"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholderTextColor={COLORS.gray}
                editable={!loading}
              />
            </View>
          )}

          {/* Email */}
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color={COLORS.gray} />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="email"
              textContentType="emailAddress"
              placeholderTextColor={COLORS.gray}
              editable={!loading}
            />
          </View>

          {/* Password */}
          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.gray} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="password"
              textContentType="password"
              placeholderTextColor={COLORS.gray}
              editable={!loading}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={COLORS.gray}
              />
            </TouchableOpacity>
          </View>

          {/* Submit */}
          {password !== password.trim() ? (
            <TouchableOpacity
              onPress={() => setPassword(password.trim())}
              style={styles.spaceHintRow}
            >
              <Ionicons name="warning-outline" size={16} color="#B45309" />
              <Text style={styles.spaceHintText}>
                Password has leading/trailing spaces — tap here to remove them
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[styles.button, loading && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.buttonText}>
                {isLogin ? 'Sign In' : 'Sign Up'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Toggle Login / Customer Register */}
          <TouchableOpacity
            onPress={() => {
              setIsLogin(!isLogin);
              setErrorMsg(null);
              setName('');
              setPhone('');
            }}
            disabled={loading}
          >
            <Text style={styles.switchText}>
              {isLogin
                ? "Don't have a customer account? "
                : 'Already have an account? '}
              <Text style={styles.switchLink}>
                {isLogin ? 'Customer Sign Up' : 'Sign In'}
              </Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.white },
  container: { flex: 1, backgroundColor: COLORS.white },
  content: {
    flexGrow: 1,
    padding: SIZES.lg,
    justifyContent: 'center',
  },
  logoImage: {
    width: 120,
    height: 120,
    alignSelf: 'center',
    marginBottom: SIZES.md,
    borderRadius: 60,
  },
  title: {
    ...FONTS.h1,
    color: COLORS.dark,
    textAlign: 'center',
    marginBottom: SIZES.sm,
  },
  subtitle: {
    ...FONTS.body,
    color: COLORS.gray,
    textAlign: 'center',
    marginBottom: SIZES.xl,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
    borderRadius: SIZES.radius,
    paddingHorizontal: SIZES.md,
    marginBottom: SIZES.md,
    height: 55,
  },
  input: {
    flex: 1,
    marginLeft: SIZES.sm,
    ...FONTS.body,
    color: COLORS.dark,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: SIZES.md,
    borderRadius: SIZES.radius,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SIZES.md,
    marginBottom: SIZES.md,
    height: 52,
  },
  buttonText: { ...FONTS.h4, color: COLORS.white },
  switchText: { ...FONTS.body, color: COLORS.gray, textAlign: 'center' },
  switchLink: { color: COLORS.primary, fontWeight: '600' },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SIZES.sm,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    padding: 12,
    borderRadius: 12,
    marginBottom: SIZES.md,
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#15803D' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
    marginBottom: SIZES.md,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  spaceHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: SIZES.sm,
  },
  spaceHintText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#B45309',
  },
});

export default LoginScreen;