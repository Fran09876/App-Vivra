// Vivra Design System — Colores oficiales del branding
export const vivra = {
  // ─── Colores de marca oficiales ───────────────────────────────────
  maguey:      '#3B5E2B', // Verde oscuro — logo, naturaleza, CTAs
  cielo:       '#5B9EA0', // Teal — IA, info, chips
  terracota:   '#C4522A', // Rojo terracota — CTA primario, precios
  cempasuchil: '#E8B84B', // Dorado — estrellas, premium
  coral:       '#E8706A', // Coral — favoritos, likes, alertas
  crema:       '#F5EFE0', // Crema cálida — fondo light
  obsidiana:   '#0D0D0D', // Negro profundo — fondo dark, hero
  arena:       '#D4C5A9', // Arena — bordes, separadores
  negro:       '#1C1C1E', // Grafito — texto principal
  blanco:      '#FFFFFF', // Blanco puro

  // ─── Variantes con opacidad ───────────────────────────────────────
  maguey10:      'rgba(59, 94, 43, 0.1)',
  maguey20:      'rgba(59, 94, 43, 0.2)',
  terracota10:   'rgba(196, 82, 42, 0.1)',
  terracota20:   'rgba(196, 82, 42, 0.2)',
  cielo10:       'rgba(91, 158, 160, 0.1)',
  cielo20:       'rgba(91, 158, 160, 0.2)',
  cempasuchil10: 'rgba(232, 184, 75, 0.1)',
  coral10:       'rgba(232, 112, 106, 0.1)',
  negro60:       'rgba(28, 28, 30, 0.6)',
  negro30:       'rgba(28, 28, 30, 0.3)',
  blanco80:      'rgba(255, 255, 255, 0.8)',
  blanco60:      'rgba(255, 255, 255, 0.6)',
  blanco20:      'rgba(255, 255, 255, 0.2)',
} as const;

// ─── Temas Light / Dark ───────────────────────────────────────────────
export const lightTheme = {
  bg:          '#F5EFE0',
  surface:     '#FDFAF4',
  card:        '#FFFFFF',
  cardElevated:'#FFFFFF',
  border:      '#E8E0D0',
  borderLight: '#F0E8D8',
  text:        '#1C1C1E',
  textSecond:  '#6B6B6B',
  textMuted:   '#9A9A9A',
  inputBg:     '#FFFFFF',
  overlay:     'rgba(28, 28, 30, 0.5)',
  tabBar:      'rgba(245, 239, 224, 0.92)',
  header:      'rgba(245, 239, 224, 0.95)',
} as const;

export const darkTheme = {
  bg:          '#0D0D0D',
  surface:     '#1C1C1C',
  card:        '#262626',
  cardElevated:'#2E2E2E',
  border:      '#333333',
  borderLight: '#2A2A2A',
  text:        '#F5EFE0',
  textSecond:  '#A8A8A8',
  textMuted:   '#6B6B6B',
  inputBg:     '#1C1C1C',
  overlay:     'rgba(0, 0, 0, 0.7)',
  tabBar:      'rgba(13, 13, 13, 0.92)',
  header:      'rgba(13, 13, 13, 0.95)',
} as const;

export type Theme = typeof lightTheme;
