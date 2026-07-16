// Vivra Design System — Tipografía
export const fonts = {
  display:  'PlayfairDisplay_700Bold',
  serif:    'PlayfairDisplay_400Regular',
  serifIt:  'PlayfairDisplay_400Regular_Italic',
  body:     'DMSans_400Regular',
  medium:   'DMSans_500Medium',
  bold:     'DMSans_700Bold',
} as const;

export const fontSize = {
  xs:   11,
  sm:   13,
  base: 15,
  md:   17,
  lg:   20,
  xl:   24,
  '2xl': 28,
  '3xl': 34,
  '4xl': 42,
  hero:  56,
} as const;

export const lineHeight = {
  tight:  1.2,
  normal: 1.5,
  relaxed:1.7,
} as const;

export const letterSpacing = {
  tight:  -0.5,
  normal: 0,
  wide:   0.5,
  wider:  1.5,
  widest: 3,
} as const;
