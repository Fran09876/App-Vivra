import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { vivra } from '../../lib/theme/colors';

interface StarRatingProps {
  value:      number;
  maxStars?:  number;
  size?:      number;
  interactive?: boolean;
  onChange?:  (rating: number) => void;
}

export function StarRating({
  value,
  maxStars    = 5,
  size        = 20,
  interactive = false,
  onChange,
}: StarRatingProps) {
  const scales = Array.from({ length: maxStars }, () => useSharedValue(1));

  const animStyles = scales.map(s =>
    useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }))
  );

  const handlePress = (index: number) => {
    if (!interactive) return;
    scales[index].value = withSequence(
      withSpring(1.4, { damping: 10, stiffness: 300 }),
      withSpring(1,   { damping: 10, stiffness: 300 })
    );
    Haptics.selectionAsync();
    onChange?.(index + 1);
  };

  return (
    <View style={styles.row}>
      {Array.from({ length: maxStars }, (_, i) => {
        const filled = i < Math.round(value);
        return (
          <Animated.View key={i} style={animStyles[i]}>
            <TouchableOpacity
              onPress={() => handlePress(i)}
              disabled={!interactive}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: size, color: filled ? vivra.cempasuchil : '#D4C5A9' }}>
                ★
              </Text>
            </TouchableOpacity>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2, alignItems: 'center' },
});
