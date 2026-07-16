import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Image,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { FadeInRight, FadeOutLeft } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../../lib/theme';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { spacing, radius, shadows } from '../../lib/theme/spacing';
import { VivraButton } from '../../components/ui/VivraButton';
import api from '../../lib/api/client';

const { width: W } = Dimensions.get('window');

const CATEGORIES = [
  'Senderismo', 'Artesanías', 'Gastronomía', 'Mezcal', 'Cultura',
  'Naturaleza', 'Fotografía', 'Tradición', 'Temazcal', 'Pueblos Mágicos'
];

// Fotos mockup predefinidas de Unsplash que simulan la subida
const MOCK_PHOTOS = [
  'https://images.unsplash.com/photo-1585464231875-d9ef1f5ad396?w=600', // barro negro
  'https://images.unsplash.com/photo-1590001155093-a3c66ab0c3ff?w=600', // textiles/telares
  'https://images.unsplash.com/photo-1518173946687-a4c8a383392e?w=600', // mezcal
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600', // temazcal/yoga
];

export default function NuevaExperienciaScreen() {
  const { theme } = useVivraTheme();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Campos del Formulario
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [precio, setPrecio] = useState('');
  const [imagenes, setImagenes] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // Mutation to create experience in API
  const createExpMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        categoria,
        titulo,
        descripcion,
        precio: parseFloat(precio),
        ubicacion,
        imagenes: imagenes.length > 0 ? imagenes : [MOCK_PHOTOS[0]], // fallback photo
      };
      return api.post('/experiencias', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mis-experiencias'] });
      queryClient.invalidateQueries({ queryKey: ['experiencias'] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Éxito', '¡Tu experiencia ha sido creada con éxito! Está en espera de aprobación.', [
        { text: 'Aceptar', onPress: () => router.replace('/(prestador)') }
      ]);
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'No se pudo crear la experiencia. Verifica los campos.');
    }
  });

  const handleNextStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 1) {
      if (!titulo || !categoria || !descripcion) {
        Alert.alert('Atención', 'Por favor completa todos los campos del Paso 1.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!ubicacion) {
        Alert.alert('Atención', 'Por favor ingresa la ubicación de la experiencia.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!precio || isNaN(parseFloat(precio))) {
        Alert.alert('Atención', 'Por favor ingresa un precio válido.');
        return;
      }
      setStep(4);
    } else if (step === 4) {
      createExpMutation.mutate();
    }
  };

  const handlePrevStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step > 1) setStep((prev) => (prev - 1) as any);
  };

  // Simulación de subida de fotos a Cloudinary
  const handleAddPhoto = () => {
    if (imagenes.length >= 4) {
      Alert.alert('Límite alcanzado', 'Solo puedes subir un máximo de 4 fotografías.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUploading(true);

    // Simular retraso de subida (shimmer/spinner)
    setTimeout(() => {
      const nextPhoto = MOCK_PHOTOS[imagenes.length];
      setImagenes((prev) => [...prev, nextPhoto]);
      setUploading(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 1500);
  };

  const handleRemovePhoto = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setImagenes((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step === 1 ? router.back() : handlePrevStep()} style={styles.backBtn}>
          <Text style={{ fontSize: 24, color: theme.text }}>‹</Text>
        </TouchableOpacity>
        <View>
          <Text style={[styles.title, { color: theme.text }]}>Crear Experiencia</Text>
          <Text style={[styles.progressText, { color: vivra.cielo }]}>Paso {step} de 4</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* PASO 1: Información Básica */}
        {step === 1 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Información básica</Text>
            
            <View style={styles.form}>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Título de la experiencia</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="Ej. Taller de Barro Negro Ancestral"
                  placeholderTextColor={theme.textMuted}
                  value={titulo}
                  onChangeText={setTitulo}
                  maxLength={50}
                />
              </View>

              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Categoría</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
                  {CATEGORIES.map((cat) => {
                    const isSelected = categoria === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.catChip,
                          {
                            backgroundColor: isSelected ? vivra.terracota : theme.card,
                            borderColor: isSelected ? 'transparent' : theme.border,
                          },
                          shadows.sm
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setCategoria(cat);
                        }}
                      >
                        <Text style={[styles.catChipText, { color: isSelected ? '#fff' : theme.text }]}>
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Descripción de la actividad</Text>
                <TextInput
                  style={[styles.input, styles.textArea, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="Describe qué harán, qué incluye y qué la hace auténtica..."
                  placeholderTextColor={theme.textMuted}
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                  value={descripcion}
                  onChangeText={setDescripcion}
                />
                <Text style={[styles.counterText, { color: theme.textMuted }]}>
                  {descripcion.length} / 500 caracteres
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* PASO 2: Ubicación */}
        {step === 2 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>¿Dónde se realiza?</Text>
            <Text style={[styles.stepDesc, { color: theme.textSecond }]}>
              Ingresa una dirección clara para que los turistas locales puedan llegar fácilmente.
            </Text>

            <View style={styles.form}>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Ubicación / Dirección</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="Ej. San Bartolo Coyotepec, Oaxaca"
                  placeholderTextColor={theme.textMuted}
                  value={ubicacion}
                  onChangeText={setUbicacion}
                />
              </View>

              {/* Simulación del mapa de previsualización */}
              <View style={[styles.mockMap, { borderColor: theme.border }]}>
                <Text style={{ fontSize: 48, marginBottom: 8 }}>📍</Text>
                <Text style={[styles.mockMapText, { color: theme.text }]}>
                  {ubicacion ? ubicacion : 'Escribe tu ubicación para ver el mapa'}
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* PASO 3: Precios */}
        {step === 3 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Precios de la experiencia</Text>

            <View style={styles.form}>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Precio por persona (MXN)</Text>
                <View style={styles.priceInputBox}>
                  <Text style={[styles.priceCurrency, { color: theme.textMuted }]}>$</Text>
                  <TextInput
                    style={[styles.input, styles.priceInput, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                    placeholder="350"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    value={precio}
                    onChangeText={setPrecio}
                  />
                  <Text style={[styles.pricePerText, { color: theme.textSecond }]}>MXN</Text>
                </View>
              </View>

              <View style={[styles.infoCard, { backgroundColor: vivra.terracota10, borderColor: vivra.terracota20 }]}>
                <Text style={{ fontSize: 18 }}>💡</Text>
                <Text style={[styles.infoCardText, { color: theme.text }]}>
                  Vivra cobra una comisión del 10% por cada reserva completada para el mantenimiento de la plataforma.
                </Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* PASO 4: Galería de Fotos */}
        {step === 4 && (
          <Animated.View entering={FadeInRight} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Galería de fotos</Text>
            <Text style={[styles.stepDesc, { color: theme.textSecond }]}>
              Sube fotos luminosas y de alta calidad. Los turistas prefieren experiencias con fotos detalladas del proceso artesanal.
            </Text>

            <View style={styles.galleryGrid}>
              {imagenes.map((img, idx) => (
                <View key={idx} style={[styles.photoCard, shadows.sm]}>
                  <Image source={{ uri: img }} style={styles.photoImg} />
                  <TouchableOpacity style={styles.removePhotoBtn} onPress={() => handleRemovePhoto(idx)}>
                    <Text style={{ color: '#fff', fontSize: 10 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}

              {imagenes.length < 4 && (
                <TouchableOpacity
                  style={[styles.addPhotoCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                  onPress={handleAddPhoto}
                  disabled={uploading}
                >
                  {uploading ? (
                    <ActivityIndicator size="small" color={vivra.terracota} />
                  ) : (
                    <>
                      <Text style={{ fontSize: 24, color: theme.textMuted }}>+</Text>
                      <Text style={[styles.addPhotoText, { color: theme.textMuted }]}>Subir Foto</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={[styles.bottomBar, { borderTopColor: theme.border }]}>
        <Text style={[styles.stepIndicatorText, { color: theme.textMuted }]}>
          Paso {step} de 4
        </Text>
        <VivraButton
          title={step === 4 ? 'Publicar Experiencia' : 'Continuar →'}
          onPress={handleNextStep}
          loading={createExpMutation.isPending}
          style={styles.actionBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.display, fontSize: fontSize.xl },
  progressText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  scrollContent: { paddingBottom: 100 },
  stepContainer: { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { fontFamily: fonts.display, fontSize: fontSize['2xl'], marginBottom: spacing.xs },
  stepDesc: { fontFamily: fonts.body, fontSize: fontSize.base, lineHeight: 22, marginBottom: spacing.md },

  form: { gap: spacing.md },
  inputWrap: { gap: 6 },
  inputLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm },
  input: {
    height: 50,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    fontFamily: fonts.body,
    fontSize: fontSize.base,
  },
  textArea: {
    height: 120,
    paddingTop: spacing.sm,
    textAlignVertical: 'top',
  },
  counterText: {
    fontSize: 10,
    fontFamily: fonts.medium,
    alignSelf: 'flex-end',
  },
  
  // Categoría chips scroll
  chipsScroll: { gap: spacing.sm, paddingVertical: 4 },
  catChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  catChipText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  // Paso 2: Ubicación
  mockMap: {
    height: 200,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    marginTop: spacing.md,
  },
  mockMapText: { fontFamily: fonts.medium, fontSize: fontSize.sm, textAlign: 'center' },

  // Paso 3: Precios
  priceInputBox: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  priceCurrency: { fontSize: 24, fontFamily: fonts.bold },
  priceInput: { flex: 1 },
  pricePerText: { fontFamily: fonts.bold, fontSize: fontSize.base },
  infoCard: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.sm,
    alignItems: 'center',
  },
  infoCardText: { fontFamily: fonts.body, fontSize: fontSize.xs, flex: 1, lineHeight: 18 },

  // Paso 4: Fotos
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.md },
  photoCard: { width: '46%', height: 130, borderRadius: radius.xl, overflow: 'hidden', position: 'relative' },
  photoImg: { width: '100%', height: '100%' },
  removePhotoBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoCard: {
    width: '46%',
    height: 130,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  // Sticky Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: 'transparent',
    borderTopWidth: 1,
  },
  stepIndicatorText: { fontFamily: fonts.medium, fontSize: fontSize.sm },
  actionBtn: { width: 180 },
});
