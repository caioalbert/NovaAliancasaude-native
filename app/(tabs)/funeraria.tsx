import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionCard } from '@/components/ActionCard';
import { ModuleHero } from '@/components/ModuleHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { funeralPartner, modules } from '@/constants/copy';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

export default function FunerariaScreen() {
  const { cadastro } = useAuth();
  if (!cadastro) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title={modules.funeraria.title}
        subtitle={modules.funeraria.subtitle}
        accent={colors.funeral}
      />

      <ModuleHero
        title="Cobertura do seu plano"
        memberName={cadastro.nome}
        planLabel={`Assistência ${funeralPartner}`}
        tint={colors.funeral}
      />

      <View style={styles.calmBox}>
        <Text style={styles.calmTitle}>Estamos com você</Text>
        <Text style={styles.calmText}>
          Suporte especializado pelo {funeralPartner} com acolhimento, orientação e discrição.
        </Text>
      </View>

      <ActionCard
        title="Acionamento 24 horas"
        description="Fale com nossa central imediatamente"
        icon="call"
        iconColor={colors.funeral}
        onPress={() => router.push('/acionamento-funerario')}
      />
      <ActionCard
        title="Coberturas do plano"
        description="Detalhamento da cobertura em preparação"
        icon="document"
        badge="Em breve"
      />
      <ActionCard
        title="Checklist para a família"
        description="Conteúdo de orientação em preparação"
        icon="list"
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
  calmBox: {
    backgroundColor: colors.amberBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.amber,
  },
  calmTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.amber,
  },
  calmText: {
    marginTop: spacing.xs,
    fontSize: 14,
    lineHeight: 20,
    color: colors.amber,
  },
});
