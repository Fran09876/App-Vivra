import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, {
  FadeInRight,
  FadeOutLeft,
  Layout,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../lib/theme';
import { vivra } from '../lib/theme/colors';
import { fonts, fontSize } from '../lib/theme/typography';
import { spacing, radius, shadows } from '../lib/theme/spacing';
import { VivraButton } from '../components/ui/VivraButton';
import api from '../lib/api/client';
import type { Experience } from '../types';

const { width: W } = Dimensions.get('window');

const TIME_SLOTS = ['09:00 AM', '11:00 AM', '02:00 PM', '05:00 PM'];

export default function ReservarScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { theme, isDark } = useVivraTheme();
  const queryClient = useQueryClient();

  // Estados del Flujo
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [guests, setGuests] = useState<number>(1);

  // Estados de Tarjeta de Crédito (Mock Payment)
  const [cardNum, setCardNum] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVC, setCardCVC] = useState('');
  const [cardName, setCardName] = useState('');

  // Reanimated values for success animation
  const checkScale = useSharedValue(0);

  // Fetch de la experiencia para calcular precios reales
  const { data: exp } = useQuery({
    queryKey: ['experiencia', id],
    queryFn: async () => {
      const res = await api.get<Experience>(`/experiencias/${id}`);
      return res.data;
    },
    enabled: !!id,
  });

  // Generar próximos 7 días en Oaxaca
  const getUpcomingDays = () => {
    const days = [];
    const date = new Date();
    const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    for (let i = 1; i <= 7; i++) {
      const nextDate = new Date(date);
      nextDate.setDate(date.getDate() + i);
      days.push({
        dayName: daysOfWeek[nextDate.getDay()],
        dayNum: nextDate.getDate(),
        fullDateStr: nextDate.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
        isoDate: nextDate.toISOString().split('T')[0],
      });
    }
    return days;
  };

  const upcomingDays = getUpcomingDays();

  // Mutación para procesar la compra en el Backend
  const bookMutation = useMutation({
    mutationFn: async () => {
      return api.post('/carrito-comprar', {
        experiencia_id: id,
        fecha: selectedDate,
        horario: selectedTime,
        personas: guests,
      });
    },
    onSuccess: () => {
      // Invalidar caché de reservas y experiencias
      queryClient.invalidateQueries({ queryKey: ['mis-reservas'] });
      // Haptics y animación de éxito
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep(4);
      checkScale.value = withSequence(
        withSpring(1.2, { damping: 10, stiffness: 100 }),
        withSpring(1, { damping: 12 })
      );
    },
    onError: (err) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'No se pudo completar la reserva. Revisa tu conexión.');
    },
  });

  const handleNextStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 1) {
      if (!selectedDate || !selectedTime) {
        Alert.alert('Atención', 'Por favor selecciona una fecha y un horario.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      if (cardNum.length < 15 || cardExpiry.length < 5 || cardCVC.length < 3 || !cardName) {
        Alert.alert('Atención', 'Por favor completa todos los datos de la tarjeta.');
        return;
      }
      bookMutation.mutate();
    }
  };

  const handlePrevStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const incrementGuests = () => {
    if (guests < 10) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setGuests(guests + 1);
    }
  };

  const decrementGuests = () => {
    if (guests > 1) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setGuests(guests - 1);
    }
  };

  // Helper de formato de tarjeta
  const formatCardNumber = (text: string) => {
    const clean = text.replace(/\D/g, '');
    const groups = clean.match(/.{1,4}/g);
    return groups ? groups.slice(0, 4).join(' ') : clean;
  };

  const formatExpiry = (text: string) => {
    const clean = text.replace(/\D/g, '');
    if (clean.length >= 2) {
      return `${clean.slice(0, 2)}/${clean.slice(2, 4)}`;
    }
    return clean;
  };

  // Estilo animado para el checkmark en Step 4
  const successCheckStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const totalPayment = (exp?.precio ?? 0) * guests;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
      {/* Header (excepto en pantalla de éxito) */}
      {step !== 4 && (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => step === 1 ? router.back() : handlePrevStep()} style={styles.backBtn}>
            <Text style={{ fontSize: 24, color: theme.text }}>‹</Text>
          </TouchableOpacity>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Reservar viaje</Text>
            <Text style={[styles.progressText, { color: vivra.cielo }]}>Paso {step} de 3</Text>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* PASO 1: Fecha y Horario */}
        {step === 1 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>¿Cuándo quieres viajar?</Text>
            
            {/* Horizontal Calendar */}
            <Text style={[styles.subLabel, { color: theme.textSecond }]}>Selecciona una fecha</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.calendarScroll}>
              {upcomingDays.map((day) => {
                const isSelected = selectedDate === day.isoDate;
                return (
                  <TouchableOpacity
                    key={day.isoDate}
                    style={[
                      styles.dayCard,
                      {
                        backgroundColor: isSelected ? vivra.terracota : theme.card,
                        borderColor: isSelected ? 'transparent' : theme.border,
                      },
                      shadows.sm,
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedDate(day.isoDate);
                    }}
                  >
                    <Text style={[styles.dayName, { color: isSelected ? '#fff' : theme.textSecond }]}>
                      {day.dayName}
                    </Text>
                    <Text style={[styles.dayNum, { color: isSelected ? '#fff' : theme.text }]}>
                      {day.dayNum}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Horarios */}
            <Text style={[styles.subLabel, { color: theme.textSecond, marginTop: spacing.md }]}>Selecciona el horario</Text>
            <View style={styles.slotsGrid}>
              {TIME_SLOTS.map((time) => {
                const isSelected = selectedTime === time;
                return (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.timeSlot,
                      {
                        backgroundColor: isSelected ? vivra.terracota10 : theme.card,
                        borderColor: isSelected ? vivra.terracota : theme.border,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelectedTime(time);
                    }}
                  >
                    <Text style={[styles.timeSlotText, { color: isSelected ? vivra.terracota : theme.text }]}>
                      {time}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        )}

        {/* PASO 2: Cantidad de Personas */}
        {step === 2 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>¿Cuántas personas asisten?</Text>
            <Text style={[styles.stepDesc, { color: theme.textSecond }]}>
              Vive esta experiencia en grupo o en solitario. Máximo 10 personas por reserva.
            </Text>

            <View style={[styles.counterBox, { backgroundColor: theme.card }, shadows.sm]}>
              <TouchableOpacity style={[styles.counterBtn, { backgroundColor: theme.bg }]} onPress={decrementGuests}>
                <Text style={[styles.counterBtnText, { color: theme.text }]}>−</Text>
              </TouchableOpacity>
              <Text style={[styles.counterVal, { color: theme.text }]}>{guests}</Text>
              <TouchableOpacity style={[styles.counterBtn, { backgroundColor: theme.bg }]} onPress={incrementGuests}>
                <Text style={[styles.counterBtnText, { color: theme.text }]}>+</Text>
              </TouchableOpacity>
            </View>

            {exp && (
              <View style={[styles.summaryPreview, { borderColor: theme.border }]}>
                <Text style={[styles.summaryPreviewText, { color: theme.textMuted }]}>COSTO POR PERSONA</Text>
                <Text style={[styles.summaryPreviewPrice, { color: theme.text }]}>
                  ${exp.precio.toLocaleString('es-MX')} MXN
                </Text>
              </View>
            )}
          </Animated.View>
        )}

        {/* PASO 3: Simulación de Pago */}
        {step === 3 && (
          <Animated.View entering={FadeInRight} exiting={FadeOutLeft} style={styles.stepContainer}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Método de pago</Text>

            {/* Ilustración de Tarjeta de Crédito Premium */}
            <View style={[styles.cardIllustration, { backgroundColor: isDark ? '#1C1C1E' : vivra.maguey }, shadows.md]}>
              <View style={styles.cardIllusTop}>
                <Text style={styles.cardIllusBrand}>VIVRA CARD</Text>
                <Text style={styles.cardIllusType}>Visa</Text>
              </View>
              <Text style={styles.cardIllusNumber}>
                {cardNum ? cardNum : '•••• •••• •••• ••••'}
              </Text>
              <View style={styles.cardIllusRow}>
                <View>
                  <Text style={styles.cardIllusLabel}>TITULAR</Text>
                  <Text style={styles.cardIllusValue} numberOfLines={1}>
                    {cardName ? cardName.toUpperCase() : 'NOMBRE APELLIDO'}
                  </Text>
                </View>
                <View>
                  <Text style={styles.cardIllusLabel}>EXPIRA</Text>
                  <Text style={styles.cardIllusValue}>
                    {cardExpiry ? cardExpiry : 'MM/AA'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Formulario Inputs */}
            <View style={styles.form}>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Nombre en la tarjeta</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="Juan Pérez"
                  placeholderTextColor={theme.textMuted}
                  value={cardName}
                  onChangeText={setCardName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Número de tarjeta</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                  placeholder="4152 0000 0000 0000"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
                  maxLength={19}
                  value={cardNum}
                  onChangeText={(t) => setCardNum(formatCardNumber(t))}
                />
              </View>

              <View style={styles.rowInputs}>
                <View style={[styles.inputWrap, { flex: 1 }]}>
                  <Text style={[styles.inputLabel, { color: theme.textSecond }]}>Expiración</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                    placeholder="MM/AA"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    maxLength={5}
                    value={cardExpiry}
                    onChangeText={(t) => setCardExpiry(formatExpiry(t))}
                  />
                </View>
                <View style={[styles.inputWrap, { flex: 1 }]}>
                  <Text style={[styles.inputLabel, { color: theme.textSecond }]}>CVC</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                    placeholder="123"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={4}
                    value={cardCVC}
                    onChangeText={setCardCVC}
                  />
                </View>
              </View>
            </View>
          </Animated.View>
        )}

        {/* PASO 4: Pantalla de Éxito Memorable */}
        {step === 4 && (
          <Animated.View entering={FadeInRight} style={styles.successContainer}>
            <Animated.View style={[styles.successCircle, successCheckStyle]}>
              <Text style={{ fontSize: 52 }}>✨</Text>
            </Animated.View>
            
            <Text style={[styles.successTitle, { color: theme.text }]}>
              ¡Reserva Confirmada!
            </Text>
            <Text style={[styles.successSub, { color: theme.textSecond }]}>
              Tu aventura en Oaxaca está lista. Hemos guardado tu ticket digital en la pestaña de Reservas.
            </Text>

            {/* Pequeña tarjeta resumen troquelada */}
            <View style={[styles.resumenTicket, { backgroundColor: theme.card }, shadows.sm]}>
              <Text style={[styles.resumenCat, { color: vivra.terracota }]}>
                {exp?.categoria.toUpperCase()}
              </Text>
              <Text style={[styles.resumenTitle, { color: theme.text }]}>
                {exp?.titulo}
              </Text>
              <View style={styles.resumenMetaRow}>
                <Text style={[styles.resumenMeta, { color: theme.textSecond }]}>📅 {selectedDate}</Text>
                <Text style={[styles.resumenMeta, { color: theme.textSecond }]}>⏰ {selectedTime}</Text>
              </View>
              <View style={[styles.dashedBorder, { borderColor: theme.border }]} />
              <View style={styles.resumenBottom}>
                <Text style={{ fontSize: 11, fontFamily: fonts.medium, color: theme.textMuted }}>TOTAL PAGADO</Text>
                <Text style={{ fontSize: 18, fontFamily: fonts.display, color: vivra.terracota }}>
                  ${totalPayment.toLocaleString('es-MX')} MXN
                </Text>
              </View>
            </View>

            <VivraButton
              title="Ver mis Reservas"
              onPress={() => {
                router.dismissAll();
                router.replace('/(tabs)/reservas');
              }}
              style={styles.successBtn}
            />
          </Animated.View>
        )}
      </ScrollView>

      {/* Sticky Bottom Bar (excepto en éxito) */}
      {step !== 4 && (
        <View style={[styles.bottomBar, { borderTopColor: theme.border }]}>
          <View>
            <Text style={[styles.bottomLabel, { color: theme.textMuted }]}>TOTAL</Text>
            <Text style={[styles.bottomPrice, { color: vivra.terracota }]}>
              ${totalPayment.toLocaleString('es-MX')} MXN
            </Text>
          </View>
          <VivraButton
            title={step === 3 ? 'Confirmar y Pagar' : 'Continuar →'}
            onPress={handleNextStep}
            loading={bookMutation.isPending}
            style={styles.actionBtn}
          />
        </View>
      )}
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
  
  scrollContent: { paddingBottom: 120 },
  stepContainer: { padding: spacing.lg, gap: spacing.md },
  sectionTitle: { fontFamily: fonts.display, fontSize: fontSize['2xl'], marginBottom: spacing.xs },
  stepDesc: { fontFamily: fonts.body, fontSize: fontSize.base, lineHeight: 22, marginBottom: spacing.md },
  subLabel: { fontFamily: fonts.medium, fontSize: fontSize.sm },
  
  // Paso 1: Calendario
  calendarScroll: { gap: spacing.sm, paddingVertical: spacing.xs },
  dayCard: {
    width: 60,
    height: 80,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayName: { fontFamily: fonts.medium, fontSize: fontSize.xs },
  dayNum: { fontFamily: fonts.bold, fontSize: fontSize.md },
  
  // Horarios
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  timeSlot: {
    width: '47%',
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  timeSlotText: { fontFamily: fonts.bold, fontSize: fontSize.sm },

  // Paso 2: Contador
  counterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.xl,
    marginTop: spacing.md,
  },
  counterBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterBtnText: { fontSize: 24, fontWeight: 'bold' },
  counterVal: { fontFamily: fonts.display, fontSize: fontSize['2xl'] },
  summaryPreview: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
    borderStyle: 'dashed',
  },
  summaryPreviewText: { fontFamily: fonts.medium, fontSize: 9, letterSpacing: 0.5 },
  summaryPreviewPrice: { fontFamily: fonts.display, fontSize: fontSize.lg, marginTop: 4 },

  // Paso 3: Tarjeta Pago
  cardIllustration: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    height: 190,
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  cardIllusTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardIllusBrand: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: '#fff', letterSpacing: 1 },
  cardIllusType: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: '#fff', fontStyle: 'italic' },
  cardIllusNumber: { fontFamily: fonts.bold, fontSize: fontSize.lg, color: '#fff', letterSpacing: 2, marginVertical: spacing.md },
  cardIllusRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cardIllusLabel: { fontSize: 8, color: '#rgba(255,255,255,0.6)', fontFamily: fonts.medium, letterSpacing: 0.5 },
  cardIllusValue: { fontFamily: fonts.medium, fontSize: fontSize.sm, color: '#fff', marginTop: 2, maxWidth: 180 },
  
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
  rowInputs: { flexDirection: 'row', gap: spacing.md },

  // Paso 4: Éxito
  successContainer: {
    alignItems: 'center',
    padding: spacing.xl,
    paddingTop: H * 0.08,
    gap: spacing.md,
  },
  successCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: vivra.maguey10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  successTitle: { fontFamily: fonts.display, fontSize: fontSize['3xl'] },
  successSub: { fontFamily: fonts.body, fontSize: fontSize.base, textAlign: 'center', lineHeight: 22, paddingHorizontal: spacing.sm },
  resumenTicket: {
    width: '100%',
    borderRadius: radius.xl,
    padding: spacing.md,
    marginTop: spacing.md,
    gap: 4,
  },
  resumenCat: { fontFamily: fonts.medium, fontSize: fontSize.xs - 1, letterSpacing: 0.5 },
  resumenTitle: { fontFamily: fonts.bold, fontSize: fontSize.base },
  resumenMetaRow: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  resumenMeta: { fontFamily: fonts.body, fontSize: fontSize.xs },
  dashedBorder: { borderWidth: 0.5, borderStyle: 'dashed', borderRadius: 1, marginVertical: spacing.md },
  resumenBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  successBtn: { marginTop: spacing.xl, width: '100%' },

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
  bottomLabel: { fontFamily: fonts.medium, fontSize: 9, letterSpacing: 0.5 },
  bottomPrice: { fontFamily: fonts.display, fontSize: fontSize.lg },
  actionBtn: { width: 160 },
});
