import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useState, useEffect } from 'react';
import { colors, radius, spacing } from '@/constants/theme';
import { formatCpf, cpfDigits } from '@/lib/format';
import type { Dependente } from '@/types/cadastro';
import { RELACOES, SEXOS } from '@/types/cadastro';

export type DependenteFormData = {
  nome: string;
  cpf: string;
  data_nascimento: string;
  relacao: string;
  email: string;
  telefone_celular: string;
  sexo: string;
};

const EMPTY_FORM: DependenteFormData = {
  nome: '',
  cpf: '',
  data_nascimento: '',
  relacao: '',
  email: '',
  telefone_celular: '',
  sexo: '',
};

type Props = {
  visible: boolean;
  editing: Dependente | null;
  isSaving: boolean;
  error: string;
  upgradePrice?: string;
  onClose: () => void;
  onSave: (data: DependenteFormData) => void;
};

export function DependenteFormModal({ visible, editing, isSaving, error, upgradePrice, onClose, onSave }: Props) {
  const [form, setForm] = useState<DependenteFormData>(EMPTY_FORM);

  useEffect(() => {
    if (editing) {
      // The modal intentionally resets its draft whenever the selected record changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm({
        nome:             editing.nome,
        cpf:              editing.cpf ?? '',
        data_nascimento:  editing.data_nascimento ?? '',
        relacao:          editing.relacao,
        email:            editing.email ?? '',
        telefone_celular: editing.telefone_celular ?? '',
        sexo:             editing.sexo ?? '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editing, visible]);

  const field = (key: keyof DependenteFormData, value: string) =>
    setForm(prev => ({ ...prev, [key]: value }));

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onClose} disabled={isSaving} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>
            {upgradePrice ? 'Upgrade para o Plano Familiar' : editing ? 'Editar Dependente' : 'Adicionar Dependente'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {upgradePrice && <Text style={styles.upgradeDetails}>Nova mensalidade de {upgradePrice}. Preencha os dados do primeiro dependente para confirmar.</Text>}
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Nome */}
          <Field label="Nome completo *">
            <TextInput
              style={styles.input}
              value={form.nome}
              onChangeText={v => field('nome', v)}
              placeholder="Nome completo"
              autoCapitalize="words"
              returnKeyType="next"
            />
          </Field>

          {/* CPF */}
          <Field label="CPF *">
            <TextInput
              style={styles.input}
              value={formatCpf(form.cpf)}
              onChangeText={v => field('cpf', cpfDigits(v))}
              placeholder="000.000.000-00"
              keyboardType="number-pad"
              maxLength={14}
            />
          </Field>

          {/* Data de nascimento */}
          <Field label="Data de nascimento *">
            <TextInput
              style={styles.input}
              value={form.data_nascimento}
              onChangeText={v => {
                // Aceita YYYY-MM-DD ou DD/MM/YYYY
                const nums = v.replace(/\D/g, '').slice(0, 8);
                const formatted = nums
                  .replace(/(\d{4})(\d)/, '$1-$2')
                  .replace(/(\d{4}-\d{2})(\d)/, '$1-$2');
                field('data_nascimento', formatted);
              }}
              placeholder="AAAA-MM-DD"
              keyboardType="number-pad"
              maxLength={10}
            />
          </Field>

          {/* Relação — Picker nativo via segmented */}
          <Field label="Relação *">
            <View style={styles.pillRow}>
              {RELACOES.map(r => (
                <Pressable
                  key={r}
                  style={[styles.pill, form.relacao === r && styles.pillActive]}
                  onPress={() => field('relacao', r)}
                >
                  <Text style={[styles.pillText, form.relacao === r && styles.pillTextActive]}>
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Field>

          {/* Sexo */}
          <Field label="Sexo">
            <View style={styles.pillRow}>
              {SEXOS.map(s => (
                <Pressable
                  key={s}
                  style={[styles.pill, form.sexo === s && styles.pillActive]}
                  onPress={() => field('sexo', s)}
                >
                  <Text style={[styles.pillText, form.sexo === s && styles.pillTextActive]}>
                    {s}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Field>

          {/* Email */}
          <Field label="E-mail">
            <TextInput
              style={styles.input}
              value={form.email}
              onChangeText={v => field('email', v)}
              placeholder="email@exemplo.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </Field>

          {/* Telefone */}
          <Field label="Telefone celular">
            <TextInput
              style={styles.input}
              value={form.telefone_celular}
              onChangeText={v => field('telefone_celular', v)}
              placeholder="(00) 00000-0000"
              keyboardType="phone-pad"
              maxLength={15}
            />
          </Field>

          {/* Botão salvar */}
          <Pressable
            style={({ pressed }) => [styles.saveBtn, (pressed || isSaving) && styles.saveBtnPressed]}
            onPress={() => onSave(form)}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.saveBtnText}>
                {upgradePrice ? 'Confirmar upgrade' : editing ? 'Salvar alterações' : 'Adicionar dependente'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  upgradeDetails: { color: colors.text, lineHeight: 22 },
  flex: { flex: 1, backgroundColor: colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  closeBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '600', color: colors.text },

  body: { padding: spacing.lg, paddingBottom: spacing.xl },

  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#804657',
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 14 },

  field:    { marginBottom: spacing.md },
  label:    { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.card,
  },

  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText:       { fontSize: 14, color: colors.textMuted },
  pillTextActive: { color: colors.surface, fontWeight: '600' },

  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  saveBtnPressed: { opacity: 0.8 },
  saveBtnText:    { color: colors.surface, fontSize: 16, fontWeight: '700' },
});
