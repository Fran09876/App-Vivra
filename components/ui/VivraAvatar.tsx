import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { radius } from '../../lib/theme/spacing';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface VivraAvatarProps {
  uri?:    string;
  name?:   string;
  size?:   AvatarSize;
  style?:  ViewStyle;
  badge?:  string; // emoji or short text badge
}

const SIZES: Record<AvatarSize, number> = {
  xs: 28, sm: 36, md: 46, lg: 60, xl: 80,
};

export function VivraAvatar({ uri, name, size = 'md', style, badge }: VivraAvatarProps) {
  const dim = SIZES[size];
  const initials = name
    ? name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <View style={[styles.wrapper, style]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.img, { width: dim, height: dim, borderRadius: dim / 2 }]}
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { width: dim, height: dim, borderRadius: dim / 2 },
          ]}
        >
          <Text style={[styles.initials, { fontSize: dim * 0.36 }]}>{initials}</Text>
        </View>
      )}
      {badge && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:     { position: 'relative' },
  img:         { resizeMode: 'cover' },
  placeholder: {
    backgroundColor: vivra.maguey20,
    alignItems:      'center',
    justifyContent:  'center',
  },
  initials: {
    fontFamily: fonts.bold,
    color:      vivra.maguey,
  },
  badge: {
    position:        'absolute',
    bottom:          -2,
    right:           -2,
    backgroundColor: vivra.terracota,
    borderRadius:    radius.full,
    paddingHorizontal: 5,
    paddingVertical:   1,
    minWidth:          16,
    alignItems:        'center',
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize:   9,
    color:      '#fff',
  },
});
