import { Ionicons } from '@expo/vector-icons';
import { Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useCallback, useEffect, useState } from 'react';
import { ScreenHeader } from '@/components/ScreenHeader';
import { DependenteCard } from '@/components/DependenteCard';
import { DependenteFormModal, type DependenteFormData } from '@/components/DependenteFormModal';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { colors, radius, spacing } from '@/constants/theme';
import { modules, SUPPORT_WHATSAPP } from '@/constants/copy';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch, ApiError } from '@/lib/api/client';
import { formatCurrency } from '@/lib/format';
import type { Dependente, Plano } from '@/types/cadastro';

type UpgradePlan = { codigo: string; mensalidade_centavos: number };

export default function DependentesScreen() {
  const { token, refreshCadastro, isDependente } = useAuth();

  const [dependentes, setDependentes] = useState<Dependente[]>([]);
  const [plano, setPlano] = useState<Plano | null | undefined>(undefined); // undefined = ainda carregando
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [canManage, setCanManage] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState<UpgradePlan | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  // Modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState<Dependente | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  /* ── Carregamento ─────────────────────────────────────── */
  const fetchData = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const [depRes, planoRes] = await Promise.all([
        apiFetch<{ dependentes: Dependente[]; canManage?: boolean }>('/api/cliente/dependentes', { token }),
        apiFetch<{ plano: Plano; upgradePlan?: UpgradePlan }>('/api/cliente/plano', { token }),
      ]);
      setDependentes(depRes.dependentes || []);
      setPlano(planoRes.plano ?? null);
      setCanManage(depRes.canManage === true);
      setUpgradePlan(typeof planoRes.upgradePlan?.mensalidade_centavos === 'number' ? planoRes.upgradePlan : null);
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError('Erro ao carregar dependentes.');
      setPlano(null);
      setCanManage(false);
      setUpgradePlan(null);
    }
  }, [token]);

  useEffect(() => {
    const timer = setTimeout(() => void fetchData(), 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  /* ── Modal handlers ───────────────────────────────────── */
  const openAdd = (upgrade = false) => {
    setUpgrading(upgrade);
    setEditing(null);
    setFormError('');
    setModalVisible(true);
  };

  const openEdit = (dep: Dependente) => {
    setUpgrading(false);
    setEditing(dep);
    setFormError('');
    setModalVisible(true);
  };

  const handleSave = async (data: DependenteFormData) => {
    if (!canManage || isSaving || (upgrading && !upgradePlan)) return;
    if (!data.nome.trim()) { setFormError('Informe o nome completo.'); return; }
    if (!data.cpf || data.cpf.length < 11) { setFormError('Informe um CPF válido.'); return; }
    if (!data.data_nascimento) { setFormError('Informe a data de nascimento.'); return; }
    if (!data.relacao) { setFormError('Selecione a relação.'); return; }

    setIsSaving(true);
    setFormError('');
    try {
      if (upgrading && upgradePlan) {
        await apiFetch('/api/cliente/plano/upgrade', {
          method: 'POST',
          token,
          body: JSON.stringify({ target_plan: upgradePlan.codigo, mensalidade_centavos: upgradePlan.mensalidade_centavos, dependente: data }),
        });
      } else if (editing) {
        await apiFetch('/api/cliente/dependentes', {
          method: 'PUT',
          token,
          body: JSON.stringify({ ...data, id: editing.id }),
        });
      } else {
        await apiFetch('/api/cliente/dependentes', {
          method: 'POST',
          token,
          body: JSON.stringify(data),
        });
      }
      setModalVisible(false);
      await fetchData();
      refreshCadastro(); // atualiza contagem no AuthContext
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (upgrading && err.status === 409) await fetchData();
      } else setFormError('Erro ao salvar. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (dep: Dependente) => {
    Alert.alert(
      'Remover dependente',
      `Deseja remover ${dep.nome} do plano?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiFetch(`/api/cliente/dependentes?id=${dep.id}`, {
                method: 'DELETE',
                token,
              });
              await fetchData();
              refreshCadastro();
            } catch (err) {
              Alert.alert('Erro', err instanceof ApiError ? err.message : 'Erro ao remover dependente.');
            }
          },
        },
      ]
    );
  };

  /* ── Render ───────────────────────────────────────────── */
  const canAdd = canManage && plano?.permite_dependentes &&
    (plano.max_dependentes === null || dependentes.length < plano.max_dependentes);

  if (isDependente) {
    return (
      <View style={styles.restricted}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.border} />
        <Text style={styles.restrictedTitle}>Acesso exclusivo do titular</Text>
        <Text style={styles.restrictedText}>Esta área é restrita ao titular do plano.</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.link} />
        }
      >
        <ScreenHeader
          title={modules.dependentes.title}
          subtitle={modules.dependentes.subtitle}
        />

        {/* Erro global */}
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Plano ainda carregando */}
        {plano === undefined && !error && (
          <LoadingSpinner variant="inline" label="Carregando informações do plano..." />
        )}

        {/* Plano não identificado */}
        {plano === null && !error && (
          <View style={styles.emptyCard}>
            <Ionicons name="help-circle-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>Plano não identificado</Text>
            <Text style={styles.emptyText}>Entre em contato com o suporte para mais informações.</Text>
            <Pressable
              style={({ pressed }) => [styles.supportBtn, pressed && styles.pressed]}
              onPress={() => Linking.openURL(SUPPORT_WHATSAPP)}
            >
              <Ionicons name="logo-whatsapp" size={18} color={colors.surface} />
              <Text style={styles.supportBtnText}>Contatar suporte</Text>
            </Pressable>
          </View>
        )}

        {/* Plano não permite dependentes */}
        {plano && !plano.permite_dependentes && (
          <View style={styles.emptyCard}>
            <Ionicons name="lock-closed-outline" size={48} color={colors.border} />
            <Text style={styles.emptyTitle}>Seu plano não permite dependentes</Text>
            <Text style={styles.emptyText}>
              {upgradePlan ? 'Cadastre um dependente durante a mudança para o Plano Familiar.' : 'Consulte o suporte para saber sobre seu plano.'}
            </Text>
            {canManage && upgradePlan ? (
              <Pressable accessibilityRole="button" style={styles.addBtnLarge} onPress={() => openAdd(true)}>
                <Text style={styles.addBtnLargeText}>Fazer upgrade para o Plano Familiar</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        {/* Plano permite dependentes */}
        {plano?.permite_dependentes && (
          <>
            {/* Info do plano */}
            <View style={styles.planInfoBox}>
              <Ionicons name="people" size={16} color={colors.link} />
              <Text style={styles.planInfoText}>
                <Text style={{ fontWeight: '600' }}>{plano.nome}</Text>
                {' — '}
                {dependentes.length}
                {plano.max_dependentes !== null
                  ? ` de ${plano.max_dependentes}`
                  : ''} dependente{dependentes.length !== 1 ? 's' : ''} cadastrado{dependentes.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {/* Lista vazia */}
            {dependentes.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="people-outline" size={48} color={colors.border} />
                <Text style={styles.emptyTitle}>Nenhum dependente cadastrado</Text>
                {canAdd ? (
                  <Pressable
                    style={({ pressed }) => [styles.addBtnLarge, pressed && styles.pressed]}
                    onPress={() => openAdd()}
                  >
                    <Ionicons name="person-add" size={18} color={colors.surface} />
                    <Text style={styles.addBtnLargeText}>Adicionar primeiro dependente</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              dependentes.map(dep => (
                <DependenteCard
                  key={dep.id}
                  dependente={dep}
                  onEdit={canManage ? () => openEdit(dep) : undefined}
                  onDelete={canManage ? () => handleDelete(dep) : undefined}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* FAB — adicionar */}
      {canAdd && (
        <Pressable
          style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
          onPress={() => openAdd()}
          accessibilityLabel="Adicionar dependente"
        >
          <Ionicons name="person-add" size={22} color={colors.surface} />
          <Text style={styles.fabText}>Adicionar</Text>
        </Pressable>
      )}

      {/* Modal de formulário */}
      <DependenteFormModal
        visible={modalVisible}
        editing={editing}
        isSaving={isSaving}
        error={formError}
        upgradePrice={upgrading && upgradePlan ? formatCurrency(upgradePlan.mensalidade_centavos / 100) : undefined}
        onClose={() => { if (!isSaving) setModalVisible(false); }}
        onSave={handleSave}
      />
    </>
  );
}

/* ─── Styles ───────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  restricted: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  restrictedTitle: {
    marginTop: spacing.md,
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  restrictedText: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 14,
    textAlign: 'center',
  },
  screen:  { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: 100 }, // espaço pro FAB

  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#804657',
    marginBottom: spacing.md,
  },
  errorText: { color: colors.danger, fontSize: 14 },

  infoBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  infoText: { color: colors.textMuted, fontSize: 14 },

  planInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: `${colors.primary}10`,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderMint,
    marginBottom: spacing.md,
  },
  planInfoText: { flex: 1, fontSize: 13, color: colors.link, lineHeight: 18 },

  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: colors.text, textAlign: 'center' },
  emptyText:  { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },

  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  supportBtnText: { color: colors.surface, fontWeight: '600', fontSize: 15 },

  addBtnLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  addBtnLargeText: { color: colors.surface, fontWeight: '600', fontSize: 15 },

  fab: {
    position: 'absolute',
    bottom: spacing.xl,
    right: spacing.lg,
    left: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingVertical: 16,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: { color: colors.surface, fontSize: 16, fontWeight: '700' },

  pressed: { opacity: 0.8 },
});
