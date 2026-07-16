import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Dimensions,
  ImageBackground,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVivraTheme } from '../lib/theme';
import { vivra } from '../lib/theme/colors';
import { fonts, fontSize } from '../lib/theme/typography';
import { spacing, radius, shadows } from '../lib/theme/spacing';
import api from '../lib/api/client';
import type { Experience } from '../types';

const { width: W, height: H } = Dimensions.get('window');

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  // Metadata especial de respuesta IA
  itinerary?: {
    day: string;
    activity: string;
    expId?: string; // ID real para navegación
    time: string;
  }[];
  tips?: string[];
  weather?: string;
  budget?: string;
}

const PRESET_CHIPS = [
  'Tengo solamente dos días',
  'Viajo con niños y familia',
  'Quiero conocer pueblos mágicos',
  'Busco comida tradicional',
  'No quiero gastar más de 2500 pesos'
];

export default function AIAsistenteScreen() {
  const { theme, isDark } = useVivraTheme();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: '¡Hola! Soy tu asistente personal de Vivra. Estoy aquí para diseñar tu itinerario perfecto por Oaxaca. ¿Tienes pocos días, viajas con niños, o buscas mezcal y pueblos mágicos? Dime qué te gustaría hacer.',
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Obtener experiencias para enlazarlas dinámicamente en el itinerario
  const { data: experiences } = useQuery({
    queryKey: ['experiencias'],
    queryFn: async () => {
      const res = await api.get<Experience[]>('/experiencias');
      return res.data;
    }
  });

  const getExperienceByCatOrTitle = (kw: string): string | undefined => {
    if (!experiences) return undefined;
    const match = experiences.find(
      e => e.categoria.toLowerCase().includes(kw.toLowerCase()) || 
           e.titulo.toLowerCase().includes(kw.toLowerCase())
    );
    return match?._id;
  };

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Simular respuesta inteligente basada en palabras clave
    setTimeout(() => {
      let aiText = 'Tengo una sugerencia fantástica para tu viaje. He preparado un plan de actividades que no te puedes perder.';
      let itinerary: Message['itinerary'] = [];
      let tips: string[] = [];
      let weather = 'Parcialmente nublado en Oaxaca de Juárez. Agradable para caminar.';
      let budget = 'Presupuesto optimizado.';

      const lowercaseText = text.toLowerCase();

      if (lowercaseText.includes('dos') || lowercaseText.includes('2')) {
        aiText = 'Aquí tienes una ruta de 2 días optimizada para ver lo mejor de Oaxaca sin prisas:';
        itinerary = [
          { day: 'Día 1', activity: 'Taller de Barro Negro tradicional', time: '09:00 AM', expId: getExperienceByCatOrTitle('barro') || getExperienceByCatOrTitle('artesanías') },
          { day: 'Día 1', activity: 'Clase de Cocina Oaxaqueña en el mercado', time: '02:00 PM', expId: getExperienceByCatOrTitle('cocina') || getExperienceByCatOrTitle('gastronomía') },
          { day: 'Día 2', activity: 'Senderismo por cafetales locales', time: '08:00 AM', expId: getExperienceByCatOrTitle('senderismo') || getExperienceByCatOrTitle('cafetales') },
          { day: 'Día 2', activity: 'Cata y Degustación de Mezcal artesanal', time: '05:00 PM', expId: getExperienceByCatOrTitle('mezcal') },
        ];
        tips = [
          'Inicia temprano el Día 1 para evitar filas en los talleres de barro.',
          'Lleva calzado cómodo para el senderismo del Día 2.'
        ];
        weather = '☀️ Soleado, temperatura máxima de 28°C. Usa protector solar.';
        budget = '💵 Aprox. $1,800 MXN por persona en total.';
      } else if (lowercaseText.includes('niño') || lowercaseText.includes('familia')) {
        aiText = '¡Viajar en familia es hermoso! He seleccionado experiencias interactivas y muy seguras para niños:';
        itinerary = [
          { day: 'Mañana', activity: 'Taller creativo de Alebrijes en Arrazola', time: '10:00 AM', expId: getExperienceByCatOrTitle('alebrijes') || getExperienceByCatOrTitle('artesanías') },
          { day: 'Tarde', activity: 'Visita guiada al Museo de las Culturas', time: '03:00 PM', expId: getExperienceByCatOrTitle('museos') || getExperienceByCatOrTitle('cultura') },
        ];
        tips = [
          'El taller de alebrijes es ideal para niños porque pintan sus propias figuras.',
          'Lleva agua embotellada y snacks saludables para el camino.'
        ];
        weather = '⛅ Templado por la mañana, lluvias ligeras posibles al atardecer.';
        budget = '💵 Aprox. $900 MXN por persona.';
      } else if (lowercaseText.includes('pueblos') || lowercaseText.includes('mágicos')) {
        aiText = 'Oaxaca cuenta con Pueblos Mágicos espectaculares. Te recomiendo esta excursión de un día:';
        itinerary = [
          { day: 'Mañana', activity: 'Explorar el Pueblo Mágico de Capulálpam de Méndez', time: '08:00 AM', expId: getExperienceByCatOrTitle('mágicos') || getExperienceByCatOrTitle('senderismo') },
          { day: 'Tarde', activity: 'Sesión de Temazcal purificador tradicional', time: '04:00 PM', expId: getExperienceByCatOrTitle('temazcal') },
        ];
        tips = [
          'Capulálpam está en la sierra, lleva un suéter ligero ya que hace frío.',
          'Reserva el temazcal con anticipación para asegurar cupo.'
        ];
        weather = '🍃 Clima fresco de montaña (16°C). Posibilidad de neblina.';
        budget = '💵 Aprox. $1,500 MXN por persona.';
      } else if (lowercaseText.includes('comida') || lowercaseText.includes('cocina') || lowercaseText.includes('gastronomía')) {
        aiText = 'Oaxaca es la capital culinaria de México. Prepárate para el festín:';
        itinerary = [
          { day: 'Mañana', activity: 'Tour de sabores por el Mercado 20 de Noviembre', time: '09:00 AM', expId: getExperienceByCatOrTitle('mercados') || getExperienceByCatOrTitle('gastronomía') },
          { day: 'Tarde', activity: 'Clase de cocina y elaboración de mole oaxaqueño', time: '02:00 PM', expId: getExperienceByCatOrTitle('cocina') },
        ];
        tips = [
          'Ve con hambre al Mercado 20 de Noviembre, especialmente al pasillo de humo.',
          'Prueba el agua de casita o el tejate para refrescarte.'
        ];
        weather = '☀️ Despejado y caluroso. Perfecto para aguas frescas.';
        budget = '💵 Aprox. $600 MXN por persona.';
      } else if (lowercaseText.includes('2500') || lowercaseText.includes('dinero') || lowercaseText.includes('presupuesto')) {
        aiText = 'Aquí tienes una excelente selección económica para no superar tu presupuesto de $2,500 MXN:';
        itinerary = [
          { day: 'Día 1', activity: 'Taller interactivo de Textiles y Telares en Mitla', time: '10:00 AM', expId: getExperienceByCatOrTitle('textiles') || getExperienceByCatOrTitle('artesanías') },
          { day: 'Día 2', activity: 'Sesión de Fotografía en calles de Santo Domingo', time: '05:00 PM', expId: getExperienceByCatOrTitle('fotografía') },
        ];
        tips = [
          'Los artesanos de Mitla te permiten probar el telar de pedal gratis.',
          'Camina por el andador turístico para ahorrar en transporte.'
        ];
        weather = '⛅ Agradable durante el día (22°C).';
        budget = '💵 Total estimado: $1,200 MXN (¡Ahorras más del 50%!).';
      } else {
        // Genérico
        aiText = `He buscado en nuestra plataforma experiencias alineadas con tu consulta. Te propongo el siguiente recorrido adaptado:`;
        itinerary = experiences ? experiences.slice(0, 2).map((e, idx) => ({
          day: `Parada ${idx + 1}`,
          activity: e.titulo,
          time: idx === 0 ? '10:00 AM' : '04:00 PM',
          expId: e._id
        })) : [];
        tips = ['Consulta con el prestador local las medidas de seguridad antes de asistir.'];
      }

      const aiMsg: Message = {
        id: Date.now().toString(),
        sender: 'ai',
        text: aiText,
        itinerary,
        tips,
        weather,
        budget,
      };

      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 2000);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ fontSize: 24, color: theme.text }}>‹</Text>
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: theme.text }]}>Guía Inteligente</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={[styles.statusText, { color: theme.textSecond }]}>Conectado</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Chat History */}
        <ScrollView
          style={styles.chatScroll}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => {
            const isAI = msg.sender === 'ai';
            return (
              <View
                key={msg.id}
                style={[
                  styles.msgRow,
                  { justifyContent: isAI ? 'flex-start' : 'flex-end' }
                ]}
              >
                {isAI && <Text style={styles.aiAvatar}>✨</Text>}
                
                <View style={{ maxWidth: W * 0.76, gap: spacing.sm }}>
                  <View style={[
                    styles.bubble,
                    {
                      backgroundColor: isAI ? theme.card : vivra.terracota,
                      borderTopLeftRadius: isAI ? 4 : radius.lg,
                      borderTopRightRadius: isAI ? radius.lg : 4,
                    },
                    shadows.sm
                  ]}>
                    <Text style={[
                      styles.msgText,
                      { color: isAI ? theme.text : '#fff' }
                    ]}>
                      {msg.text}
                    </Text>
                  </View>

                  {/* Renderizar Itinerario si existe */}
                  {isAI && msg.itinerary && msg.itinerary.length > 0 && (
                    <Animated.View entering={FadeInDown} style={styles.itineraryBox}>
                      <Text style={[styles.boxTitle, { color: theme.textSecond }]}>📅 PROPUESTA DE ITINERARIO</Text>
                      {msg.itinerary.map((item, idx) => (
                        <Pressable
                          key={idx}
                          style={[styles.itineraryItem, { backgroundColor: theme.inputBg, borderColor: theme.border }]}
                          onPress={() => {
                            if (item.expId) {
                              Haptics.selectionAsync();
                              router.push(`/experiencia/${item.expId}`);
                            }
                          }}
                        >
                          <View style={styles.itiIndicator}>
                            <Text style={styles.itiDay}>{item.day}</Text>
                            <Text style={styles.itiTime}>{item.time}</Text>
                          </View>
                          <View style={styles.itiContent}>
                            <Text style={[styles.itiAct, { color: theme.text }]} numberOfLines={1}>
                              {item.activity}
                            </Text>
                            {item.expId && (
                              <Text style={{ fontSize: 10, fontFamily: fonts.medium, color: vivra.cielo, marginTop: 2 }}>
                                Ver experiencia real →
                              </Text>
                            )}
                          </View>
                        </Pressable>
                      ))}
                    </Animated.View>
                  )}

                  {/* Clima y Presupuesto */}
                  {isAI && (msg.weather || msg.budget) && (
                    <Animated.View entering={FadeInDown} style={styles.metaBox}>
                      {msg.weather && (
                        <View style={[styles.metaRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
                          <Text style={styles.metaIcon}>☀️</Text>
                          <Text style={[styles.metaText, { color: theme.textSecond }]} numberOfLines={2}>
                            {msg.weather}
                          </Text>
                        </View>
                      )}
                      {msg.budget && (
                        <View style={[styles.metaRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
                          <Text style={styles.metaIcon}>💵</Text>
                          <Text style={[styles.metaText, { color: theme.textSecond }]}>
                            {msg.budget}
                          </Text>
                        </View>
                      )}
                    </Animated.View>
                  )}

                  {/* Tips/Consejos */}
                  {isAI && msg.tips && msg.tips.length > 0 && (
                    <Animated.View entering={FadeInDown} style={[styles.tipsBox, { backgroundColor: vivra.maguey10, borderColor: vivra.maguey20 }]}>
                      <Text style={[styles.tipsTitle, { color: vivra.maguey }]}>💡 CONSEJO VIVRA</Text>
                      {msg.tips.map((tip, idx) => (
                        <Text key={idx} style={[styles.tipText, { color: theme.textSecond }]}>
                          • {tip}
                        </Text>
                      ))}
                    </Animated.View>
                  )}
                </View>
              </View>
            );
          })}

          {isTyping && (
            <View style={styles.msgRow}>
              <Text style={styles.aiAvatar}>✨</Text>
              <View style={[styles.bubble, { backgroundColor: theme.card }]}>
                <ActivityIndicator size="small" color={vivra.terracota} />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Preset suggestions chips */}
        <View style={styles.chipsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {PRESET_CHIPS.map((chip) => (
              <TouchableOpacity
                key={chip}
                style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.border }]}
                onPress={() => handleSend(chip)}
              >
                <Text style={[styles.chipText, { color: theme.text }]}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Input Bar */}
        <View style={[styles.inputBar, { backgroundColor: theme.card, borderTopColor: theme.border }]}>
          <TextInput
            style={[styles.chatInput, { color: theme.text, backgroundColor: theme.inputBg }]}
            placeholder="Pregúntame algo..."
            placeholderTextColor={theme.textMuted}
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSend(inputText)}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: vivra.terracota }]}
            onPress={() => handleSend(inputText)}
          >
            <Text style={styles.sendIcon}>➔</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: { gap: 1 },
  title: { fontFamily: fonts.display, fontSize: fontSize.lg },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
  statusText: { fontSize: 10, fontFamily: fonts.medium },

  chatScroll: { flex: 1 },
  chatContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: 30 },
  
  msgRow: { flexDirection: 'row', gap: spacing.sm, marginVertical: 2 },
  aiAvatar: { fontSize: 18, width: 28, height: 28, textAlign: 'center', lineHeight: 28 },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.lg,
  },
  msgText: { fontFamily: fonts.body, fontSize: fontSize.base, lineHeight: 22 },

  // Itinerary Box
  itineraryBox: {
    padding: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(91, 158, 160, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(91, 158, 160, 0.2)',
    gap: spacing.sm,
  },
  boxTitle: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5 },
  itineraryItem: {
    flexDirection: 'row',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  itiIndicator: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: 'rgba(0,0,0,0.06)',
    paddingRight: spacing.sm,
    width: 65,
  },
  itiDay: { fontFamily: fonts.bold, fontSize: fontSize.sm, color: vivra.terracota },
  itiTime: { fontFamily: fonts.body, fontSize: 9, color: '#999', marginTop: 2 },
  itiContent: { flex: 1, justifyContent: 'center' },
  itiAct: { fontFamily: fonts.bold, fontSize: fontSize.sm },

  // Meta Box (Clima / Presupuesto)
  metaBox: { flexDirection: 'row', gap: spacing.sm },
  metaRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: 6,
  },
  metaIcon: { fontSize: 16 },
  metaText: { fontFamily: fonts.medium, fontSize: 10, flex: 1 },

  // Tips Box
  tipsBox: {
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: 4,
  },
  tipsTitle: { fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.5 },
  tipText: { fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 16 },

  // Preset chips
  chipsContainer: { height: 45 },
  chipsScroll: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipText: { fontFamily: fonts.medium, fontSize: fontSize.xs },

  // Input Bar
  inputBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
  },
  chatInput: {
    flex: 1,
    height: 44,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    fontFamily: fonts.body,
    fontSize: fontSize.base,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendIcon: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});
