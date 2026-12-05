import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';

type Props = {
  phone: string;
  label?: string;
  onPress?: () => void;
};

export function EmergencyBanner({ phone, label = 'Emergência 24h', onPress }: Props) {
  const call = () => Linking.openURL(`tel:${phone.replace(/\D/g, '')}`);

  return (
    <Pressable
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
      onPress={onPress ?? call}
      accessibilityRole="button"
      accessibilityLabel={onPress ? label : `Ligar para ${label}`}
    >
      <Ionicons name="call" size={21} color={colors.danger} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 56,
    backgroundColor: colors.card,
    borderRadius: radius.full,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  pressed: {
    opacity: 0.9,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
});
