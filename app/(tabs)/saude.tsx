import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { ActionCard } from '@/components/ActionCard';
import { ModuleHero } from '@/components/ModuleHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { modules } from '@/constants/copy';
import { colors, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

export default function SaudeScreen() {
  const { cadastro } = useAuth();
  if (!cadastro) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title={modules.saude.title} subtitle={modules.saude.subtitle} />

      <ModuleHero
        title="Seu plano de saúde"
        memberName={cadastro.nome}
        planLabel={cadastro.tipo_plano}
        tint={colors.link}
      />

      <ActionCard
        title="Carteirinha digital"
        description={`Status ${cadastro.status} · recurso em preparação`}
        icon="card"
        badge="Em breve"
      />
      <ActionCard
        title="Rede credenciada"
        description="Consulta da rede em preparação"
        icon="location"
        badge="Em breve"
      />
      <ActionCard
        title="Autorização de exames"
        description="Solicitação e acompanhamento em preparação"
        icon="document-text"
        badge="Em breve"
      />
      <ActionCard
        title="Farmácia popular"
        description="Medicamentos, itens e lojas Pague Menos participantes"
        icon="medkit"
        iconColor={colors.success}
        onPress={() => router.push('/farmacia-popular')}
      />
      <ActionCard
        title="Saúde mental"
        description="Acesso à equipe em preparação"
        icon="fitness"
        iconColor={colors.secondary}
        badge="Em breve"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
});
