import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  Pressable,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import MapView, { Marker } from 'react-native-maps';
import Animated, {
  FadeInDown,
  FadeIn,
  FadeOut,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Experience } from '../../types';
import { VivraChip } from '../../components/ui/VivraChip';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import { EmptyState, ErrorState } from '../../components/ui/EmptyState';
import { StarRating } from '../../components/ui/StarRating';

const { width: W, height: H } = Dimensions.get('window');

const CATEGORIES = [
  'Todas', 'Senderismo', 'Artesanías', 'Gastronomía', 'Mezcal',
  'Cultura', 'Naturaleza', 'Fotografía', 'Tradición', 'Temazcal'
];

// Coordenadas iniciales para Oaxaca de Juárez
const INITIAL_REGION = {
  latitude: 17.0732,
  longitude: -96.7266,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

// Coordenadas simuladas para las experiencias (ya que en la BD se guarda como texto de ubicación)
// Asignamos una latitud/longitud ficticia estable basada en el ID de la experiencia
const getCoordsForExperience = (id: string, index: number) => {
  const seed = parseInt(id.substring(0, 8), 16) || index;
  const latOffset = ((seed % 100) / 1000) - 0.05; // desvío sutil
  const lngOffset = (((seed >> 4) % 100) / 1000) - 0.05;
  return {
    latitude: 17.0732 + latOffset,
    longitude: -96.7266 + lngOffset,
  };
};

function HorizontalCard({ item }: { item: Experience }) {
  const { theme } = useVivraTheme();
  return (
    <Pressable
      style={[styles.hCard, { backgroundColor: theme.card }, shadows.sm]}
      onPress={() => {
        Haptics.selectionAsync();
        router.push(`/experiencia/${item._id}`);
      }}
    >
      {item.imagenes?.[0] ? (
        <ImageBackground
          source={{ uri: item.imagenes[0] }}
          style={styles.hCardImage}
          imageStyle={{ borderRadius: 14 }}
        />
      ) : (
        <View style={[styles.hCardImage, { backgroundColor: vivra.maguey10, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }]}>
          <Text style={{ fontSize: 32 }}>🌿</Text>
        </View>
      )}
      <View style={styles.hCardInfo}>
        <Text style={[styles.hCardCat, { color: vivra.terracota }]}>{item.categoria}</Text>
        <Text style={[styles.hCardTitle, { color: theme.text }]} numberOfLines={2}>{item.titulo}</Text>
        <Text style={[styles.hCardLocation, { color: theme.textSecond }]} numberOfLines={1}>📍 {item.ubicacion}</Text>
        <View style={styles.hCardBottom}>
          <StarRating value={4.8} size={12} />
          <Text style={[styles.hCardPrice, { color: vivra.terracota }]}>
            ${item.precio.toLocaleString('es-MX')}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ExplorarScreen() {
  const { theme, isDark } = useVivraTheme();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todas');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedExp, setSelectedExp] = useState<Experience | null>(null);
  
  // Filtros animados
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(3000);
  const filterHeight = useSharedValue(0);

  const { data: experiences, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiencias'],
    queryFn: async () => {
      const res = await api.get<Experience[]>(API_ENDPOINTS.experiencias);
      return res.data;
    },
  });

  const toggleFilters = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowFilters(!showFilters);
    filterHeight.value = withSpring(showFilters ? 0 : 80, { damping: 15 });
  };

  const filtered = experiences?.filter(e => {
    const matchSearch = !search || e.titulo.toLowerCase().includes(search.toLowerCase()) || e.descripcion.toLowerCase().includes(search.toLowerCase());
    const matchCat = activeCategory === 'Todas' || e.categoria === activeCategory;
    const matchPrice = e.precio <= maxPrice;
    return matchSearch && matchCat && matchPrice;
  }) ?? [];

  // Toggle View Animation
  const scaleToggle = useSharedValue(1);
  const toggleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleToggle.value }],
  }));

  const handleToggleView = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scaleToggle.value = 0.9;
    scaleToggle.value = withSpring(1, { damping: 10 });
    setViewMode(viewMode === 'list' ? 'map' : 'list');
  };

  const animFilterStyle = useAnimatedStyle(() => ({
    height: filterHeight.value,
    opacity: filterHeight.value > 0 ? 1 : 0,
    overflow: 'hidden',
  }));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Explorar</Text>
          <Text style={[styles.subtitle, { color: theme.textSecond }]}>
            {filtered.length} experiencias auténticas
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterToggleBtn, { borderColor: showFilters ? vivra.terracota : theme.border }]}
          onPress={toggleFilters}
        >
          <Text style={{ fontSize: 16 }}>{showFilters ? '✕' : '⚙️'}</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[styles.searchBar, { backgroundColor: theme.card }, shadows.sm]}>
        <Text style={{ fontSize: 16 }}>🔍</Text>
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Buscar senderismo, barro negro, mezcal..."
          placeholderTextColor={theme.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Text style={{ color: theme.textMuted, paddingHorizontal: 4 }}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filtros Animados */}
      <Animated.View style={[styles.filterPanel, animFilterStyle]}>
        <View style={styles.filterRow}>
          <Text style={[styles.filterLabel, { color: theme.textSecond }]}>Precio máx: </Text>
          <View style={styles.filterChipsRow}>
            {[1000, 2000, 3000].map((price) => (
              <TouchableOpacity
                key={price}
                style={[
                  styles.priceChip,
                  { borderColor: maxPrice === price ? vivra.terracota : theme.border },
                  maxPrice === price && { backgroundColor: vivra.terracota10 }
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setMaxPrice(price);
                }}
              >
                <Text style={[styles.priceChipText, { color: maxPrice === price ? vivra.terracota : theme.text }]}>
                  ${price} MXN
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Animated.View>

      {/* Category Chips */}
      <View style={{ height: 48 }}>
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          renderItem={({ item }) => (
            <VivraChip
              label={item}
              selected={activeCategory === item}
              onPress={() => {
                Haptics.selectionAsync();
                setActiveCategory(item);
              }}
            />
          )}
        />
      </View>

      {/* Results View */}
      {viewMode === 'list' ? (
        // LIST VIEW
        isLoading ? (
          <ListSkeleton count={4} />
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <EmptyState emoji="🔍" title="Sin resultados" subtitle="Prueba con otros filtros o palabras" />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
                <HorizontalCard item={item} />
              </Animated.View>
            )}
          />
        )
      ) : (
        // MAP VIEW
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            initialRegion={INITIAL_REGION}
            userInterfaceStyle={isDark ? 'dark' : 'light'}
          >
            {filtered.map((item, index) => {
              const coords = getCoordsForExperience(item._id, index);
              const isSelected = selectedExp?._id === item._id;
              return (
                <Marker
                  key={item._id}
                  coordinate={coords}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedExp(item);
                  }}
                >
                  <View style={[
                    styles.mapMarker,
                    {
                      backgroundColor: isSelected ? vivra.terracota : theme.card,
                      borderColor: isSelected ? '#fff' : vivra.terracota,
                    },
                    shadows.sm
                  ]}>
                    <Text style={[
                      styles.markerText,
                      { color: isSelected ? '#fff' : theme.text }
                    ]}>
                      ${item.precio.toLocaleString('es-MX')}
                    </Text>
                  </View>
                </Marker>
              );
            })}
          </MapView>

          {/* Floating preview card on map selection */}
          {selectedExp && (
            <Animated.View entering={FadeInDown} exiting={FadeOut} style={[styles.floatingPreview, { backgroundColor: theme.card }, shadows.lg]}>
              <Pressable
                style={styles.previewInner}
                onPress={() => router.push(`/experiencia/${selectedExp._id}`)}
              >
                {selectedExp.imagenes?.[0] ? (
                  <ImageBackground source={{ uri: selectedExp.imagenes[0] }} style={styles.previewImage} imageStyle={{ borderRadius: 12 }} />
                ) : (
                  <View style={[styles.previewImage, { backgroundColor: vivra.maguey10, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text>🌿</Text>
                  </View>
                )}
                <View style={styles.previewInfo}>
                  <TouchableOpacity style={styles.closePreview} onPress={() => setSelectedExp(null)}>
                    <Text style={{ fontSize: 14, color: theme.textMuted }}>✕</Text>
                  </TouchableOpacity>
                  <Text style={[styles.previewCat, { color: vivra.terracota }]}>{selectedExp.categoria}</Text>
                  <Text style={[styles.previewTitle, { color: theme.text }]} numberOfLines={1}>{selectedExp.titulo}</Text>
                  <Text style={[styles.previewPrice, { color: theme.text }]}>${selectedExp.precio} <Text style={{ fontSize: 11, fontFamily: fonts.body, color: theme.textSecond }}>/persona</Text></Text>
                </View>
              </Pressable>
            </Animated.View>
          )}
        </View>
      )}

      {/* Floating Toggle Button */}
      <Animated.View style={[styles.toggleFloatContainer, toggleStyle]}>
        <TouchableOpacity
          style={[styles.toggleFloatBtn, { backgroundColor: vivra.negro }, shadows.md]}
          onPress={handleToggleView}
        >
          <Text style={styles.toggleFloatText}>
            {viewMode === 'list' ? '🗺️ Mapa' : '📋 Lista'}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title:    { fontFamily: fonts.display, fontSize: fontSize['2xl'] },
  subtitle: { fontFamily: fonts.body, fontSize: fontSize.sm, marginTop: 2 },
  filterToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    height: 48,
    gap: 8,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: fontSize.base },
  chips: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: 100 },
  
  // Horizontal Experience Card
  hCard: {
    flexDirection: 'row',
    borderRadius: radius.xl,
    overflow: 'hidden',
    gap: spacing.sm,
    padding: spacing.sm,
  },
  hCardImage: { width: 110, height: 110, borderRadius: 14 },
  hCardInfo: { flex: 1, justifyContent: 'center', gap: 4 },
  hCardCat: { fontFamily: fonts.medium, fontSize: fontSize.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  hCardTitle: { fontFamily: fonts.bold, fontSize: fontSize.base, lineHeight: 20 },
  hCardLocation: { fontFamily: fonts.body, fontSize: fontSize.xs },
  hCardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  hCardPrice: { fontFamily: fonts.bold, fontSize: fontSize.sm },

  // Filters Panel
  filterPanel: {
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  filterLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm },
  filterChipsRow: { flexDirection: 'row', gap: spacing.xs },
  priceChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  priceChipText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  // Map styles
  mapContainer: { flex: 1, overflow: 'hidden' },
  map: { ...StyleSheet.absoluteFillObject },
  mapMarker: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: { fontFamily: fonts.bold, fontSize: fontSize.xs },

  // Floating Preview
  floatingPreview: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 100 : 80,
    left: spacing.lg,
    right: spacing.lg,
    borderRadius: radius.xl,
    padding: spacing.sm,
  },
  previewInner: { flexDirection: 'row', gap: spacing.sm },
  previewImage: { width: 80, height: 80, borderRadius: 12 },
  previewInfo: { flex: 1, justifyContent: 'center', gap: 2 },
  closePreview: { position: 'absolute', right: 4, top: 4, padding: 4 },
  previewCat: { fontFamily: fonts.medium, fontSize: fontSize.xs - 1, textTransform: 'uppercase' },
  previewTitle: { fontFamily: fonts.bold, fontSize: fontSize.base, paddingRight: 20 },
  previewPrice: { fontFamily: fonts.bold, fontSize: fontSize.sm, marginTop: 4 },

  // Floating Toggle Button
  toggleFloatContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 98 : 78,
    alignSelf: 'center',
    zIndex: 10,
  },
  toggleFloatBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleFloatText: { color: '#fff', fontFamily: fonts.bold, fontSize: fontSize.sm },
});
