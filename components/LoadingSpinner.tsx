/**
 * LoadingSpinner — animação de carregamento com Reanimated (sem SVG).
 *
 * Variantes:
 *   "screen"   — tela inteira com logo + pulso (usado no _layout)
 *   "inline"   — bloco compacto inline (ex: cards de pagamento)
 *   "overlay"  — overlay translúcido sobre o conteúdo
 */
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { NovaAliancaLogo } from '@/components/NovaAliancaLogo';
import { colors, spacing } from '@/constants/theme';

type Props = {
  variant?: 'screen' | 'inline' | 'overlay';
  label?: string;
};

/* ── Anel giratório (View + border) ─────────────────────────────── */
function SpinRing({ size = 40, color = colors.link }: { size?: number; color?: string }) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 800, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 3,
          borderColor: `${color}25`,
          borderTopColor: color,
        },
        animStyle,
      ]}
    />
  );
}

/* ── Logo pulsante para tela inteira ─────────────────────────────── */
function LogoPulse() {
  const scale   = useSharedValue(0.94);
  const opacity = useSharedValue(0.75);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.94, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 750 }),
        withTiming(0.75, { duration: 750 }),
      ),
      -1,
      false,
    );
  }, [scale, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={animStyle}>
      <NovaAliancaLogo width={72} />
    </Animated.View>
  );
}

/* ── Variantes públicas ──────────────────────────────────────────── */
function ScreenLoader() {
  return (
    <View style={styles.screen}>
      <LogoPulse />
      <View style={styles.screenRing}>
        <SpinRing size={36} color={colors.link} />
      </View>
    </View>
  );
}

function InlineLoader({ label = 'Carregando...' }: { label?: string }) {
  return (
    <View style={styles.inlineBox}>
      <SpinRing size={24} color={colors.link} />
      {label ? <Text style={styles.inlineText}>{label}</Text> : null}
    </View>
  );
}

function OverlayLoader({ label }: { label?: string }) {
  return (
    <View style={styles.overlay}>
      <View style={styles.overlayCard}>
        <SpinRing size={40} color={colors.link} />
        {label ? <Text style={styles.overlayText}>{label}</Text> : null}
      </View>
    </View>
  );
}

export function LoadingSpinner({ variant = 'inline', label }: Props) {
  if (variant === 'screen')  return <ScreenLoader />;
  if (variant === 'overlay') return <OverlayLoader label={label} />;
  return <InlineLoader label={label} />;
}

/* ── Styles ──────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: spacing.lg,
  },
  screenRing: { marginTop: spacing.sm },

  inlineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  inlineText: { fontSize: 14, color: colors.textMuted },

  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(11,30,54,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  overlayCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  overlayText: { fontSize: 15, color: colors.textMuted },

  dotsRow: { flexDirection: 'row', alignItems: 'center' },
});
