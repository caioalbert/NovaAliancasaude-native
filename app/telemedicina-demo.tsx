import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

export default function TelemedicinaDemo() {
  const { token } = useAuth();
  const [stage, setStage] = useState<'ready' | 'waiting' | 'finished'>('ready');

  if (!token) return null;

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.title}>Sala de demonstração</Text>
        <Text style={styles.text}>Simule a entrada na consulta. A câmera e o microfone ficam desligados.</Text>
        {stage === 'waiting' && <Text accessibilityLiveRegion="polite" style={styles.text}>Aguardando atendimento fictício…</Text>}
        {stage === 'finished' && <Text accessibilityLiveRegion="polite" style={styles.text}>Simulação encerrada.</Text>}
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => setStage(stage === 'waiting' ? 'finished' : 'waiting')}
        >
          <Text style={styles.buttonText}>{stage === 'waiting' ? 'Encerrar simulação' : 'Simular entrada na sala'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', backgroundColor: colors.midnight, padding: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  text: { color: colors.textMuted, fontSize: 16 },
  button: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.md, alignItems: 'center' },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
});
