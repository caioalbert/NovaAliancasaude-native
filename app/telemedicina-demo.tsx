import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

type Stage = 'ready' | 'waiting' | 'session' | 'finished';

const steps = {
  ready: { title: 'Sala de demonstração', detail: 'Veja como funciona a entrada em uma consulta por vídeo.', action: 'Simular entrada na sala' },
  waiting: { title: 'Fila simulada', detail: 'A sala de exemplo está sendo preparada.', action: 'Cancelar simulação' },
  session: { title: 'Consulta simulada', detail: 'Você entrou na sala de exemplo. Não há profissional conectado.', action: 'Encerrar simulação' },
  finished: { title: 'Simulação encerrada', detail: 'Nenhuma consulta foi realizada ou cobrada.', action: 'Voltar à telemedicina' },
} satisfies Record<Stage, { title: string; detail: string; action: string }>;

export default function TelemedicinaDemo() {
  const router = useRouter();
  const { token } = useAuth();
  const [stage, setStage] = useState<Stage>('ready');

  useEffect(() => {
    if (!token || stage !== 'waiting') return;
    const advance = setTimeout(() => setStage(current => current === 'waiting' ? 'session' : current), 1500);
    return () => clearTimeout(advance);
  }, [stage, token]);

  if (!token) return null;

  const step = steps[stage];
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.badge}>DEMONSTRAÇÃO LOCAL</Text>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{step.title}</Text>
        {stage === 'session' && (
          <View style={styles.videoExample}>
            <Ionicons name="videocam-off-outline" size={34} color={colors.textMuted} accessible={false} />
            <Text style={styles.text}>Exemplo de sala de vídeo</Text>
          </View>
        )}
        <Text style={styles.text}>{step.detail}</Text>
        <Text style={styles.text}>Sem atendimento real. A câmera e o microfone ficam desligados.</Text>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => {
            if (stage === 'ready') setStage('waiting');
            else if (stage === 'finished') {
              if (router.canGoBack()) router.back();
              else router.replace('/telemedicina');
            } else setStage('finished');
          }}
        >
          <Text style={styles.buttonText}>{step.action}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.midnight },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  badge: { color: colors.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  text: { color: colors.textMuted, fontSize: 16 },
  videoExample: {
    minHeight: 140, backgroundColor: colors.midnight, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.md,
  },
  button: { backgroundColor: colors.primary, borderRadius: radius.full, padding: spacing.md, alignItems: 'center' },
  buttonText: { color: colors.surface, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
