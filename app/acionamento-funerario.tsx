import { Ionicons } from '@expo/vector-icons';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { FUNERAL_PHONE } from '@/constants/copy';
import { useAuth } from '@/contexts/AuthContext';

export default function AcionamentoFunerarioScreen() {
  const { cadastro } = useAuth();
  const call = () => {
    if (cadastro?.demo) Alert.alert('Demonstração', 'Acionamento do plano funerário simulado.');
    else if (cadastro) void Linking.openURL(`tel:${FUNERAL_PHONE.replace(/\D/g, '')}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Ionicons name="heart" size={40} color={colors.funeral} />
        <Text style={styles.title}>Central 24 horas</Text>
        <Text style={styles.subtitle}>
          Atendimento imediato para acionamento do plano funerário e orientação à família.
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [styles.callBtn, pressed && styles.pressed]}
        onPress={call}
        accessibilityLabel={cadastro?.demo ? 'Simular acionamento' : `Ligar para ${FUNERAL_PHONE}`}
        disabled={!cadastro}
      >
        <Ionicons name="call" size={28} color={colors.surface} />
        <Text style={styles.callNumber}>{FUNERAL_PHONE}</Text>
        <Text style={styles.callHint}>{cadastro?.demo ? 'Simular acionamento' : 'Toque para ligar'}</Text>
      </Pressable>

      <Text style={styles.section}>O que informar na ligação</Text>
      {[
        'Nome completo do titular ou beneficiário',
        'Local do óbito ou necessidade de translado',
        'Contato de um responsável pela família',
      ].map((item) => (
        <View key={item} style={styles.step}>
          <Ionicons name="checkmark-circle" size={20} color={colors.funeral} />
          <Text style={styles.stepText}>{item}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xl },

  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    marginTop: spacing.md,
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: colors.textMuted,
  },

  callBtn: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.xl,
    marginBottom: spacing.xl,
  },
  pressed: { opacity: 0.92 },
  callNumber: {
    marginTop: spacing.sm,
    fontSize: 26,
    fontWeight: '700',
    color: colors.surface,
  },
  callHint: {
    marginTop: spacing.xs,
    fontSize: 14,
    color: colors.surface,
    opacity: 0.85,
  },

  section: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  step: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
  },
});
