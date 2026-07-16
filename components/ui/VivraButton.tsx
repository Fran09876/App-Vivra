import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { radius, spacing } from '../../lib/theme/spacing';
import { useVivraTheme } from '../../lib/theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size    = 'sm' | 'md' | 'lg';

interface VivraButtonProps {
  title:     string;
  onPress:   () => void;
  variant?:  Variant;
  size?:     Size;
  loading?:  boolean;
  disabled?: boolean;
  icon?:     React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  style?:    ViewStyle;
  textStyle?: TextStyle;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function VivraButton({
  title,
  onPress,
  variant  = 'primary',
  size     = 'md',
  loading  = false,
  disabled = false,
  icon,
  iconRight,
  fullWidth = false,
  style,
  textStyle,
}: VivraButtonProps) {
  const { theme, isDark } = useVivraTheme();
  const scale   = useSharedValue(1);
  const opacity = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity:   opacity.value,
  }));

  const handlePressIn = () => {
    scale.value   = withSpring(0.97, { damping: 15, stiffness: 300 });
    opacity.value = withTiming(0.9, { duration: 80 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePressOut = () => {
    scale.value   = withSpring(1, { damping: 15, stiffness: 300 });
    opacity.value = withTiming(1, { duration: 80 });
  };

  const containerStyle = [
    styles.base,
    styles[`size_${size}`],
    styles[`variant_${variant}`],
    isDark && styles[`${variant}_dark`],
    fullWidth && styles.fullWidth,
    (disabled || loading) && styles.disabled,
    style,
  ];

  const labelStyle = [
    styles.label,
    styles[`label_${size}`],
    styles[`label_${variant}`],
    textStyle,
  ];

  const isLight = ['primary', 'danger'].includes(variant);

  return (
    <AnimatedTouchable
      style={[animStyle, containerStyle]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      activeOpacity={1}
    >
      {loading ? (
        <ActivityIndicator
          color={isLight ? '#fff' : vivra.terracota}
          size="small"
        />
      ) : (
        <View style={styles.row}>
          {icon && <View style={styles.iconLeft}>{icon}</View>}
          <Text style={labelStyle}>{title}</Text>
          {iconRight && <View style={styles.iconRight}>{iconRight}</View>}
        </View>
      )}
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems:    'center',
    justifyContent:'center',
    borderRadius:  radius.md,
    flexDirection: 'row',
  },
  fullWidth: { width: '100%' },
  row:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconLeft:  { marginRight: 4 },
  iconRight: { marginLeft: 4 },

  // Sizes
  size_sm: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm - 2, minHeight: 38 },
  size_md: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md - 4, minHeight: 50 },
  size_lg: { paddingHorizontal: spacing.xl, paddingVertical: spacing.md,     minHeight: 58 },

  // Variants
  variant_primary:   { backgroundColor: vivra.terracota },
  variant_secondary: { backgroundColor: vivra.maguey },
  variant_ghost:     { backgroundColor: 'transparent' },
  variant_danger:    { backgroundColor: '#DC2626' },
  variant_outline:   {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: vivra.terracota,
  },

  // Dark overrides
  primary_dark:   { backgroundColor: vivra.terracota },
  secondary_dark: { backgroundColor: vivra.maguey },
  ghost_dark:     { backgroundColor: 'transparent' },
  danger_dark:    { backgroundColor: '#B91C1C' },
  outline_dark:   { borderColor: vivra.coral },

  disabled: { opacity: 0.45 },

  // Labels
  label: { fontFamily: fonts.bold, textAlign: 'center' },
  label_sm: { fontSize: fontSize.sm },
  label_md: { fontSize: fontSize.base },
  label_lg: { fontSize: fontSize.md },

  label_primary:   { color: '#FFFFFF' },
  label_secondary: { color: '#FFFFFF' },
  label_ghost:     { color: vivra.terracota },
  label_danger:    { color: '#FFFFFF' },
  label_outline:   { color: vivra.terracota },
});
