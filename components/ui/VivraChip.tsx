import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { radius, spacing } from '../../lib/theme/spacing';
import { useVivraTheme } from '../../lib/theme';

type ChipVariant = 'default' | 'selected' | 'maguey' | 'cielo' | 'cempasuchil';

interface VivraChipProps {
  label:      string;
  onPress?:   () => void;
  selected?:  boolean;
  variant?:   ChipVariant;
  icon?:      React.ReactNode;
  style?:     ViewStyle;
  textStyle?: TextStyle;
  small?:     boolean;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function VivraChip({
  label,
  onPress,
  selected = false,
  variant  = 'default',
  icon,
  style,
  textStyle,
  small = false,
}: VivraChipProps) {
  const { theme, isDark } = useVivraTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.94, { damping: 15 });
    setTimeout(() => { scale.value = withSpring(1, { damping: 15 }); }, 100);
    Haptics.selectionAsync();
    onPress?.();
  };

  const bg = selected
    ? vivra.terracota
    : isDark
    ? 'rgba(255,255,255,0.08)'
    : vivra.terracota10;

  const textColor = selected
    ? '#fff'
    : isDark
    ? vivra.crema
    : vivra.negro;

  return (
    <AnimatedTouchable
      style={[animStyle, styles.chip, { backgroundColor: bg }, small && styles.small, style]}
      onPress={handlePress}
      activeOpacity={1}
    >
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.label, { color: textColor }, small && styles.smallText, textStyle]}>
        {label}
      </Text>
    </AnimatedTouchable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.sm - 1,
    borderRadius:   radius.full,
    gap: 6,
  },
  small: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical:   spacing.xs,
  },
  icon: { marginRight: 2 },
  label: {
    fontFamily: fonts.medium,
    fontSize:   fontSize.sm,
    letterSpacing: 0.2,
  },
  smallText: { fontSize: fontSize.xs },
});
