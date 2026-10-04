import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { formatCurrency } from '@/lib/format';
import type { Cadastro } from '@/types/cadastro';

type Props = {
  cadastro: Cadastro;
};

export function PlanStatusCard({ cadastro }: Props) {
  const isActive = cadastro.status === 'ATIVO';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Meu plano</Text>
        <View style={[styles.badge, isActive ? styles.badgeActive : styles.badgePending]}>
          <Text style={[styles.badgeText, isActive ? styles.badgeTextActive : styles.badgeTextPending]}>
            {cadastro.status}
          </Text>
        </View>
      </View>
      <View style={styles.grid}>
        <View style={styles.cell}>
          <Text style={styles.label}>Plano</Text>
          <Text style={styles.value}>{cadastro.tipo_plano}</Text>
        </View>
        <View style={styles.cell}>
          <Text style={styles.label}>Mensalidade</Text>
          <Text style={styles.value}>{formatCurrency(cadastro.mensalidade_valor)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.text,
  },
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeActive: {
    backgroundColor: colors.successBg,
  },
  badgePending: {
    backgroundColor: colors.warningBg,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  badgeTextActive: {
    color: colors.success,
  },
  badgeTextPending: {
    color: colors.warning,
  },
  grid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  cell: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: colors.textMuted,
  },
  value: {
    marginTop: 4,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
});
