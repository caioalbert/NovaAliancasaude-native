import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';

type Props = {
  title: string;
  subtitle?: string;
  accent?: string;
  inverted?: boolean;
};

export function ScreenHeader({ title, subtitle, accent = colors.primary, inverted = false }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <Text style={[styles.title, inverted && styles.titleInverted]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, inverted && styles.subtitleInverted]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.lg,
  },
  accent: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textMuted,
  },
  titleInverted: {
    color: colors.surface,
  },
  subtitleInverted: {
    color: colors.midnightMuted,
  },
});
