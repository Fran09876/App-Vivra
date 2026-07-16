import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import { useVivraTheme } from '../../lib/theme';
import { radius } from '../../lib/theme/spacing';

interface SkeletonBoxProps {
  width:   number | string;
  height:  number;
  style?:  ViewStyle;
  rounded?: boolean;
}

function SkeletonBox({ width, height, style, rounded }: SkeletonBoxProps) {
  const { theme, isDark } = useVivraTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.4, 0.9]),
  }));

  const bg = isDark ? '#2A2A2A' : '#E8E0D0';

  return (
    <Animated.View
      style={[
        animStyle,
        {
          width,
          height,
          backgroundColor: bg,
          borderRadius: rounded ? height / 2 : radius.md,
        },
        style,
      ]}
    />
  );
}

// ─── Skeleton de ExperienceCard ───────────────────────────────────────────────
export function ExperienceCardSkeleton() {
  const { theme } = useVivraTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <SkeletonBox width="100%" height={200} style={{ borderRadius: 16, marginBottom: 12 }} />
      <SkeletonBox width="70%"  height={16} style={{ marginBottom: 8 }} />
      <SkeletonBox width="50%"  height={13} style={{ marginBottom: 8 }} />
      <SkeletonBox width="35%"  height={13} />
    </View>
  );
}

// ─── Skeleton de una línea ────────────────────────────────────────────────────
export function LineSkeleton({ width = '100%', height = 14, style }: Partial<SkeletonBoxProps>) {
  return <SkeletonBox width={width as string} height={height} style={style} />;
}

// ─── Skeleton de lista ────────────────────────────────────────────────────────
export function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View style={{ gap: 16, padding: 16 }}>
      {Array.from({ length: count }, (_, i) => (
        <ExperienceCardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding:      16,
    width:        '100%',
  },
});
