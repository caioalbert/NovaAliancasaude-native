import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';

type Partner = 'rapidoc' | 'larp' | 'pague-menos' | 'zelo';

type Props = {
  partner: Partner;
  title: string;
  subtitle?: string;
  onPress?: () => void;
};

const RAPIDOC_MARK_CELLS = [false, true, false, true, true, true, false, true, false];

function RapidocLogo() {
  return (
    <View style={styles.rapidocLogo} accessibilityLabel="Rapidoc">
      <View style={styles.rapidocMark} accessibilityElementsHidden>
        {RAPIDOC_MARK_CELLS.map((visible, index) => (
          <View key={index} style={[styles.rapidocCell, visible && styles.rapidocCellVisible]} />
        ))}
      </View>
      <Text style={styles.rapidocText}>rapidoc</Text>
    </View>
  );
}

function PagueMenosLogo() {
  return (
    <View style={styles.partnerRow} accessibilityLabel="Pague Menos">
      <View style={styles.pharmacyMark} accessibilityElementsHidden>
        <View style={styles.crossVertical} />
        <View style={styles.crossHorizontal} />
      </View>
      <Text style={styles.pagueMenosText}>Pague{`\n`}Menos</Text>
    </View>
  );
}

function ZeloLogo() {
  return (
    <View style={styles.zeloLogo} accessibilityLabel="Grupo Zelo">
      <Text style={styles.zeloGroup}>GRUPO</Text>
      <Text style={styles.zeloText}>ZELO</Text>
      <View style={styles.zeloCurve} />
    </View>
  );
}

function PartnerLogo({ partner }: { partner: Partner }) {
  if (partner === 'rapidoc') return <RapidocLogo />;

  if (partner === 'larp') {
    return (
      <View style={styles.larpLogoViewport} accessibilityLabel="LARP Saúde">
        <Image
          source={require('@/assets/images/logo-larp.png')}
          style={styles.larpLogo}
          resizeMode="contain"
        />
      </View>
    );
  }

  if (partner === 'pague-menos') return <PagueMenosLogo />;
  return <ZeloLogo />;
}

export function ServiceButton({ partner, title, subtitle, onPress }: Props) {
  const content = (
    <>
      <View style={styles.logoColumn}>
        <PartnerLogo partner={partner} />
      </View>
      <View style={styles.textColumn}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.button} accessibilityRole="text">
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  logoColumn: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    paddingVertical: 6,
    paddingLeft: 4,
    marginVertical: 8,
    width: 92,
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingRight: spacing.sm,
  },
  textColumn: {
    flex: 1,
    paddingLeft: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '500',
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rapidocLogo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rapidocMark: {
    width: 28,
    height: 28,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  },
  rapidocCell: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  rapidocCellVisible: {
    backgroundColor: '#0EA5E9',
  },
  rapidocText: {
    color: '#0369A1',
    fontSize: 12,
    fontWeight: '900',
  },
  larpLogoViewport: {
    width: 86,
    height: 38,
    overflow: 'hidden',
  },
  larpLogo: {
    position: 'absolute',
    top: -29,
    left: -5,
    width: 96,
    height: 96,
  },
  pharmacyMark: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossVertical: {
    position: 'absolute',
    width: 8,
    height: 21,
    borderRadius: 2,
    backgroundColor: colors.surface,
  },
  crossHorizontal: {
    width: 21,
    height: 8,
    borderRadius: 2,
    backgroundColor: colors.surface,
  },
  pagueMenosText: {
    color: '#294B9B',
    fontSize: 11,
    fontWeight: '900',
    fontStyle: 'italic',
    lineHeight: 10,
  },
  zeloLogo: {
    alignItems: 'center',
  },
  zeloGroup: {
    color: '#0B4F84',
    fontSize: 7,
    fontWeight: '800',
    lineHeight: 8,
  },
  zeloText: {
    color: '#0B4F84',
    fontSize: 17,
    fontWeight: '900',
    lineHeight: 18,
  },
  zeloCurve: {
    width: 48,
    height: 5,
    marginTop: 1,
    borderBottomWidth: 3,
    borderBottomColor: '#0B4F84',
    borderRadius: radius.full,
  },
});

/** White-label card presentation for the home screen only. */
export function DashboardServiceCard({
  partner, title, subtitle, onPress, featured = false,
}: Props & { onPress: () => void; featured?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, featured ? 'Atendimento 24 horas' : null, subtitle].filter(Boolean).join('. ')}
      style={({ pressed }) => [
        dashboardStyles.card,
        featured ? dashboardStyles.featured : dashboardStyles.compact,
        pressed && styles.pressed,
      ]}
    >
      {featured ? (
        <>
          <View style={dashboardStyles.heroHeader} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <PartnerLogo partner={partner} />
            <View style={dashboardStyles.badge}>
              <Text style={dashboardStyles.badgeText}>24h</Text>
            </View>
          </View>
          <Text style={dashboardStyles.heroTitle}>{title}</Text>
          {subtitle ? <Text style={dashboardStyles.heroSubtitle}>{subtitle}</Text> : null}
          <View style={dashboardStyles.heroAction} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={dashboardStyles.heroActionText}>Acessar agora</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.accent} />
          </View>
        </>
      ) : (
        <>
          <View style={dashboardStyles.brand} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <PartnerLogo partner={partner} />
          </View>
          <View style={dashboardStyles.copy}>
            <Text style={dashboardStyles.title}>{title}</Text>
            {subtitle ? <Text style={dashboardStyles.subtitle}>{subtitle}</Text> : null}
          </View>
          <Ionicons name="chevron-forward" size={16} color="#586D86" accessible={false} />
        </>
      )}
    </Pressable>
  );
}

const dashboardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
  },
  featured: {
    borderRadius: radius.xl,
    paddingVertical: spacing.lg,
  },
  compact: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  badge: {
    backgroundColor: colors.midnight,
    alignItems: 'center',
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { color: colors.surface, fontSize: 11, fontWeight: '800' },
  heroTitle: { color: colors.midnight, fontSize: 24, fontWeight: '800' },
  heroSubtitle: { marginTop: 6, color: '#526780', fontSize: 15, lineHeight: 21 },
  heroAction: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: spacing.md },
  heroActionText: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  brand: { width: 88, flexShrink: 0, alignItems: 'center' },
  copy: { flex: 1 },
  title: { color: colors.midnight, fontSize: 15, fontWeight: '800' },
  subtitle: { marginTop: 3, color: '#526780', fontSize: 13, fontWeight: '500' },
});
