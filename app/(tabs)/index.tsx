import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Dimensions,
  RefreshControl,
  FlatList,
  ImageBackground,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import Animated, {
  FadeInDown,
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';

import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Experience } from '../../types';
import { VivraChip } from '../../components/ui/VivraChip';
import { StarRating } from '../../components/ui/StarRating';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import { ErrorState } from '../../components/ui/EmptyState';

const { width: W, height: H } = Dimensions.get('window');

const CATEGORIES = [
  { id: '1', icon: '🌄', label: 'Senderismo',   color: vivra.maguey },
  { id: '2', icon: '🏺', label: 'Artesanías',   color: vivra.terracota },
  { id: '3', icon: '🌮', label: 'Gastronomía',  color: vivra.cempasuchil },
  { id: '4', icon: '🍶', label: 'Mezcal',       color: vivra.coral },
  { id: '5', icon: '🎭', label: 'Cultura',      color: vivra.cielo },
  { id: '6', icon: '🌿', label: 'Naturaleza',   color: vivra.maguey },
  { id: '7', icon: '📸', label: 'Fotografía',   color: vivra.arena },
  { id: '8', icon: '🛕', label: 'Tradición',    color: vivra.terracota },
];

// ─── Experience Card Component ────────────────────────────────────────────────
function ExperienceCard({ item, delay = 0 }: { item: Experience; delay?: number }) {
  const { theme } = useVivraTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const img = item.imagenes?.[0];
  const avgRating = 4.5; // Calcular del array de reseñas cuando exista

  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={animStyle}>
      <Pressable
        onPress={() => {
          Haptics.selectionAsync();
          router.push(`/experiencia/${item._id}`);
        }}
        onPressIn={() => { scale.value = 0.97; }}
        onPressOut={() => { scale.value = 1; }}
        style={[styles.card, { backgroundColor: theme.card }, shadows.card]}
      >
        {/* Imagen */}
        <View style={styles.cardImageWrap}>
          {img ? (
            <ImageBackground
              source={{ uri: img }}
              style={styles.cardImage}
              imageStyle={{ borderRadius: 16 }}
            >
              {/* Badge de precio */}
              <View style={styles.priceBadge}>
                <Text style={styles.priceBadgeText}>
                  ${item.precio.toLocaleString('es-MX')}
                </Text>
                <Text style={styles.pricePer}> /persona</Text>
              </View>
              {/* Badge de categoría */}
              <BlurView intensity={60} tint="dark" style={styles.catBadge}>
                <Text style={styles.catText}>{item.categoria}</Text>
              </BlurView>
            </ImageBackground>
          ) : (
            <View style={[styles.cardImage, { backgroundColor: vivra.maguey10, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={{ fontSize: 48 }}>🌿</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.cardInfo}>
          <Text style={[styles.cardTitle, { color: theme.text }]} numberOfLines={1}>
            {item.titulo}
          </Text>
          <View style={styles.cardRow}>
            <Text style={[styles.cardLocation, { color: theme.textSecond }]} numberOfLines={1}>
              📍 {item.ubicacion}
            </Text>
          </View>
          <View style={styles.cardRow}>
            <StarRating value={avgRating} size={13} />
            <Text style={[styles.cardRating, { color: theme.textMuted }]}> (4.5)</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ─── HOME Screen ──────────────────────────────────────────────────────────────
const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);

export default function HomeScreen() {
  const { t }  = useTranslation('home');
  const tc     = useTranslation('common');
  const { theme, isDark } = useVivraTheme();
  const { user, isAuthenticated } = useAuthStore();

  const [refreshing, setRefreshing] = useState(false);
  const [search,    setSearch]    = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollY.value = e.contentOffset.y; },
  });

  // ─── Fetch Experiencias ───────────────────────────────────────────────────
  const { data: experiences, isLoading, isError, refetch } = useQuery({
    queryKey: ['experiencias'],
    queryFn:  async () => {
      const res = await api.get<Experience[]>(API_ENDPOINTS.experiencias);
      return res.data;
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, []);

  const filtered = experiences?.filter(e => {
    const matchSearch = !search || e.titulo.toLowerCase().includes(search.toLowerCase());
    const matchCat    = !activeCategory || e.categoria === activeCategory;
    return matchSearch && matchCat;
  }) ?? [];

  // ─── Hero Parallax ───────────────────────────────────────────────────────
  const heroStyle = useAnimatedStyle(() => ({
    transform: [{
      translateY: interpolate(scrollY.value, [0, 300], [0, -80], Extrapolation.CLAMP),
    }],
  }));

  const headerOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 120], [0, 1], Extrapolation.CLAMP),
  }));

  const userName = user?.person?.name?.split(' ')[0] ?? null;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Floating header (aparece al hacer scroll) */}
      <Animated.View style={[styles.floatingHeader, headerOpacity, { backgroundColor: theme.header }]}>
        <SafeAreaView edges={['top']}>
          <View style={styles.floatingHeaderInner}>
            <Text style={[styles.floatingTitle, { color: theme.text }]}>Vivra</Text>
            <TouchableOpacity style={styles.searchIconBtn}>
              <Text style={{ fontSize: 20 }}>🔍</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Animated.View>

      <AnimatedScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={vivra.terracota}
            colors={[vivra.terracota]}
          />
        }
      >
        {/* ─── HERO SECTION ─────────────────────────────────────────────── */}
        <Animated.View style={[styles.hero, heroStyle]}>
          <ImageBackground
            source={{ uri: 'https://images.unsplash.com/photo-1585464231875-d9ef1f5ad396?w=800' }}
            style={styles.heroBg}
          >
            {/* Gradient overlay */}
            <View style={styles.heroOverlay} />

            <SafeAreaView edges={['top']} style={styles.heroContent}>
              {/* Saludo */}
              <Animated.View entering={FadeInDown.delay(100).springify()}>
                <Text style={styles.heroGreeting}>
                  {isAuthenticated && userName
                    ? `Hola, ${userName} 👋`
                    : 'Descubre Oaxaca'}
                </Text>
                <Text style={styles.heroTitle}>
                  Experiencias{'\n'}auténticas
                </Text>
                <Text style={styles.heroTagline}>Vive la Vibra de Oaxaca</Text>
              </Animated.View>

              {/* Stats flotantes */}
              <Animated.View entering={FadeInDown.delay(250).springify()} style={styles.statsRow}>
                {[
                  { value: `${experiences?.length ?? 0}+`, label: 'Experiencias' },
                  { value: '16',  label: 'Categorías' },
                  { value: '4.9', label: 'Calificación' },
                ].map((s, i) => (
                  <BlurView key={i} intensity={40} tint="dark" style={styles.statCard}>
                    <Text style={styles.statValue}>{s.value}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </BlurView>
                ))}
              </Animated.View>
            </SafeAreaView>
          </ImageBackground>
        </Animated.View>

        {/* ─── SEARCH BAR ───────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(150).springify()} style={styles.searchWrap}>
          <View style={[styles.searchBar, { backgroundColor: theme.card }, shadows.md]}>
            <Text style={{ fontSize: 18, marginRight: 8 }}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder={t('searchPlaceholder')}
              placeholderTextColor={theme.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Text style={{ fontSize: 18, color: theme.textMuted }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        {/* ─── CATEGORÍAS ───────────────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t('categories')}</Text>
            <TouchableOpacity onPress={() => router.push('/explorar')}>
              <Text style={[styles.seeAll, { color: vivra.terracota }]}>Ver todos →</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesScroll}
          >
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoryItem}
                onPress={() => {
                  setActiveCategory(activeCategory === cat.label ? null : cat.label);
                  Haptics.selectionAsync();
                }}
              >
                <View style={[
                  styles.categoryIcon,
                  { backgroundColor: activeCategory === cat.label ? cat.color : vivra.terracota10 },
                ]}>
                  <Text style={{ fontSize: 24 }}>{cat.icon}</Text>
                </View>
                <Text style={[
                  styles.categoryLabel,
                  { color: activeCategory === cat.label ? vivra.terracota : theme.textSecond },
                ]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>

        {/* ─── EXPERIENCIAS ─────────────────────────────────────────────── */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {activeCategory ? activeCategory : t('recommended')}
          </Text>
          {activeCategory && (
            <TouchableOpacity onPress={() => setActiveCategory(null)}>
              <Text style={{ color: vivra.terracota, fontFamily: fonts.medium, fontSize: fontSize.sm }}>
                Limpiar ✕
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.experiencesGrid}>
          {isLoading ? (
            <ListSkeleton count={3} />
          ) : isError ? (
            <ErrorState message="Error cargando experiencias" onRetry={refetch} />
          ) : filtered.length === 0 ? (
            <View style={{ alignItems: 'center', padding: spacing.xl }}>
              <Text style={{ fontSize: 48 }}>🌿</Text>
              <Text style={[styles.sectionTitle, { color: theme.textSecond, textAlign: 'center' }]}>
                Sin resultados
              </Text>
            </View>
          ) : (
            filtered.map((exp, i) => (
              <ExperienceCard key={exp._id} item={exp} delay={i * 80} />
            ))
          )}
        </View>

        {/* ─── AI ASSISTANT PROMO ───────────────────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.aiPromo}>
          <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={styles.aiPromoInner}>
            <View style={styles.aiPromoContent}>
              <Text style={styles.aiEmoji}>✨</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.aiPromoTitle, { color: theme.text }]}>
                  Asistente Vivra
                </Text>
                <Text style={[styles.aiPromoSub, { color: theme.textSecond }]}>
                  Planifica tu aventura perfecta con IA
                </Text>
              </View>
              <TouchableOpacity
                style={styles.aiPromoBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  router.push('/ai-asistente');
                }}
              >
                <Text style={styles.aiPromoBtnText}>Probar →</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </Animated.View>
      </AnimatedScrollView>

      {/* ─── AI FAB ─────────────────────────────────────────────────────── */}
      <Pressable
        style={[styles.fab, shadows.lg]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          router.push('/ai-asistente');
        }}
      >
        <Text style={{ fontSize: 24 }}>✨</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Floating Header
  floatingHeader: {
    position:   'absolute',
    top:        0,
    left:       0,
    right:      0,
    zIndex:     100,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  floatingHeaderInner: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.sm,
  },
  floatingTitle: { fontFamily: fonts.display, fontSize: fontSize.xl },
  searchIconBtn: { padding: spacing.xs },

  // Hero
  hero:    { height: H * 0.52 },
  heroBg:  { flex: 1 },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 13, 13, 0.42)',
  },
  heroContent: {
    flex:            1,
    justifyContent:  'flex-end',
    paddingHorizontal: spacing.lg,
    paddingBottom:   spacing.xl,
  },
  heroGreeting: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.base,
    color:      'rgba(255,255,255,0.8)',
    marginBottom: 4,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize:   fontSize['3xl'],
    color:      '#FFFFFF',
    lineHeight: 40,
    marginBottom: 6,
  },
  heroTagline: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.sm,
    color:      vivra.cempasuchil,
    letterSpacing: 1,
    marginBottom: spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap:           spacing.sm,
  },
  statCard: {
    flex:          1,
    alignItems:    'center',
    padding:       spacing.sm,
    borderRadius:  radius.md,
    overflow:      'hidden',
  },
  statValue: {
    fontFamily: fonts.display,
    fontSize:   fontSize.xl,
    color:      '#FFFFFF',
  },
  statLabel: {
    fontFamily: fonts.body,
    fontSize:   fontSize.xs,
    color:      'rgba(255,255,255,0.7)',
  },

  // Search
  searchWrap: {
    paddingHorizontal: spacing.lg,
    marginTop:  -24,
    marginBottom: spacing.lg,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems:    'center',
    borderRadius:  radius.xl,
    paddingHorizontal: spacing.md,
    height:        52,
    gap:           4,
  },
  searchInput: {
    flex:       1,
    fontFamily: fonts.body,
    fontSize:   fontSize.base,
  },

  // Sections
  sectionHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom:   spacing.md,
    marginTop:      spacing.sm,
  },
  sectionTitle: {
    fontFamily: fonts.display,
    fontSize:   fontSize.lg,
  },
  seeAll: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.sm,
  },

  // Categories
  categoriesScroll: {
    paddingHorizontal: spacing.lg,
    gap:               spacing.md,
    paddingBottom:     spacing.md,
  },
  categoryItem: { alignItems: 'center', gap: 6, minWidth: 68 },
  categoryIcon: {
    width:         60,
    height:        60,
    borderRadius:  18,
    alignItems:    'center',
    justifyContent:'center',
  },
  categoryLabel: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.xs,
    textAlign:  'center',
  },

  // Experience Cards
  experiencesGrid: {
    paddingHorizontal: spacing.lg,
    gap:               spacing.md,
  },
  card: {
    borderRadius: radius.xl,
    overflow:     'hidden',
  },
  cardImageWrap: { position: 'relative' },
  cardImage: {
    height:        200,
    justifyContent:'flex-end',
    padding:        spacing.sm,
  },
  priceBadge: {
    position:       'absolute',
    top:             spacing.sm,
    right:           spacing.sm,
    backgroundColor: vivra.terracota,
    borderRadius:    radius.md,
    paddingHorizontal: 10,
    paddingVertical:   4,
    flexDirection:   'row',
    alignItems:      'center',
  },
  priceBadgeText: {
    fontFamily: fonts.bold,
    fontSize:   fontSize.sm,
    color:      '#fff',
  },
  pricePer: {
    fontFamily: fonts.body,
    fontSize:   10,
    color:      'rgba(255,255,255,0.85)',
  },
  catBadge: {
    alignSelf:     'flex-start',
    borderRadius:  radius.full,
    paddingHorizontal: 10,
    paddingVertical:    4,
    overflow:      'hidden',
  },
  catText: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.xs,
    color:      '#fff',
  },
  cardInfo: {
    padding: spacing.md,
    gap:     4,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize:   fontSize.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems:    'center',
  },
  cardLocation: {
    fontFamily: fonts.body,
    fontSize:   fontSize.sm,
    flex:       1,
  },
  cardRating: {
    fontFamily: fonts.body,
    fontSize:   fontSize.xs,
  },

  // AI Promo
  aiPromo: {
    marginHorizontal: spacing.lg,
    marginTop:        spacing.xl,
    borderRadius:     radius.xl,
    overflow:         'hidden',
    borderWidth:      1,
    borderColor:      vivra.cielo20,
  },
  aiPromoInner: { overflow: 'hidden', borderRadius: radius.xl },
  aiPromoContent: {
    flexDirection: 'row',
    alignItems:    'center',
    padding:       spacing.md,
    gap:           spacing.sm,
  },
  aiEmoji:     { fontSize: 32 },
  aiPromoTitle: {
    fontFamily: fonts.bold,
    fontSize:   fontSize.base,
  },
  aiPromoSub: {
    fontFamily: fonts.body,
    fontSize:   fontSize.sm,
  },
  aiPromoBtn: {
    backgroundColor: vivra.cielo,
    borderRadius:    radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.sm,
  },
  aiPromoBtnText: {
    fontFamily: fonts.bold,
    fontSize:   fontSize.sm,
    color:      '#fff',
  },

  // FAB
  fab: {
    position:        'absolute',
    bottom:          104,
    right:           spacing.lg,
    width:           58,
    height:          58,
    borderRadius:    29,
    backgroundColor: vivra.cielo,
    alignItems:      'center',
    justifyContent:  'center',
  },
});
