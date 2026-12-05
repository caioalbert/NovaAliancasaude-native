import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  Alert,
  Linking,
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
import { useState, useEffect } from 'react';
import { ActionCard } from '@/components/ActionCard';
import { ModuleHero } from '@/components/ModuleHero';
import { ScreenHeader } from '@/components/ScreenHeader';
import { modules } from '@/constants/copy';
import { colors, radius, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api/client';
import { getRapidocUrl } from '@/lib/api/rapidoc';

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
  const [isLoadingUrl, setIsLoadingUrl] = useState(false);

  async function handleEntrarFila() {
    if (!token) {
      Alert.alert('Sessão expirada', 'Faça login novamente para acessar a telemedicina.');
      return;
    }

    setIsLoadingUrl(true);
    try {
      const { url, demo } = await getRapidocUrl(token);
      if (demo) router.push('/telemedicina-demo');
      else await Linking.openURL(url);
    } catch (err: unknown) {
      // Erro HTTP do próprio PWA (antes de chegar na Rapidoc)
      if (err instanceof ApiError) {
        const statusMsg =
          err.status === 401 ? 'Sessão expirada. Faça login novamente.' :
          err.status === 404 ? 'Endpoint de telemedicina não encontrado no servidor.' :
          err.status >= 500  ? `Erro no servidor PWA (${err.status}). Verifique os logs do Vercel.` :
          `${err.message} (HTTP ${err.status})`;

        Alert.alert('Erro no servidor', statusMsg, [{ text: 'OK', style: 'cancel' }]);
        return;
      }

      // Erro da Rapidoc com reason tipado
      const rapidocErr = err as { message?: string; reason?: string };
      const msg    = rapidocErr?.message ?? 'Erro desconhecido.';
      const reason = rapidocErr?.reason;

      type AlertConfig = {
        title: string;
        body: string;
        actions: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[];
      };

      const cfg: AlertConfig = (() => {
        switch (reason) {
          case 'not_found':
            return {
              title:   'CPF não cadastrado na Rapidoc',
              body:    'Seu CPF ainda não foi registrado na plataforma de telemedicina.\n\nEntre em contato com o suporte Nova Aliança para regularizar o acesso.',
              actions: [{ text: 'Entendido', style: 'cancel' }],
            };
          case 'auth':
            return {
              title:   'Serviço em manutenção',
              body:    'Estamos atualizando a integração com a telemedicina. Em breve o acesso estará disponível diretamente pelo app.',
              actions: [{ text: 'OK', style: 'cancel' }],
            };
          case 'no_config':
            return {
              title:   'Telemedicina não configurada',
              body:    'A integração ainda está sendo ativada pelo suporte Nova Aliança. Você será notificado assim que estiver disponível.',
              actions: [{ text: 'OK', style: 'cancel' }],
            };
          default:
            return {
              title:   'Falha na conexão',
              body:    msg,
              actions: [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Tentar novamente', onPress: handleEntrarFila },
              ],
            };
        }
      })();

      Alert.alert(cfg.title, cfg.body, cfg.actions);
    } finally {
      setIsLoadingUrl(false);
    }
  }

  if (!cadastro) return null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader
        title={modules.telemedicina.title}
        subtitle={modules.telemedicina.subtitle}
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
        <Text style={styles.highlightTitle}>24h · sem hora marcada</Text>
        <Text style={styles.highlightText}>Receita e atestado digital inclusos no plano.</Text>
      </View>

      {/* Botão entrar na fila */}
      <Pressable
        style={({ pressed }) => [styles.queueBtn, (pressed || isLoadingUrl) && styles.pressed]}
        onPress={handleEntrarFila}
        disabled={isLoadingUrl}
        accessibilityLabel="Entrar na fila de telemedicina agora"
      >
        <View style={styles.queueBtnInner}>
          {isLoadingUrl ? <BtnSpinner /> : <Ionicons name="flash" size={22} color={colors.surface} />}
          <View style={styles.queueBtnText}>
            <Text style={styles.queueBtnTitle}>
              {isLoadingUrl ? 'Conectando...' : 'Entrar na fila agora'}
            </Text>
            <Text style={styles.queueBtnSub}>Clínico geral — atendimento imediato</Text>
          </View>
          {!isLoadingUrl && (
            <View style={styles.badgeRapido}>
              <Text style={styles.badgeRapidoText}>Rápido</Text>
            </View>
          )}
        </View>
      </Pressable>

      <ActionCard
        title="Agendar consulta"
        description="Especialidades conforme seu plano"
        icon="calendar"
        onPress={() => router.push('/consultas')}
      />
      <ActionCard
        title="Meus agendamentos"
        description="Acompanhe suas consultas"
        icon="time"
        onPress={() => router.push({ pathname: '/consultas', params: { tab: 'appointments' } })}
      />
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
