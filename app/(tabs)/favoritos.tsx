import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ImageBackground,
  Dimensions,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import { EmptyState, ErrorState } from '../../components/ui/EmptyState';
import { useAuthStore } from '../../store/authStore';
import { useFavoritesStore } from '../../store/favoritesStore';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Experience } from '../../types';
import { StarRating } from '../../components/ui/StarRating';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';

const { width: W } = Dimensions.get('window');

function FavoriteCard({ item, onToggleFav }: { item: Experience; onToggleFav: () => void }) {
  const { theme } = useVivraTheme();
  return (
    <Animated.View exiting={FadeOut} style={[styles.card, { backgroundColor: theme.card }, shadows.sm]}>
      <Pressable
        style={styles.cardPressable}
        onPress={() => {
          Haptics.selectionAsync();
          router.push(`/experiencia/${item._id}`);
        }}
      >
        {item.imagenes?.[0] ? (
          <ImageBackground source={{ uri: item.imagenes[0] }} style={styles.cardImage} imageStyle={{ borderRadius: 14 }}>
            {/* Heart button */}
            <TouchableOpacity
              style={[styles.favBtn, shadows.sm]}
              onPress={(e) => {
                e.stopPropagation();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onToggleFav();
              }}
            >
              <Text style={{ fontSize: 16, color: vivra.coral }}>❤️</Text>
            </TouchableOpacity>
          </ImageBackground>
        ) : (
          <View style={[styles.cardImage, { backgroundColor: vivra.maguey10, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }]}>
            <Text style={{ fontSize: 32 }}>🌿</Text>
            <TouchableOpacity
              style={[styles.favBtn, shadows.sm]}
              onPress={(e) => {
                e.stopPropagation();
                onToggleFav();
              }}
            >
              <Text style={{ fontSize: 16, color: vivra.coral }}>❤️</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={[styles.cardCat, { color: vivra.terracota }]}>{item.categoria}</Text>
          <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>{item.titulo}</Text>
          <Text style={[styles.cardLocation, { color: theme.textSecond }]} numberOfLines={1}>📍 {item.ubicacion}</Text>
          <View style={styles.cardBottom}>
            <StarRating value={4.8} size={11} />
            <Text style={[styles.cardPrice, { color: theme.text }]}>
              ${item.precio} <Text style={{ fontSize: 11, fontFamily: fonts.body, color: theme.textSecond }}>/persona</Text>
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function FavoritosScreen() {
  const { theme } = useVivraTheme();
  const { isAuthenticated } = useAuthStore();
  const { ids, toggle } = useFavoritesStore();

  const { data: experiences, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiencias'],
    queryFn: async () => {
      const res = await api.get<Experience[]>(API_ENDPOINTS.experiencias);
      return res.data;
    },
    enabled: isAuthenticated,
  });

  const favoriteExps = experiences?.filter((e) => ids.has(e._id)) ?? [];

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Favoritos</Text>
        </View>
        <EmptyState
          emoji="❤️"
          title="Guarda tus favoritos"
          subtitle="Inicia sesión para guardar las experiencias que más te gusten y planificar tu viaje"
          action={{ label: 'Iniciar sesión', onPress: () => router.push('/(onboarding)/auth') }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Favoritos</Text>
        <Text style={[styles.subtitle, { color: theme.textSecond }]}>
          {favoriteExps.length} experiencias guardadas
        </Text>
      </View>

      {isLoading ? (
        <ListSkeleton count={3} />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : favoriteExps.length === 0 ? (
        <EmptyState
          emoji="🌿"
          title="Sin favoritos aún"
          subtitle="Explora experiencias únicas de Oaxaca y guarda tus favoritas aquí"
          action={{ label: 'Explorar experiencias', onPress: () => router.push('/explorar') }}
        />
      ) : (
        <FlatList
          data={favoriteExps}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
              <FavoriteCard item={item} onToggleFav={() => toggle(item._id)} />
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
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: 100 },
  
  card: { borderRadius: radius.xl, overflow: 'hidden' },
  cardPressable: { flexDirection: 'row', padding: spacing.sm, gap: spacing.sm },
  cardImage: { width: 100, height: 100, borderRadius: 14, justifyContent: 'flex-start', alignItems: 'flex-end' },
  favBtn: {
    margin: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, justifyContent: 'center', gap: 2 },
  cardCat: { fontFamily: fonts.medium, fontSize: fontSize.xs - 1, textTransform: 'uppercase' },
  cardTitle: { fontFamily: fonts.bold, fontSize: fontSize.base },
  cardLocation: { fontFamily: fonts.body, fontSize: fontSize.xs },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  cardPrice: { fontFamily: fonts.bold, fontSize: fontSize.sm },
});
