import { appServicesDescription } from '@/constants/copy';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ACCOUNT_DELETION_URL, PRIVACY_POLICY_URL, SUPPORT_EMAIL } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, ApiError } from '@/lib/api/client';
import { formatCurrency, initials, maskCpf } from '@/lib/format';

type EditableProfile = {
  nome: string;
  email: string;
  telefone: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
};

type ProfileFieldProps = TextInputProps & { label: string };

function ProfileField({ label, ...inputProps }: ProfileFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput {...inputProps} style={styles.input} placeholderTextColor="#9CA3AF" />
    </View>
  );
}

function DataRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.dataRow}>
      <Text style={styles.dataLabel}>{label}</Text>
      <Text style={[styles.dataValue, !value && styles.dataValueEmpty]}>
        {value || 'Não informado'}
      </Text>
    </View>
  );
}

export default function PerfilScreen() {
  const { cadastro, logout, token, refreshCadastro, isDependente, biometricLabel, biometricEnabled, setBiometrics } = useAuth();
  const [form, setForm] = useState<EditableProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function resetDemonstration() {
    if (!token || isSaving) return;
    setIsSaving(true);
    try {
      await apiFetch('/api/cliente/demonstracao', { method: 'POST', token });
      await refreshCadastro();
      setForm(null);
      Alert.alert('Demonstração reiniciada');
    } catch (error) {
      Alert.alert('Não foi possível reiniciar', error instanceof ApiError ? error.message : 'Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  }

  const handleLogout = () => {
    Alert.alert('Sair', 'Deseja encerrar sua sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => logout() },
    ]);
  };

  if (!cadastro) return null;

  const address = [
    [cadastro.endereco, cadastro.numero].filter(Boolean).join(', '),
    cadastro.complemento,
    cadastro.bairro,
    [cadastro.cidade, cadastro.estado].filter(Boolean).join(' - '),
    cadastro.cep ? `CEP ${cadastro.cep}` : null,
  ].filter(Boolean).join('\n');

  const startEditing = () => {
    setForm({
      nome: cadastro.nome || '',
      email: cadastro.email || '',
      telefone: cadastro.telefone || '',
      endereco: cadastro.endereco || '',
      numero: cadastro.numero || '',
      complemento: cadastro.complemento || '',
      bairro: cadastro.bairro || '',
      cidade: cadastro.cidade || '',
      estado: cadastro.estado || '',
      cep: cadastro.cep || '',
    });
  };

  const updateField = (field: keyof EditableProfile, value: string) => {
    setForm((current) => current ? { ...current, [field]: value } : current);
  };

  const saveProfile = async () => {
    if (!form || !token) return;
    setIsSaving(true);
    try {
      await apiFetch('/api/cliente/me', {
        method: 'PUT',
        token,
        body: JSON.stringify(form),
      });
      await refreshCadastro();
      setForm(null);
      Alert.alert('Dados atualizados', 'Suas informações foram salvas com sucesso.');
    } catch (error) {
      Alert.alert(
        'Não foi possível salvar',
        error instanceof ApiError ? error.message : 'Verifique sua conexão e tente novamente.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: spacing.md }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Minha Conta" subtitle="Informações pessoais e plano atual" accent={colors.secondary} inverted />

      {cadastro.demo && !isDependente && (
        <View style={[styles.dataCard, styles.demoCard]}>
          <Text style={styles.sectionTitle}>Conta de demonstração</Text>
          <Text style={styles.sectionSubtitle}>Pagamentos e consultas são simulados.</Text>
          <Pressable
            accessibilityRole="button"
            disabled={isSaving}
            style={styles.linkButton}
            onPress={() => Alert.alert('Reiniciar demonstração?', 'Os pagamentos, dependentes, dados e consultas de demonstração voltarão ao estado inicial.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Reiniciar', style: 'destructive', onPress: () => void resetDemonstration() },
            ])}
          >
            <Text style={styles.linkButtonText}>Reiniciar demonstração</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.identityCard}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials(cadastro.nome)}</Text></View>
        <View style={styles.identityInfo}>
          <Text style={styles.name}>{cadastro.nome}</Text>
          <Text style={styles.cpf}>{maskCpf(cadastro.cpf)}</Text>
          {isDependente ? <Text style={styles.dependentBadge}>DEPENDENTE</Text> : null}
        </View>
      </View>

      <View style={styles.planCard}>
        <Text style={styles.eyebrow}>PLANO ATUAL</Text>
        <Text style={styles.planName}>{cadastro.tipo_plano || 'Plano Nova Aliança'}</Text>
        <View style={styles.planSummary}>
          <View>
            <Text style={styles.planDetailLabel}>Mensalidade</Text>
            <Text style={styles.planDetailValue}>{formatCurrency(cadastro.mensalidade_valor)}/mês</Text>
          </View>
          <View style={styles.statusBadge}><Text style={styles.statusText}>{cadastro.status || 'ATIVO'}</Text></View>
        </View>
      </View>

      <View style={styles.dataCard}>
        <View style={styles.sectionHeading}>
          <View style={styles.sectionHeadingText}>
            <Text style={styles.sectionTitle}>Dados pessoais</Text>
            <Text style={styles.sectionSubtitle}>Mantenha seus dados de contato atualizados</Text>
          </View>
          {!isDependente && !form ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Editar dados pessoais" onPress={startEditing} style={styles.editButton}>
              <Text style={styles.editButtonText}>Editar</Text>
            </Pressable>
          ) : null}
        </View>

        {form ? (
          <View style={styles.form}>
            <ProfileField label="Nome completo" value={form.nome} onChangeText={(value) => updateField('nome', value)} autoCapitalize="words" />
            <ProfileField label="E-mail" value={form.email} onChangeText={(value) => updateField('email', value)} keyboardType="email-address" autoCapitalize="none" />
            <ProfileField label="Celular" value={form.telefone} onChangeText={(value) => updateField('telefone', value)} keyboardType="phone-pad" />
            <ProfileField label="Endereço" value={form.endereco} onChangeText={(value) => updateField('endereco', value)} autoCapitalize="words" />
            <View style={styles.fieldRow}>
              <View style={styles.numberField}><ProfileField label="Número" value={form.numero} onChangeText={(value) => updateField('numero', value)} keyboardType="number-pad" /></View>
              <View style={styles.complementField}><ProfileField label="Complemento" value={form.complemento} onChangeText={(value) => updateField('complemento', value)} /></View>
            </View>
            <ProfileField label="Bairro" value={form.bairro} onChangeText={(value) => updateField('bairro', value)} autoCapitalize="words" />
            <ProfileField label="Cidade" value={form.cidade} onChangeText={(value) => updateField('cidade', value)} autoCapitalize="words" />
            <View style={styles.fieldRow}>
              <View style={styles.stateField}><ProfileField label="UF" value={form.estado} onChangeText={(value) => updateField('estado', value.toUpperCase().slice(0, 2))} autoCapitalize="characters" maxLength={2} /></View>
              <View style={styles.cepField}><ProfileField label="CEP" value={form.cep} onChangeText={(value) => updateField('cep', value)} keyboardType="number-pad" /></View>
            </View>

            <View style={styles.formActions}>
              <Pressable accessibilityRole="button" disabled={isSaving} onPress={() => setForm(null)} style={styles.cancelButton}><Text style={styles.cancelButtonText}>Cancelar</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={isSaving} onPress={saveProfile} style={[styles.saveButton, isSaving && styles.disabledButton]}>
                {isSaving ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.saveButtonText}>Salvar alterações</Text>}
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.dataList}>
            <DataRow label="E-mail" value={cadastro.email} />
            <DataRow label="Celular" value={cadastro.telefone} />
            <DataRow label="Endereço" value={address} />
            {isDependente ? <Text style={styles.dependentHint}>Alterações do cadastro principal devem ser feitas pelo titular.</Text> : null}
          </View>
        )}
      </View>

      <View style={[styles.dataCard, styles.supportCard]}>
        <Text style={styles.sectionTitle}>Sobre o app</Text>
        <Text style={styles.sectionSubtitle}>{appServicesDescription}</Text>
      </View>
      {biometricLabel && <View style={[styles.dataCard, styles.supportCard]}>
        <Text style={styles.sectionTitle}>Acesso com {biometricLabel}</Text>
        <Text style={styles.sectionSubtitle}>Desbloqueie sua sessão com a biometria do aparelho. A senha continua necessária quando a sessão expirar.</Text>
        <Pressable accessibilityRole="button" style={styles.linkButton} onPress={async () => { try { await setBiometrics(!biometricEnabled); } catch { Alert.alert('Biometria', 'Não foi possível confirmar a biometria. Sua conta continua disponível com CPF e senha.'); } }}><Text style={styles.linkButtonText}>{biometricEnabled ? 'Desativar' : 'Habilitar'} {biometricLabel}</Text></Pressable>
      </View>}
      <View style={[styles.dataCard, styles.supportCard]}>
        <Text style={styles.sectionTitle}>Privacidade e suporte</Text>
        <Text style={styles.sectionSubtitle}>
          Consulte como seus dados são tratados ou solicite atendimento.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
          style={styles.linkButton}
        >
          <Text style={styles.linkButtonText}>Política de Privacidade</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(ACCOUNT_DELETION_URL)}
          style={styles.linkButton}
        >
          <Text style={styles.linkButtonText}>Solicitar exclusão de conta e dados</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Suporte%20Nova%20Alian%C3%A7a%20Sa%C3%BAde`)}
          style={styles.linkButton}
        >
          <Text style={styles.linkButtonText}>{SUPPORT_EMAIL}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.logoutButton} onPress={handleLogout} accessibilityRole="button"><Text style={styles.logoutText}>Sair da conta</Text></Pressable>
      <Text style={styles.version}>Nova Aliança Saúde</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.midnight },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  identityCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.surface, fontSize: 21, fontWeight: '800' },
  identityInfo: { flex: 1 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  cpf: { marginTop: 4, fontSize: 14, color: colors.textMuted },
  dependentBadge: { marginTop: 7, color: colors.link, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  planCard: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.primaryLight },
  eyebrow: { color: '#A7F3D0', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  planName: { marginTop: spacing.xs, color: colors.surface, fontSize: 22, fontWeight: '800' },
  planSummary: { marginTop: spacing.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  planDetailLabel: { color: '#D1FAE5', fontSize: 12 },
  planDetailValue: { marginTop: 3, color: colors.surface, fontSize: 16, fontWeight: '700' },
  statusBadge: { backgroundColor: '#FFFFFF24', borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 6 },
  statusText: { color: colors.surface, fontSize: 11, fontWeight: '800' },
  dataCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg },
  demoCard: { marginBottom: spacing.md },
  supportCard: { marginTop: spacing.md },
  linkButton: { marginTop: spacing.sm, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border },
  linkButtonText: { color: colors.link, fontSize: 14, fontWeight: '700' },
  sectionHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  sectionHeadingText: { flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  sectionSubtitle: { marginTop: 3, color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  editButton: { backgroundColor: colors.successBg, borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  editButtonText: { color: colors.link, fontSize: 13, fontWeight: '800' },
  dataList: { marginTop: spacing.md },
  dataRow: { paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border },
  dataLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  dataValue: { marginTop: 4, color: colors.text, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  dataValueEmpty: { color: '#9CA3AF', fontWeight: '400', fontStyle: 'italic' },
  dependentHint: { marginTop: spacing.md, color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  form: { marginTop: spacing.lg },
  field: { marginBottom: spacing.md },
  fieldLabel: { marginBottom: 6, color: colors.text, fontSize: 12, fontWeight: '700' },
  input: { minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: colors.input, color: colors.text, fontSize: 15 },
  fieldRow: { flexDirection: 'row', gap: spacing.sm },
  numberField: { width: 92 },
  complementField: { flex: 1 },
  stateField: { width: 76 },
  cepField: { flex: 1 },
  formActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  cancelButton: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  cancelButtonText: { color: colors.textMuted, fontSize: 14, fontWeight: '700' },
  saveButton: { flex: 2, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.primary },
  saveButtonText: { color: colors.surface, fontSize: 14, fontWeight: '800' },
  disabledButton: { opacity: 0.65 },
  logoutButton: { marginTop: spacing.lg, padding: spacing.md, alignItems: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: '#804657', backgroundColor: colors.dangerBg },
  logoutText: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  version: { marginTop: spacing.lg, textAlign: 'center', fontSize: 11, color: colors.midnightMuted },
});
