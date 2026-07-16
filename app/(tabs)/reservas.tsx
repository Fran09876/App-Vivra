import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import { EmptyState, ErrorState } from '../../components/ui/EmptyState';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Booking } from '../../types';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';

const { width: W } = Dimensions.get('window');

// Tarjeta de Reserva con Estética de Apple Wallet / Boleto Troquelado
function BookingTicket({ item }: { item: Booking }) {
  const { theme, isDark } = useVivraTheme();
  
  // Estatus badges
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmada':
        return { bg: vivra.maguey10, text: vivra.maguey };
      case 'completada':
        return { bg: vivra.cielo10, text: vivra.cielo };
      case 'cancelada':
      default:
        return { bg: vivra.terracota10, text: vivra.terracota };
    }
  };

  const statusColors = getStatusColor(item.estatus);
  const expImg = item.experiencia?.imagenes?.[0] || 'https://images.unsplash.com/photo-1585464231875?w=800';

  return (
    <View style={[styles.ticketContainer, shadows.md]}>
      {/* Parte superior del ticket */}
      <View style={[styles.ticketTop, { backgroundColor: theme.card }]}>
        <View style={styles.ticketHeader}>
          <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
            <Text style={[styles.statusText, { color: statusColors.text }]}>
              {item.estatus.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.ticketId, { color: theme.textMuted }]}>
            #{item._id.substring(item._id.length - 6).toUpperCase()}
          </Text>
        </View>

        <View style={styles.ticketContent}>
          <Image source={{ uri: expImg }} style={styles.ticketImg} />
          <View style={styles.ticketDetails}>
            <Text style={[styles.ticketTitle, { color: theme.text }]} numberOfLines={1}>
              {item.titulo_experiencia}
            </Text>
            <Text style={[styles.ticketMeta, { color: theme.textSecond }]}>
              📅 {item.fecha || 'Fecha por definir'}
            </Text>
            <Text style={[styles.ticketMeta, { color: theme.textSecond }]}>
              ⏰ {item.horario || 'Horario por definir'}
            </Text>
            <Text style={[styles.ticketMeta, { color: theme.textSecond }]}>
              👤 {item.personas} {item.personas === 1 ? 'persona' : 'personas'}
            </Text>
          </View>
        </View>
      </View>

      {/* Línea divisoria troquelada */}
      <View style={[styles.dividerContainer, { backgroundColor: theme.card }]}>
        {/* Círculo izquierdo punched */}
        <View style={[styles.notch, styles.notchLeft, { backgroundColor: theme.bg }]} />
        {/* Línea punteada */}
        <View style={[styles.dashedLine, { borderColor: isDark ? '#333' : '#E8E0D0' }]} />
        {/* Círculo derecho punched */}
        <View style={[styles.notch, styles.notchRight, { backgroundColor: theme.bg }]} />
      </View>

      {/* Parte inferior del ticket (Stub / QR) */}
      <View style={[styles.ticketBottom, { backgroundColor: theme.card }]}>
        <View style={styles.stubRow}>
          <View>
            <Text style={[styles.stubLabel, { color: theme.textMuted }]}>TOTAL PAGADO</Text>
            <Text style={[styles.stubValue, { color: vivra.terracota }]}>
              ${item.total_pago.toLocaleString('es-MX')} MXN
            </Text>
          </View>
          {/* Mock QR Code */}
          <View style={[styles.qrContainer, { borderColor: isDark ? '#444' : '#E8E0D0' }]}>
            <Image
              source={{ uri: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=' + item._id }}
              style={styles.qrImage}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export default function ReservasScreen() {
  const { theme } = useVivraTheme();
  const { isAuthenticated } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  const { data: bookings, isLoading, isError, refetch } = useQuery({
    queryKey: ['mis-reservas'],
    queryFn: async () => {
      const res = await api.get<Booking[]>('/mis-reservas');
      return res.data;
    },
    enabled: isAuthenticated,
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Mis Reservas</Text>
        </View>
        <EmptyState
          emoji="📅"
          title="Tus reservas aquí"
          subtitle="Inicia sesión para gestionar tus reservas de experiencias en Oaxaca"
          action={{ label: 'Iniciar sesión', onPress: () => router.push('/(onboarding)/auth') }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Mis Reservas</Text>
        <Text style={[styles.subtitle, { color: theme.textSecond }]}>
          Historial de viajes y experiencias confirmadas
        </Text>
      </View>

      {isLoading ? (
        <ListSkeleton count={2} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : !bookings || bookings.length === 0 ? (
        <EmptyState
          emoji="🧳"
          title="Sin reservas aún"
          subtitle="¿Listo para explorar? Agenda tu primera aventura auténtica en Oaxaca"
          action={{ label: 'Explorar experiencias', onPress: () => router.push('/explorar') }}
        />
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={vivra.terracota}
            />
          }
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
              <BookingTicket item={item} />
            </Animated.View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  title: { fontFamily: fonts.display, fontSize: fontSize['2xl'] },
  subtitle: { fontFamily: fonts.body, fontSize: fontSize.sm, color: vivra.cielo, marginTop: 2 },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: 120 },

  // Ticket styling
  ticketContainer: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  ticketTop: {
    padding: spacing.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: 9,
    fontFamily: fonts.bold,
    letterSpacing: 0.5,
  },
  ticketId: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
  },
  ticketContent: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  ticketImg: {
    width: 70,
    height: 70,
    borderRadius: radius.md,
  },
  ticketDetails: {
    flex: 1,
    gap: 2,
    justifyContent: 'center',
  },
  ticketTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    marginBottom: 2,
  },
  ticketMeta: {
    fontFamily: fonts.body,
    fontSize: fontSize.xs,
  },

  // Divider (troquelado)
  dividerContainer: {
    height: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  notch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    position: 'absolute',
    zIndex: 2,
  },
  notchLeft: {
    left: -10,
  },
  notchRight: {
    right: -10,
  },
  dashedLine: {
    width: '90%',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 1,
  },

  // Ticket bottom stub
  ticketBottom: {
    padding: spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  stubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stubLabel: {
    fontFamily: fonts.medium,
    fontSize: 9,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  stubValue: {
    fontFamily: fonts.display,
    fontSize: fontSize.lg,
  },
  qrContainer: {
    padding: 4,
    borderWidth: 1,
    borderRadius: radius.md,
    backgroundColor: '#fff',
  },
  qrImage: {
    width: 48,
    height: 48,
  },
});
