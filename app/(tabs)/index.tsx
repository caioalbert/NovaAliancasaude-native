import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMemo, useState } from 'react';
import { NovaAliancaLogo } from '@/components/NovaAliancaLogo';
import { EmergencyBanner } from '@/components/EmergencyBanner';
import { DashboardServiceCard } from '@/components/ServiceButton';
import { EMERGENCY_PHONE, FUNERAL_PHONE } from '@/constants/copy';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { firstName } from '@/lib/format';

const LARP_WHATSAPP_NUMBER = '558588593405';

export default function HomeScreen() {
  const { cadastro, refreshCadastro, isRefreshing, isDependente } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshCadastro();
    } finally {
      setRefreshing(false);
    }
  };

  const greeting = cadastro ? firstName(cadastro.nome) : '';
  const hasDebt  = !isDependente && cadastro?.financeiro_status === 'EM_ATRASO';
  const larpWhatsappUrl = useMemo(() => {
    const lines = [
      'Olá, LARP SAÚDE!',
      'Vim pelo acesso do cliente Nova Aliança Saúde e gostaria de usar o desconto da parceria para exames laboratoriais.',
      cadastro?.nome ? `Cliente: ${cadastro.nome}.` : null,
    ].filter(Boolean);

    return `https://wa.me/${LARP_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [cadastro?.nome]);

  const confirmZeloCall = () => {
    if (cadastro?.demo) {
      Alert.alert('Demonstração', 'Acionamento do plano funerário simulado.');
      return;
    }
    Alert.alert('Grupo Zelo', 'Ligar somente em caso de necessidade.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Ligar',
        onPress: () => Linking.openURL(`tel:${FUNERAL_PHONE.replace(/\D/g, '')}`),
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: spacing.sm }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing || isRefreshing} onRefresh={onRefresh} tintColor={colors.surface} />
      }
    >
      <View style={styles.logoWrap}>
        <NovaAliancaLogo width={144} />
      </View>

      <View style={styles.greetingWrap}>
        <Text style={styles.welcome}>Olá, {greeting.toLocaleUpperCase('pt-BR')}</Text>
        {cadastro?.demo && <Text style={styles.dependenteBadgeText}>Conta de demonstração</Text>}
        {isDependente ? (
          <View style={styles.dependenteBadge}>
            <Text style={styles.dependenteBadgeText}>Dependente</Text>
          </View>
        ) : null}
      </View>

      {hasDebt ? (
        <View style={styles.debtBanner}>
          <Ionicons name="warning" size={17} color="#FDE68A" />
          <Text style={styles.debtText}>
            Você possui pagamentos em atraso.{' '}
            <Text style={styles.debtLink} onPress={() => router.push('/pagamentos')}>
              Ver financeiro →
            </Text>
          </Text>
        </View>
      ) : null}

      <View style={styles.emergencyWrap}>
        <EmergencyBanner
          phone={EMERGENCY_PHONE}
          label={cadastro?.demo ? 'Simular ligação de emergência' : 'Emergência 24h'}
          onPress={cadastro?.demo ? () => Alert.alert('Demonstração', 'Ligação de emergência simulada.') : undefined}
        />
      </View>

      <View style={styles.sections}>
        <View style={styles.services}>
          <Text accessibilityRole="header" style={styles.sectionHeading}>Acesso rápido</Text>
          <DashboardServiceCard
            featured
            partner="rapidoc"
            title="Telemedicina"
            subtitle="Consulta por vídeo, receita e atestado digital"
            onPress={() => router.push('/telemedicina')}
          />
          <DashboardServiceCard
            partner="rapidoc"
            title="Agendar consulta"
            subtitle="Encaminhamentos e especialistas"
            onPress={() => router.push('/consultas')}
          />
        </View>

        <View style={styles.services}>
          <Text accessibilityRole="header" style={styles.sectionHeading}>Seus benefícios</Text>
          <DashboardServiceCard
            partner="pague-menos"
            title="Farmácia Popular"
            subtitle="Pague Menos · Descontos"
            onPress={() => router.push('/farmacia-popular')}
          />
          <DashboardServiceCard
            partner="larp"
            title="Exames laboratoriais"
            subtitle="Preços especiais"
            onPress={() => {
              if (cadastro?.demo) Alert.alert('Demonstração', 'Contato com o laboratório simulado.');
              else void Linking.openURL(larpWhatsappUrl);
            }}
          />
          <DashboardServiceCard
            partner="zelo"
            title="Plano funerário"
            onPress={confirmZeloCall}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.midnight,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  logoWrap: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingWrap: {
    marginBottom: spacing.md,
  },
  welcome: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.surface,
    letterSpacing: -0.4,
  },
  debtBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
  },
  debtText: { flex: 1, fontSize: 12, color: '#FDE68A', lineHeight: 17 },
  debtLink: { fontWeight: '700', textDecorationLine: 'underline' },
  sections: {
    gap: spacing.lg,
  },
  services: {
    gap: 12,
  },
  sectionHeading: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  emergencyWrap: {
    marginBottom: spacing.md,
  },
  dependenteBadge: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#FFFFFF1A',
    borderWidth: 1,
    borderColor: '#FFFFFF59',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  dependenteBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.surface,
  },
});
