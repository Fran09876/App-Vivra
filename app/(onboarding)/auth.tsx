import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';

import { VivraButton } from '../../components/ui/VivraButton';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius } from '../../lib/theme/spacing';
import { useVivraTheme } from '../../lib/theme';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import { getErrorMessage } from '../../lib/api/client';
import type { LoginResponse, UserRole } from '../../types';

const { height: SCREEN_H } = Dimensions.get('window');

// ─── Validation Schemas ───────────────────────────────────────────────────────
const loginSchema = z.object({
  email:    z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
});

const registerSchema = z.object({
  name:     z.string().min(2, 'El nombre es obligatorio'),
  email:    z.string().email('Email inválido'),
  password: z.string().min(8, 'Mínimo 8 caracteres'),
  role:     z.enum(['turista', 'prestador'] as const),
});

type LoginForm    = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

// ─── Shared Input Component ───────────────────────────────────────────────────
function VivraInput({
  label, error, ...props
}: { label: string; error?: string } & React.ComponentProps<typeof TextInput>) {
  const { theme } = useVivraTheme();
  const focused = useSharedValue(0);

  const borderStyle = useAnimatedStyle(() => ({
    borderColor: focused.value === 1
      ? vivra.terracota
      : error
      ? '#DC2626'
      : theme.border,
  }));

  return (
    <View style={styles.inputWrapper}>
      <Text style={[styles.inputLabel, { color: theme.textSecond }]}>{label}</Text>
      <Animated.View style={[styles.inputContainer, { backgroundColor: theme.inputBg }, borderStyle]}>
        <TextInput
          style={[styles.input, { color: theme.text }]}
          placeholderTextColor={theme.textMuted}
          onFocus={() => { focused.value = withTiming(1, { duration: 200 }); }}
          onBlur={()  => { focused.value = withTiming(0, { duration: 200 }); }}
          {...props}
        />
      </Animated.View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────
export default function AuthScreen() {
  const { t }    = useTranslation('auth');
  const { theme, isDark } = useVivraTheme();
  const setAuth  = useAuthStore(s => s.setAuth);
  const continueGuest = useAuthStore(s => s.continueAsGuest);

  const [mode,    setMode]    = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [role,    setRole]    = useState<'turista' | 'prestador'>('turista');

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', role: 'turista' },
  });

  // ─── Login ────────────────────────────────────────────────────────────────
  const handleLogin = async (data: LoginForm) => {
    try {
      setLoading(true);
      const res = await api.post<LoginResponse>(API_ENDPOINTS.login, data);
      await setAuth(res.data.token, res.data.role as UserRole);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (res.data.role === 'prestador' || res.data.role === 'admin') {
        router.replace('/(prestador)');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      loginForm.setError('email', { message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  // ─── Register ─────────────────────────────────────────────────────────────
  const handleRegister = async (data: RegisterForm) => {
    try {
      setLoading(true);
      await api.post(API_ENDPOINTS.registro, { ...data, role });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Auto-login tras registro
      const loginRes = await api.post<LoginResponse>(API_ENDPOINTS.login, {
        email:    data.email,
        password: data.password,
      });
      await setAuth(loginRes.data.token, loginRes.data.role as UserRole);
      if (loginRes.data.role === 'prestador') {
        router.replace('/(prestador)');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      registerForm.setError('email', { message: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    continueGuest();
    router.replace('/(tabs)');
  };

  const isLogin = mode === 'login';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header con branding */}
          <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.header}>
            <View style={styles.logoWrap}>
              <Text style={styles.logoText}>V</Text>
            </View>
            <Text style={[styles.appName, { color: theme.text }]}>Vivra</Text>
            <Text style={[styles.tagline, { color: theme.textSecond }]}>
              Vive la Vibra de Oaxaca
            </Text>
          </Animated.View>

          {/* Tabs Login / Registro */}
          <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.tabs}>
            {(['login', 'register'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.tab, mode === m && styles.tabActive]}
                onPress={() => { setMode(m); Haptics.selectionAsync(); }}
              >
                <Text style={[
                  styles.tabText,
                  { color: mode === m ? vivra.terracota : theme.textMuted },
                ]}>
                  {m === 'login' ? t('login') : t('register')}
                </Text>
              </TouchableOpacity>
            ))}
          </Animated.View>

          {/* Form */}
          <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.form}>
            {isLogin ? (
              <>
                <Controller
                  control={loginForm.control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <VivraInput
                      label={t('email')}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t('emailPlaceholder')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <Controller
                  control={loginForm.control}
                  name="password"
                  render={({ field, fieldState }) => (
                    <VivraInput
                      label={t('password')}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t('passwordPlaceholder')}
                      secureTextEntry
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <VivraButton
                  title={t('login')}
                  onPress={loginForm.handleSubmit(handleLogin)}
                  loading={loading}
                  fullWidth
                  size="lg"
                  style={styles.submitBtn}
                />
              </>
            ) : (
              <>
                <Controller
                  control={registerForm.control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <VivraInput
                      label={t('name')}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t('namePlaceholder')}
                      autoCapitalize="words"
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <Controller
                  control={registerForm.control}
                  name="email"
                  render={({ field, fieldState }) => (
                    <VivraInput
                      label={t('email')}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t('emailPlaceholder')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <Controller
                  control={registerForm.control}
                  name="password"
                  render={({ field, fieldState }) => (
                    <VivraInput
                      label={t('password')}
                      value={field.value}
                      onChangeText={field.onChange}
                      placeholder={t('passwordPlaceholder')}
                      secureTextEntry
                      error={fieldState.error?.message}
                    />
                  )}
                />

                {/* Selector de rol */}
                <Text style={[styles.roleLabel, { color: theme.textSecond }]}>
                  {t('registerAs')}
                </Text>
                <View style={styles.roleRow}>
                  {(['turista', 'prestador'] as const).map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.roleChip,
                        { borderColor: role === r ? vivra.terracota : theme.border },
                        role === r && { backgroundColor: vivra.terracota10 },
                      ]}
                      onPress={() => { setRole(r); Haptics.selectionAsync(); }}
                    >
                      <Text style={styles.roleEmoji}>{r === 'turista' ? '🧳' : '🏡'}</Text>
                      <Text style={[
                        styles.roleText,
                        { color: role === r ? vivra.terracota : theme.text },
                      ]}>
                        {t(r)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <VivraButton
                  title={t('register')}
                  onPress={registerForm.handleSubmit((d) => handleRegister({ ...d, role }))}
                  loading={loading}
                  fullWidth
                  size="lg"
                  style={styles.submitBtn}
                />
              </>
            )}
          </Animated.View>

          {/* Invitado */}
          <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.guestWrap}>
            <Text style={[styles.guestSep, { color: theme.textMuted }]}>— o —</Text>
            <TouchableOpacity onPress={handleGuest}>
              <Text style={[styles.guestText, { color: vivra.cielo }]}>
                {t('continueAsGuest')}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:         { flex: 1 },
  scroll:       { padding: spacing.lg, paddingBottom: spacing['2xl'] },
  header:       { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.lg },
  logoWrap: {
    width:           72,
    height:          72,
    borderRadius:    22,
    backgroundColor: vivra.maguey,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    12,
  },
  logoText:    { fontFamily: fonts.display, fontSize: 40, color: '#fff' },
  appName:     { fontFamily: fonts.display, fontSize: fontSize['3xl'], letterSpacing: -0.5 },
  tagline:     { fontFamily: fonts.body, fontSize: fontSize.sm, marginTop: 4, letterSpacing: 0.5 },

  tabs: {
    flexDirection: 'row',
    marginBottom:  spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(196,82,42,0.15)',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: spacing.sm,
  },
  tabActive: {
    borderBottomWidth: 2.5,
    borderBottomColor: vivra.terracota,
  },
  tabText: {
    fontFamily: fonts.bold,
    fontSize:   fontSize.base,
  },

  form:       { gap: spacing.md },
  inputWrapper: { gap: 6 },
  inputLabel:  { fontFamily: fonts.medium, fontSize: fontSize.sm },
  inputContainer: {
    borderWidth:  1.5,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height:       52,
    justifyContent: 'center',
  },
  input: {
    fontFamily: fonts.body,
    fontSize:   fontSize.base,
    flex:       1,
  },
  inputError: {
    fontFamily: fonts.body,
    fontSize:   fontSize.xs,
    color:      '#DC2626',
    marginTop:  2,
  },

  submitBtn:  { marginTop: spacing.sm },

  roleLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm, marginTop: spacing.xs },
  roleRow:   { flexDirection: 'row', gap: spacing.sm },
  roleChip: {
    flex:         1,
    alignItems:   'center',
    borderWidth:  1.5,
    borderRadius: radius.md,
    padding:      spacing.md,
    gap:          6,
  },
  roleEmoji: { fontSize: 26 },
  roleText:  { fontFamily: fonts.medium, fontSize: fontSize.sm },

  guestWrap:  { alignItems: 'center', marginTop: spacing.xl, gap: spacing.sm },
  guestSep:   { fontFamily: fonts.body, fontSize: fontSize.sm },
  guestText:  { fontFamily: fonts.bold, fontSize: fontSize.base },
});
