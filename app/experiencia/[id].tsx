import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Alert, Dimensions, ImageBackground,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import api from '../../lib/api/client';
import { API_ENDPOINTS } from '../../lib/api/endpoints';
import type { Experience, Review } from '../../types';
import { useAuthStore } from '../../store/authStore';
import { useFavoritesStore } from '../../store/favoritesStore';
import { StarRating } from '../../components/ui/StarRating';
import { VivraAvatar } from '../../components/ui/VivraAvatar';
import { VivraButton } from '../../components/ui/VivraButton';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import { getErrorMessage } from '../../lib/api/client';

const { width: W, height: H } = Dimensions.get('window');

// Hook para adaptar colores de la cabecera e interfaz a la categoría
const getCategoryColor = (cat: string) => {
  const c = cat.toLowerCase();
  if (c.includes('sender') || c.includes('natur') || c.includes('eco')) {
    return { primary: vivra.maguey, bg10: vivra.maguey10, bg20: vivra.maguey20 };
  }
  if (c.includes('mezcal')) {
    return { primary: vivra.coral, bg10: vivra.coral10, bg20: 'rgba(232,112,106,0.2)' };
  }
  if (c.includes('gast') || c.includes('cocin')) {
    return { primary: vivra.cempasuchil, bg10: vivra.cempasuchil10, bg20: 'rgba(232,184,75,0.2)' };
  }
  if (c.includes('cult') || c.includes('museo') || c.includes('temaz')) {
    return { primary: vivra.cielo, bg10: vivra.cielo10, bg20: vivra.cielo20 };
  }
  return { primary: vivra.terracota, bg10: vivra.terracota10, bg20: vivra.terracota20 };
};

// ─── ReviewCard con respuesta del prestador ───────────────────────────────────
function ReviewCard({ review, experiencePrestadorId, catColors }: { review: Review; experiencePrestadorId: string; catColors: any }) {
  const { theme, isDark } = useVivraTheme();
  const { role, user }    = useAuthStore();
  const queryClient       = useQueryClient();
  const { t }             = useTranslation('experience');

  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText]           = useState(review.respuesta_prestador?.texto ?? '');

  const isPrestadorOwner = role === 'prestador' && user?._id === experiencePrestadorId;
  const isReviewOwner    = user?._id === review.user_id;
  const hasReply         = !!review.respuesta_prestador;

  // Crear / Editar Respuesta
  const replyMutation = useMutation({
    mutationFn: async (texto: string) => {
      return api.post(API_ENDPOINTS.respuestaResena(review._id), { respuesta: texto });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resenas', review.experience_id] });
      setShowReplyInput(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err) => Alert.alert('Error', getErrorMessage(err)),
  });

  // Eliminar Respuesta
  const deleteReplyMutation = useMutation({
    mutationFn: () => api.delete(API_ENDPOINTS.respuestaResena(review._id)),
    onSuccess:  () => {
      queryClient.invalidateQueries({ queryKey: ['resenas', review.experience_id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError:    (err) => Alert.alert('Error', getErrorMessage(err)),
  });

  // Eliminar Reseña
  const deleteReviewMutation = useMutation({
    mutationFn: () => api.delete(API_ENDPOINTS.eliminarResena(review._id)),
    onSuccess:  () => {
      queryClient.invalidateQueries({ queryKey: ['resenas', review.experience_id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError:    (err) => Alert.alert('Error', getErrorMessage(err)),
  });

  return (
    <View style={[styles.reviewCard, { backgroundColor: theme.card }]}>
      {/* Header */}
      <View style={styles.reviewHeader}>
        <VivraAvatar name={review.user?.name} size="sm" />
        <View style={styles.reviewHeaderInfo}>
          <Text style={[styles.reviewerName, { color: theme.text }]}>
            {review.user?.name ?? 'Usuario'}
          </Text>
          <StarRating value={review.rating} size={13} />
        </View>
        {isReviewOwner && (
          <TouchableOpacity
            onPress={() => Alert.alert('Eliminar reseña', '¿Seguro que deseas eliminar tu reseña?', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Eliminar', style: 'destructive', onPress: () => deleteReviewMutation.mutate() },
            ])}
          >
            <Text style={{ color: '#DC2626', fontSize: 16 }}>🗑</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={[styles.reviewComment, { color: theme.textSecond }]}>{review.comment}</Text>

      {/* Respuesta del Prestador */}
      {hasReply && !showReplyInput && (
        <View style={[styles.replyBubble, { backgroundColor: isDark ? 'rgba(59,94,43,0.12)' : catColors.bg10, borderColor: catColors.primary + '30' }]}>
          <View style={styles.replyHeader}>
            <Text style={styles.replyIcon}>🏡</Text>
            <Text style={[styles.replyTitle, { color: catColors.primary }]}>Respuesta del prestador</Text>
            {isPrestadorOwner && (
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <TouchableOpacity onPress={() => { setShowReplyInput(true); setReplyText(review.respuesta_prestador!.texto); }}>
                  <Text style={{ color: vivra.cielo, fontSize: 12, fontFamily: fonts.medium }}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Alert.alert('Eliminar respuesta', '¿Seguro?', [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Eliminar', style: 'destructive', onPress: () => deleteReplyMutation.mutate() }
                ])}>
                  <Text style={{ color: vivra.terracota, fontSize: 12, fontFamily: fonts.medium }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <Text style={[styles.replyText, { color: theme.textSecond }]}>
            {review.respuesta_prestador!.texto}
          </Text>
        </View>
      )}

      {/* Input de respuesta (para prestador) */}
      {isPrestadorOwner && !hasReply && !showReplyInput && (
        <TouchableOpacity
          style={[styles.replyBtn, { borderColor: catColors.primary }]}
          onPress={() => setShowReplyInput(true)}
        >
          <Text style={[styles.replyBtnText, { color: catColors.primary }]}>🏡 Responder al comentario</Text>
        </TouchableOpacity>
      )}

      {showReplyInput && (
        <View style={styles.replyInputWrap}>
          <TextInput
            style={[styles.replyInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: catColors.primary }]}
            placeholder="Escribe tu respuesta pública..."
            placeholderTextColor={theme.textMuted}
            value={replyText}
            onChangeText={replyText => setReplyText(replyText)}
            multiline
            maxLength={500}
          />
          <View style={styles.replyActions}>
            <VivraButton
              title="Cancelar"
              variant="ghost"
              size="sm"
              onPress={() => setShowReplyInput(false)}
            />
            <VivraButton
              title="Publicar"
              size="sm"
              style={{ backgroundColor: catColors.primary }}
              loading={replyMutation.isPending}
              onPress={() => replyMutation.mutate(replyText)}
            />
          </View>
        </View>
      )}
    </View>
  );
}

// ─── Experience Detail Screen ─────────────────────────────────────────────────
export default function ExperienciaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, isDark } = useVivraTheme();
  const { isAuthenticated, role } = useAuthStore();
  const { ids, toggle } = useFavoritesStore();

  const queryClient = useQueryClient();
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating,  setRating]  = useState(5);
  const [comment, setComment] = useState('');

  // Fetch experiencia
  const { data: exp, isLoading: loadingExp } = useQuery({
    queryKey: ['experiencia', id],
    queryFn:  async () => {
      const res = await api.get<Experience>(API_ENDPOINTS.experiencia(id!));
      return res.data;
    },
    enabled: !!id,
  });

  // Fetch reseñas
  const { data: reviews, isLoading: loadingReviews } = useQuery({
    queryKey: ['resenas', id],
    queryFn:  async () => {
      const res = await api.get<Review[]>(API_ENDPOINTS.resenas(id!));
      return res.data;
    },
    enabled: !!id,
  });

  // Crear reseña
  const createReview = useMutation({
    mutationFn: async () =>
      api.post(API_ENDPOINTS.crearResena(id!), { rating, comment }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resenas', id] });
      setShowReviewForm(false);
      setComment('');
      setRating(5);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err) => Alert.alert('Error', getErrorMessage(err)),
  });

  const handleBook = () => {
    if (!isAuthenticated) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(
        'Inicia sesión',
        'Crea una cuenta en Vivra para poder reservar estas maravillosas experiencias en Oaxaca.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Iniciar sesión', onPress: () => router.push('/(onboarding)/auth') },
        ]
      );
      return;
    }
    router.push(`/reservar/${id}`);
  };

  if (loadingExp || !exp) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
        <ListSkeleton count={3} />
      </SafeAreaView>
    );
  }

  const isFav = ids.has(exp._id);
  const catColors = getCategoryColor(exp.categoria);

  const avgRating = reviews?.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 4.8;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Hero Image */}
        <View style={styles.heroWrap}>
          <ImageBackground
            source={{ uri: exp.imagenes?.[0] ?? 'https://images.unsplash.com/photo-1585464231875?w=800' }}
            style={styles.heroImg}
          >
            <View style={styles.heroOverlay} />
            {/* Header buttons Row */}
            <SafeAreaView edges={['top']} style={styles.headerButtonsRow}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => router.back()}
              >
                <BlurView intensity={45} tint="dark" style={styles.backBtnInner}>
                  <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold' }}>‹</Text>
                </BlurView>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  toggle(exp._id);
                }}
              >
                <BlurView intensity={45} tint="dark" style={styles.backBtnInner}>
                  <Text style={{ color: isFav ? vivra.coral : '#fff', fontSize: 16 }}>
                    {isFav ? '❤️' : '🤍'}
                  </Text>
                </BlurView>
              </TouchableOpacity>
            </SafeAreaView>
          </ImageBackground>
        </View>

        {/* Content */}
        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.content}>
          {/* Categoria + titulo */}
          <View style={[styles.catBadge, { backgroundColor: catColors.bg10 }]}>
            <Text style={[styles.catText, { color: catColors.primary }]}>{exp.categoria}</Text>
          </View>
          <Text style={[styles.expTitle, { color: theme.text }]}>{exp.titulo}</Text>

          {/* Meta row */}
          <View style={styles.metaRow}>
            <StarRating value={avgRating} size={15} />
            <Text style={[styles.metaText, { color: theme.textSecond, fontFamily: fonts.medium }]}>
              {avgRating.toFixed(1)} ({reviews?.length ?? 0} reseñas)
            </Text>
            <Text style={[styles.metaText, { color: theme.textMuted }]}>  ·  </Text>
            <Text style={[styles.metaText, { color: theme.textSecond }]}>📍 {exp.ubicacion}</Text>
          </View>

          {/* Descripcion */}
          <Text style={[styles.description, { color: theme.textSecond }]}>{exp.descripcion}</Text>

          {/* Info Cards */}
          <View style={styles.infoGrid}>
            {[
              { icon: '💰', label: 'Precio', value: `$${exp.precio.toLocaleString('es-MX')}` },
              { icon: '📍', label: 'Ubicación', value: exp.ubicacion },
              { icon: '🗓️', label: 'Estado', value: exp.status },
            ].map((item) => (
              <View key={item.label} style={[styles.infoCard, { backgroundColor: theme.card }, shadows.sm]}>
                <View style={[styles.infoIconBox, { backgroundColor: catColors.bg10 }]}>
                  <Text style={{ fontSize: 18 }}>{item.icon}</Text>
                </View>
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>{item.label}</Text>
                <Text style={[styles.infoValue, { color: theme.text }]} numberOfLines={1}>{item.value}</Text>
              </View>
            ))}
          </View>

          {/* Contexto Cultural */}
          <View style={[styles.culturalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={styles.culturalTitle}>🌿 Conexión Cultural</Text>
            <Text style={[styles.culturalText, { color: theme.textSecond }]}>
              Esta experiencia apoya directamente a familias locales en Oaxaca. Al participar, preservas las técnicas tradicionales y promueves el desarrollo sostenible.
            </Text>
          </View>

          {/* Reseñas */}
          <View style={styles.reviewsSection}>
            <View style={styles.reviewsHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Reseñas ({reviews?.length ?? 0})
              </Text>
              {isAuthenticated && role === 'turista' && (
                <TouchableOpacity onPress={() => { Haptics.selectionAsync(); setShowReviewForm(true); }}>
                  <Text style={{ color: catColors.primary, fontFamily: fonts.bold, fontSize: fontSize.sm }}>
                    + Escribir
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Formulario de reseña */}
            {showReviewForm && (
              <View style={[styles.reviewForm, { backgroundColor: theme.card }, shadows.sm]}>
                <Text style={[styles.formLabel, { color: theme.text }]}>Calificación</Text>
                <StarRating value={rating} size={28} interactive onChange={setRating} />
                <TextInput
                  style={[styles.reviewInput, { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.border }]}
                  placeholder="Comparte tu experiencia vivida..."
                  placeholderTextColor={theme.textMuted}
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  maxLength={500}
                />
                <View style={styles.formActions}>
                  <VivraButton title="Cancelar" variant="ghost" size="sm" onPress={() => setShowReviewForm(false)} />
                  <VivraButton
                    title="Publicar"
                    size="sm"
                    style={{ backgroundColor: catColors.primary }}
                    loading={createReview.isPending}
                    disabled={comment.length < 10}
                    onPress={() => createReview.mutate()}
                  />
                </View>
              </View>
            )}

            {/* Lista de reseñas */}
            {loadingReviews ? (
              <ListSkeleton count={2} />
            ) : !reviews || reviews.length === 0 ? (
              <Text style={[styles.noReviews, { color: theme.textMuted }]}>
                Aún no hay reseñas de esta experiencia. ¡Sé el primero en dejar una opinión!
              </Text>
            ) : (
              reviews.map((review) => (
                <ReviewCard
                  key={review._id}
                  review={review}
                  experiencePrestadorId={exp.prestador_id}
                  catColors={catColors}
                />
              ))
            )}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Sticky Booking Bar */}
      <View style={[styles.bookingBar, { backgroundColor: theme.tabBar }]}>
        <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        <View style={styles.bookingBarInner}>
          <View>
            <Text style={[styles.bookingPrice, { color: vivra.terracota }]}>
              ${exp.precio.toLocaleString('es-MX')}
            </Text>
            <Text style={[styles.bookingPer, { color: theme.textMuted }]}>por persona</Text>
          </View>
          <VivraButton
            title="Reservar Ahora"
            onPress={handleBook}
            size="md"
            style={[styles.bookingBtn, { backgroundColor: catColors.primary }]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1 },
  heroWrap:     { height: H * 0.42 },
  heroImg:      { flex: 1, justifyContent: 'flex-start' },
  heroOverlay:  { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.15)' },
  
  headerButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    marginTop: Platform.OS === 'ios' ? 0 : spacing.sm,
  },
  backBtn:      { padding: spacing.xs },
  backBtnInner: {
    width: 40, height: 40, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },

  content: { padding: spacing.lg, gap: spacing.md },

  catBadge:  {
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  catText:   { fontFamily: fonts.medium, fontSize: fontSize.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  expTitle:  { fontFamily: fonts.display, fontSize: fontSize['2xl'], lineHeight: 32 },

  metaRow:   { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  metaText:  { fontFamily: fonts.body, fontSize: fontSize.sm },

  description: { fontFamily: fonts.body, fontSize: fontSize.base, lineHeight: 24 },

  infoGrid: { flexDirection: 'row', gap: spacing.sm },
  infoCard: {
    flex: 1,
    borderRadius: radius.xl,
    padding: spacing.sm,
    alignItems: 'center',
    gap: 4,
  },
  infoIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  infoLabel: { fontFamily: fonts.body, fontSize: 11 },
  infoValue: { fontFamily: fonts.bold, fontSize: fontSize.xs, textAlign: 'center' },

  culturalCard: {
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    gap: 6,
  },
  culturalTitle: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: vivra.maguey },
  culturalText: { fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 },

  reviewsSection: { gap: spacing.md, marginTop: spacing.sm },
  reviewsHeader:  {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontFamily: fonts.display, fontSize: fontSize.lg },

  reviewForm: {
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  formLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm },
  reviewInput: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    minHeight: 90,
    fontFamily: fonts.body,
    fontSize: fontSize.base,
    textAlignVertical: 'top',
  },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },

  noReviews: { fontFamily: fonts.body, fontSize: fontSize.sm, textAlign: 'center', padding: spacing.lg, lineHeight: 20 },

  reviewCard: {
    borderRadius: radius.xl,
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  reviewHeaderInfo: { flex: 1, gap: 3 },
  reviewerName: { fontFamily: fonts.bold, fontSize: fontSize.base },
  reviewComment: { fontFamily: fonts.body, fontSize: fontSize.base, lineHeight: 22 },

  // Reply bubble (prestador response)
  replyBubble: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginTop: spacing.xs,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  replyIcon: { fontSize: 16, marginRight: 4 },
  replyTitle: { fontFamily: fonts.bold, fontSize: fontSize.xs },
  replyText: { fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20 },
  
  replyBtn: {
    borderWidth: 1.5,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderStyle: 'dashed',
    marginTop: spacing.xs,
  },
  replyBtnText: { fontFamily: fonts.bold, fontSize: fontSize.xs },
  
  replyInputWrap: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  replyInput: {
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: spacing.sm,
    height: 80,
    fontFamily: fonts.body,
    fontSize: fontSize.sm,
    textAlignVertical: 'top',
  },
  replyActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },

  // Sticky Booking Bar
  bookingBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(0,0,0,0.06)',
    paddingBottom: Platform.OS === 'ios' ? 34 : spacing.md,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  bookingBarInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingPrice: {
    fontFamily: fonts.display,
    fontSize: fontSize.xl,
  },
  bookingPer: {
    fontFamily: fonts.body,
    fontSize: fontSize.xs,
    marginTop: 2,
  },
  bookingBtn: {
    width: 170,
  },
});
