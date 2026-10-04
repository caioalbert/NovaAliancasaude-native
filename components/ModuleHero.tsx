import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';

type Props = {
  title: string;
  memberName: string;
  planLabel: string;
  tint: string;
};

export function ModuleHero({ title, memberName, planLabel, tint }: Props) {
  return (
    <View style={[styles.hero, { borderLeftColor: tint }]}>
      <Text style={styles.greeting}>Olá, {memberName}</Text>
      <Text style={styles.title}>{title}</Text>
      <View style={[styles.planPill, { backgroundColor: `${tint}20` }]}>
        <Text style={[styles.planText, { color: tint }]}>{planLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  greeting: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  planPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  planText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
