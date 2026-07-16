import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Experience, Booking } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { VivraButton } from '../../components/ui/VivraButton';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import { EmptyState } from '../../components/ui/EmptyState';

function StatCard({ value, label, emoji, color }: { value: string; label: string; emoji: string; color: string }) {
  const { theme } = useVivraTheme();
  return (
    <View style={[styles.statCard, { backgroundColor: theme.card }, shadows.sm]}>
      <Text style={{ fontSize: 28, marginBottom: 4 }}>{emoji}</Text>
      <Text style={[styles.statValue, { color }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.textSecond }]}>{label}</Text>
    </View>
  );
}

function ExperienceRow({ item }: { item: Experience }) {
  const { theme } = useVivraTheme();
  return (
    <TouchableOpacity
      style={[styles.expRow, { backgroundColor: theme.card }, shadows.sm]}
      onPress={() => {
        Haptics.selectionAsync();
        router.push(`/experiencia/${item._id}`);
      }}
    >
      <View style={styles.expRowLeft}>
        <Text style={[styles.expRowTitle, { color: theme.text }]} numberOfLines={1}>{item.titulo}</Text>
        <Text style={[styles.expRowCat, { color: vivra.terracota }]}>{item.categoria}</Text>
        <View style={styles.expRowMeta}>
          <Text style={[styles.expRowPrice, { color: theme.textSecond }]}>
            ${item.precio.toLocaleString('es-MX')}
          </Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: item.status === 'activa' ? vivra.maguey10 : vivra.terracota10 }
          ]}>
            <Text style={{ fontSize: 9, fontFamily: fonts.bold, color: item.status === 'activa' ? vivra.maguey : vivra.terracota }}>
              {item.status.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
      <Text style={{ color: theme.textMuted, fontSize: 20 }}>›</Text>
    </TouchableOpacity>
  );
}

function BookingRow({ item }: { item: Booking }) {
  const { theme } = useVivraTheme();
  return (
    <View style={[styles.bookingRow, { backgroundColor: theme.card }, shadows.sm]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.bookingTitle, { color: theme.text }]} numberOfLines={1}>
          {item.titulo_experiencia}
        </Text>
        <Text style={{ fontSize: 11, fontFamily: fonts.body, color: theme.textSecond }}>
          👤 {item.personas} pers · 📅 {item.fecha} ({item.horario})
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontFamily: fonts.bold, fontSize: fontSize.sm, color: vivra.maguey }}>
          +${item.total_pago.toLocaleString('es-MX')}
        </Text>
        <Text style={{ fontSize: 9, fontFamily: fonts.medium, color: theme.textMuted }}>
          CONFIRMADA
        </Text>
      </View>
    </View>
  );
}

export default function PrestadorDashboard() {
  const { theme } = useVivraTheme();
  const { user, logout } = useAuthStore();

  const { data: experiences, isLoading: loadingExps } = useQuery({
    queryKey: ['mis-experiencias'],
    queryFn: async () => {
      const res = await api.get<Experience[]>(API_ENDPOINTS.misExperiencias);
      return res.data;
    },
  });

  // Query para obtener reservas recibidas por sus experiencias
  const { data: receivedBookings, isLoading: loadingBookings } = useQuery({
    queryKey: ['reservas-recibidas'],
    queryFn: async () => {
      const res = await api.get<Booking[]>('/reservas-recibidas');
      return res.data;
    },
  });

  const totalExps = experiences?.length ?? 0;
  const activas   = experiences?.filter(e => e.status === 'activa').length ?? 0;
  const totalBookings = receivedBookings?.length ?? 0;
  
  // Calcular ganancias totales del prestador
  const totalEarnings = receivedBookings?.reduce((sum, b) => sum + b.total_pago, 0) ?? 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: theme.textSecond }]}>Panel de control</Text>
            <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
              {user?.person?.name ?? 'Prestador'} 🏡
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => router.replace('/(tabs)')}
            >
              <Text style={{ fontSize: 20 }}>🏠</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={async () => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                await logout();
                router.replace('/(onboarding)/auth');
              }}
            >
              <Text style={{ fontSize: 20 }}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.statsGrid}>
          <StatCard value={`${totalExps}`}  label="Experiencias"    emoji="🗺️"  color={vivra.terracota} />
          <StatCard value={`${activas}`}    label="Activas"         emoji="✅"  color={vivra.maguey} />
          <StatCard value={`${totalBookings}`} label="Reservas"     emoji="📅"  color={vivra.cielo} />
          <StatCard value={`$${totalEarnings.toLocaleString('es-MX')}`} label="Ingresos" emoji="💰" color={vivra.cempasuchil} />
        </Animated.View>

        {/* Reservas Recibidas */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={{ marginBottom: spacing.md }}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Reservas Recibidas</Text>
          </View>
          <View style={styles.expList}>
            {loadingBookings ? (
              <ListSkeleton count={1} />
            ) : !receivedBookings || receivedBookings.length === 0 ? (
              <View style={[styles.emptyBox, { backgroundColor: theme.card }]}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>📅</Text>
                <Text style={{ fontFamily: fonts.bold, fontSize: fontSize.sm, color: theme.textSecond }}>Sin reservas aún</Text>
                <Text style={{ fontFamily: fonts.body, fontSize: 11, color: theme.textMuted, textAlign: 'center' }}>
                  Cuando los turistas agenden tus tours aparecerán aquí.
                </Text>
              </View>
            ) : (
              receivedBookings.map((booking) => (
                <BookingRow key={booking._id} item={booking} />
              ))
            )}
          </View>
        </Animated.View>

        {/* Mis Experiencias */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Mis Experiencias</Text>
            <VivraButton
              title="+ Nueva"
              onPress={() => router.push('/(prestador)/nueva-experiencia')}
              size="sm"
              variant="primary"
            />
          </View>

          <View style={styles.expList}>
            {loadingExps ? (
              <ListSkeleton count={2} />
            ) : !experiences || experiences.length === 0 ? (
              <EmptyState
                emoji="🗺️"
                title="Sin experiencias"
                subtitle="Crea tu primera experiencia para empezar a recibir turistas"
                action={{
                  label: '+ Crear experiencia',
                  onPress: () => router.push('/(prestador)/nueva-experiencia'),
                }}
              />
            ) : (
              experiences.map((exp, i) => (
                <Animated.View key={exp._id} entering={FadeInDown.delay(i * 40).springify()}>
                  <ExperienceRow item={exp} />
                </Animated.View>
              ))
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.md,
  },
  greeting: { fontFamily: fonts.body, fontSize: fontSize.sm },
  title:    { fontFamily: fonts.display, fontSize: fontSize['2xl'], maxWidth: W * 0.6 },
  headerBtn:  { padding: spacing.sm },

  statsGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap:           spacing.sm,
  },
  statCard: {
    width:          '47%',
    borderRadius:   radius.xl,
    padding:        spacing.md,
    alignItems:     'center',
  },
  statValue: { fontFamily: fonts.display, fontSize: fontSize.md, marginTop: 4 },
  statLabel: { fontFamily: fonts.body, fontSize: fontSize.xs, marginTop: 2 },

  sectionHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom:   spacing.sm,
    marginTop: spacing.md,
  },
  sectionTitle: { fontFamily: fonts.display, fontSize: fontSize.lg },

  expList: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  expRow: {
    flexDirection:  'row',
    alignItems:     'center',
    borderRadius:   radius.xl,
    padding:        spacing.md,
    gap:            spacing.sm,
  },
  expRowLeft:   { flex: 1, gap: 3 },
  expRowTitle:  { fontFamily: fonts.bold, fontSize: fontSize.base },
  expRowCat:    { fontFamily: fonts.medium, fontSize: fontSize.xs, textTransform: 'uppercase' },
  expRowMeta:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  expRowPrice:  { fontFamily: fonts.body, fontSize: fontSize.sm },
  statusBadge:  { borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2 },

  // Booking rows
  bookingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  bookingTitle: { fontFamily: fonts.bold, fontSize: fontSize.sm },
  emptyBox: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: 4,
  },
});
