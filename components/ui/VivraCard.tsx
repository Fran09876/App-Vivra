import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { vivra } from '../../lib/theme/colors';
import { radius, shadows, spacing } from '../../lib/theme/spacing';
import { useVivraTheme } from '../../lib/theme';

interface VivraCardProps {
  children:   React.ReactNode;
  style?:     ViewStyle;
  elevated?:  boolean;
  onPress?:   () => void;
  noPadding?: boolean;
}

const AnimatedView = Animated.createAnimatedComponent(View);

export function VivraCard({
  children,
  style,
  elevated = false,
  onPress,
  noPadding = false,
}: VivraCardProps) {
  const { theme } = useVivraTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    if (onPress) scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  const content = (
    <AnimatedView
      style={[
        animStyle,
        styles.card,
        { backgroundColor: elevated ? theme.cardElevated : theme.card },
        elevated && shadows.md,
        !noPadding && styles.padding,
        style,
      ]}
    >
      {children}
    </AnimatedView>
  );

  if (onPress) {
    return (
      <Animated.View
        onTouchStart={handlePressIn}
        onTouchEnd={handlePressOut}
        onTouchCancel={handlePressOut}
      >
        {content}
      </Animated.View>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow:     'hidden',
  },
  padding: {
    padding: spacing.md,
  },
});
