import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import i18n from '../../locales/i18n';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import { useAuthStore } from '../../store/authStore';
import { VivraAvatar } from '../../components/ui/VivraAvatar';
import { VivraButton } from '../../components/ui/VivraButton';

function MenuItem({ icon, label, onPress, danger = false, rightEl }: {
  icon: string; label: string; onPress?: () => void; danger?: boolean; rightEl?: React.ReactNode;
}) {
  const { theme } = useVivraTheme();
  return (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: theme.border }]}
      onPress={onPress}
    >
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={[styles.menuLabel, { color: danger ? '#DC2626' : theme.text }]}>{label}</Text>
      {rightEl || <Text style={{ color: theme.textMuted, fontSize: 18 }}>›</Text>}
    </TouchableOpacity>
  );
}

export default function PerfilScreen() {
  const { t }  = useTranslation('auth');
  const { theme, isDark } = useVivraTheme();
  const { user, role, isAuthenticated, logout } = useAuthStore();
  const [lang, setLang] = useState<'es' | 'en'>(i18n.language as 'es' | 'en');

  const handleLogout = () => {
    Alert.alert(t('logout'), t('logoutConfirm'), [
      { text: t('cancel', { ns: 'common' }), style: 'cancel' },
      {
        text: t('logout'),
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace('/(onboarding)/auth');
        },
      },
    ]);
  };

  const toggleLang = () => {
    const next = lang === 'es' ? 'en' : 'es';
    setLang(next);
    i18n.changeLanguage(next);
    Haptics.selectionAsync();
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Perfil</Text>
        </View>
        <View style={styles.guestWrap}>
          <Text style={{ fontSize: 64, marginBottom: 16 }}>👤</Text>
          <Text style={[styles.guestTitle, { color: theme.text }]}>Crea tu cuenta</Text>
          <Text style={[styles.guestSub, { color: theme.textSecond }]}>
            Guarda favoritos, gestiona reservas y personaliza tu experiencia Vivra
          </Text>
          <VivraButton
            title="Iniciar sesión"
            onPress={() => router.push('/(onboarding)/auth')}
            fullWidth
            size="lg"
            style={styles.guestBtn}
          />
          <VivraButton
            title="Crear cuenta"
            onPress={() => router.push('/(onboarding)/auth')}
            variant="outline"
            fullWidth
            size="lg"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Perfil</Text>
      </View>

      {/* User card */}
      <View style={[styles.userCard, { backgroundColor: theme.card }, shadows.md]}>
        <VivraAvatar name={user?.person?.name} size="lg" />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: theme.text }]}>
            {user?.person?.name ?? 'Usuario'}
          </Text>
          <Text style={[styles.userEmail, { color: theme.textSecond }]}>
            {user?.email}
          </Text>
          <View style={[styles.roleBadge, { backgroundColor: vivra.terracota10 }]}>
            <Text style={[styles.roleText, { color: vivra.terracota }]}>
              {role === 'turista' ? '🧳 Turista' : role === 'prestador' ? '🏡 Prestador' : '⚙️ Admin'}
            </Text>
          </View>
        </View>
      </View>

      {/* Menu */}
      <View style={[styles.menuSection, { backgroundColor: theme.card }]}>
        <MenuItem
          icon="🌐"
          label={`Idioma: ${lang === 'es' ? 'Español 🇲🇽' : 'English 🇺🇸'}`}
          rightEl={
            <Switch
              value={lang === 'en'}
              onValueChange={toggleLang}
              trackColor={{ true: vivra.terracota, false: vivra.arena }}
              thumbColor="#fff"
            />
          }
        />
        <MenuItem icon="🔔" label="Notificaciones"  onPress={() => {}} />
        <MenuItem icon="🔒" label="Seguridad y privacidad" onPress={() => {}} />
        <MenuItem icon="❓" label="Ayuda y soporte"  onPress={() => {}} />
        {(role === 'prestador' || role === 'admin') && (
          <MenuItem
            icon="🏡"
            label="Panel de prestador"
            onPress={() => router.push('/(prestador)')}
          />
        )}
      </View>

      <View style={[styles.menuSection, { backgroundColor: theme.card }]}>
        <MenuItem icon="🚪" label="Cerrar sesión" onPress={handleLogout} danger />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.md,
  },
  title: { fontFamily: fonts.display, fontSize: fontSize['2xl'] },

  guestWrap: {
    flex:    1,
    alignItems: 'center',
    padding: spacing.xl,
    gap:     spacing.sm,
  },
  guestTitle: { fontFamily: fonts.display, fontSize: fontSize['2xl'], textAlign: 'center' },
  guestSub:   { fontFamily: fonts.body, fontSize: fontSize.base, textAlign: 'center', lineHeight: 22 },
  guestBtn:   { marginTop: spacing.lg },

  userCard: {
    flexDirection: 'row',
    alignItems:    'center',
    marginHorizontal: spacing.lg,
    padding:          spacing.md,
    borderRadius:     radius.xl,
    gap:              spacing.md,
    marginBottom:     spacing.md,
  },
  userInfo: { flex: 1, gap: 4 },
  userName: { fontFamily: fonts.bold, fontSize: fontSize.lg },
  userEmail: { fontFamily: fonts.body, fontSize: fontSize.sm },
  roleBadge: {
    alignSelf:     'flex-start',
    borderRadius:  radius.full,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical:   spacing.xs,
    marginTop:     4,
  },
  roleText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  menuSection: {
    marginHorizontal: spacing.lg,
    borderRadius:     radius.xl,
    marginBottom:     spacing.sm,
    overflow:         'hidden',
  },
  menuItem: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.md,
    borderBottomWidth: 0.5,
    gap:               spacing.sm,
  },
  menuIcon:  { fontSize: 22, width: 30 },
  menuLabel: { flex: 1, fontFamily: fonts.medium, fontSize: fontSize.base },
});
