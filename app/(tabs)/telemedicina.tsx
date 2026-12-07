import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { ActionCard } from '@/components/ActionCard';
import { ModuleHero } from '@/components/ModuleHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useRapidocPortal } from '@/hooks/useRapidocPortal';

/* ── Mini spinner inline no botão ───────────────────────────────── */
function BtnSpinner() {
  const rot = useSharedValue(0);

  useEffect(() => {
    rot.value = withRepeat(
      withTiming(360, { duration: 800, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rot]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2.5,
          borderColor: `${colors.surface}40`,
          borderTopColor: colors.surface,
        },
        animStyle,
      ]}
    />
  );
}

/* ── Tela principal ──────────────────────────────────────────────── */
export default function TelemedicinaScreen() {
  const router = useRouter();
  const { cadastro, token } = useAuth();
  const { openingFor, openPortal } = useRapidocPortal(token);
  const openingQueue = openingFor === 'queue';
  const demo = cadastro?.demo === true;

  if (!cadastro) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title="Telemedicina / Consultas"
        subtitle="Atendimento 24h, encaminhamentos e agendamentos"
        accent={colors.accent}
      />

      <ModuleHero
        title="Atendimento por vídeo"
        memberName={cadastro.nome}
        planLabel="Telemedicina Rapidoc"
        tint={colors.accent}
      />

      {/* Destaque 24h */}
      <View style={styles.highlight}>
        <Text style={styles.highlightTitle}>{demo ? 'Ambiente de testes Rapidoc' : '24h · sem hora marcada'}</Text>
        <Text style={styles.highlightText}>{demo
          ? 'Use apenas o sandbox, sem atendimento real nem cobrança. A Rapidoc não permite testes no ambiente real.'
          : 'Receita e atestado digital inclusos no plano.'}</Text>
      </View>

      {/* Botão entrar na fila */}
      <Pressable
        style={({ pressed }) => [styles.queueBtn, (pressed || openingFor !== null) && styles.pressed]}
        onPress={() => void openPortal('queue')}
        disabled={openingFor !== null}
        accessibilityLabel={demo ? 'Abrir ambiente de testes Rapidoc' : 'Entrar na fila de telemedicina agora'}
      >
        <View style={styles.queueBtnInner}>
          {openingQueue ? <BtnSpinner /> : <Ionicons name="flash" size={22} color={colors.surface} />}
          <View style={styles.queueBtnText}>
            <Text style={styles.queueBtnTitle}>
              {openingQueue ? 'Conectando...' : demo ? 'Abrir ambiente de testes' : 'Entrar na fila agora'}
            </Text>
            <Text style={styles.queueBtnSub}>{demo ? 'Sandbox · sem cobrança' : 'Clínico geral — atendimento imediato'}</Text>
          </View>
          {!openingQueue && !demo && (
            <View style={styles.badgeRapido}>
              <Text style={styles.badgeRapidoText}>Rápido</Text>
            </View>
          )}
        </View>
      </Pressable>

      {!demo && (
        <ActionCard
          title="Encaminhamentos e agendamentos"
          description="Veja encaminhamentos, agende e acompanhe suas consultas"
          icon="calendar"
          onPress={() => router.push('/consultas')}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen:  { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },

  highlight: {
    backgroundColor: colors.cyanBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  highlightTitle: { fontSize: 14, fontWeight: '600', color: colors.cyan },
  highlightText:  { marginTop: 4, fontSize: 13, color: colors.cyan, lineHeight: 18 },

  queueBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  pressed: { opacity: 0.85 },
  queueBtnInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  queueBtnText:  { flex: 1 },
  queueBtnTitle: { fontSize: 16, fontWeight: '700', color: colors.surface },
  queueBtnSub:   { fontSize: 13, color: `${colors.surface}CC`, marginTop: 2 },

  badgeRapido: {
    backgroundColor: `${colors.surface}30`,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  badgeRapidoText: { fontSize: 12, fontWeight: '700', color: colors.surface },
});
