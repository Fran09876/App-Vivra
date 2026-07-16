import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { vivra } from '../../lib/theme/colors';
import { fonts, fontSize } from '../../lib/theme/typography';
import { radius, spacing } from '../../lib/theme/spacing';
import { VivraButton } from './VivraButton';
import { useVivraTheme } from '../../lib/theme';

interface EmptyStateProps {
  emoji?:    string;
  title:     string;
  subtitle?: string;
  action?:   { label: string; onPress: () => void };
}

export function EmptyState({ emoji = '🌿', title, subtitle, action }: EmptyStateProps) {
  const { theme } = useVivraTheme();
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {subtitle && (
        <Text style={[styles.subtitle, { color: theme.textSecond }]}>{subtitle}</Text>
      )}
      {action && (
        <VivraButton
          title={action.label}
          onPress={action.onPress}
          variant="outline"
          style={styles.button}
        />
      )}
    </View>
  );
}

// ─── Error State ─────────────────────────────────────────────────────────────
interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Algo salió mal', onRetry }: ErrorStateProps) {
  const { theme } = useVivraTheme();
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>⚠️</Text>
      <Text style={[styles.title, { color: theme.text }]}>{message}</Text>
      {onRetry && (
        <VivraButton
          title="Intentar de nuevo"
          onPress={onRetry}
          variant="outline"
          style={styles.button}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'center',
    padding:         spacing.xl,
    gap:             12,
  },
  emoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  title: {
    fontFamily:  fonts.bold,
    fontSize:    fontSize.lg,
    textAlign:   'center',
  },
  subtitle: {
    fontFamily:  fonts.body,
    fontSize:    fontSize.base,
    textAlign:   'center',
    lineHeight:  22,
  },
  button: {
    marginTop: spacing.md,
    minWidth:  160,
  },
});
