import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { formatDate, formatCpf, initials } from '@/lib/format';
import type { Dependente } from '@/types/cadastro';

type Props = {
  dependente: Dependente;
  onEdit?: () => void;
  onDelete?: () => void;
};

export function DependenteCard({ dependente, onEdit, onDelete }: Props) {
  return (
    <View style={styles.card}>
      {/* Avatar + Info */}
      <View style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(dependente.nome)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{dependente.nome}</Text>
          <Text style={styles.relacao}>{dependente.relacao}</Text>
          {dependente.cpf ? (
            <Text style={styles.meta}>{formatCpf(dependente.cpf)}</Text>
          ) : null}
          {dependente.data_nascimento ? (
            <Text style={styles.meta}>Nasc.: {formatDate(dependente.data_nascimento)}</Text>
          ) : null}
        </View>
      </View>

      {/* Actions */}
      {onEdit && onDelete && <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.btnEdit, pressed && styles.pressed]}
          onPress={onEdit}
          accessibilityLabel={`Editar ${dependente.nome}`}
        >
          <Ionicons name="pencil" size={16} color={colors.link} />
          <Text style={styles.btnEditText}>Editar</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btnDelete, pressed && styles.pressed]}
          onPress={onDelete}
          accessibilityLabel={`Remover ${dependente.nome}`}
        >
          <Ionicons name="trash" size={16} color={colors.danger} />
          <Text style={styles.btnDeleteText}>Remover</Text>
        </Pressable>
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  info: { flex: 1 },
  name:   { fontSize: 16, fontWeight: '600', color: colors.text },
  relacao:{ fontSize: 13, color: colors.textMuted, marginTop: 2 },
  meta:   { fontSize: 12, color: colors.textMuted, marginTop: 2 },

  actions: { flexDirection: 'row', gap: spacing.sm },
  btnEdit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 8,
  },
  btnEditText: { color: colors.link, fontSize: 14, fontWeight: '500' },

  btnDelete: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#804657',
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    paddingVertical: 8,
  },
  btnDeleteText: { color: colors.danger, fontSize: 14, fontWeight: '500' },

  pressed: { opacity: 0.75 },
});
