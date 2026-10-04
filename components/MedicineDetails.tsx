import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MedicineImage } from '@/components/MedicineImage';
import { ProductPrices } from '@/components/ProductPrices';
import { productPresentation } from '@/lib/pharmacy-product-presentation';
import { colors, radius, spacing } from '@/constants/theme';
import { type Medicine, PHARMACY_FREE_TITLE, PHARMACY_FREE_DESCRIPTION } from '@/lib/pharmacy-catalog';

export function MedicineDetails({ medicine, onClose }: { medicine: Medicine | null; onClose: () => void }) {
  return <Modal visible={Boolean(medicine)} animationType="slide" onRequestClose={onClose} presentationStyle="pageSheet">
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Detalhes do produto</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar detalhes do produto" onPress={onClose} hitSlop={4} style={styles.close}><Ionicons name="close" size={24} color={colors.text} /></Pressable>
      </View>
      {medicine && <ScrollView contentContainerStyle={styles.content}>
        <MedicineImage medicine={medicine} />
        <Text selectable style={styles.name}>{productPresentation(medicine).title}</Text>
        <Text style={styles.value}>{productPresentation(medicine).subtitle}</Text>
        <View style={styles.section}><Text style={styles.label}>Nome no catálogo</Text><Text selectable style={styles.value}>{medicine.nome}</Text></View>
        <View style={styles.section}><Text style={styles.label}>Substância ou tipo</Text><Text selectable style={styles.value}>{medicine.substancia}</Text></View>
        <View style={styles.section}><Text style={styles.label}>Categoria no catálogo</Text><Text style={styles.value}>{medicine.indicacao}</Text></View>
        <View style={styles.section}><Text style={styles.label}>Código na Pague Menos</Text><Text selectable style={styles.value}>{medicine.codigo}-{medicine.dv}</Text></View>
<View style={{ backgroundColor: "#123F39", padding: 16, borderRadius: radius.lg, gap: 8 }}><Text style={{ color: "#C2F6DA", fontWeight: "700", fontSize: 17 }}>{PHARMACY_FREE_TITLE}</Text><Text style={{ color: "#D9EDE5", lineHeight: 21 }}>{PHARMACY_FREE_DESCRIPTION}</Text><Text style={{ color: "#D9EDE5", lineHeight: 21 }}>Preços de compra fora do programa são opcionais e não representam cobrança pelo benefício.</Text></View>
        <ProductPrices key={medicine.id} productId={medicine.id} />
      </ScrollView>}
    </SafeAreaView>
  </Modal>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderBottomWidth: 1, borderColor: colors.midnightBorder, gap: 8 },
  title: { flex: 1, color: colors.text, fontWeight: '600', fontSize: 18 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.full, backgroundColor: colors.card },
  content: { padding: spacing.lg, gap: 20, paddingBottom: spacing.xl },
  name: { color: colors.text, fontSize: 20, fontWeight: '700', lineHeight: 28 },
  section: { gap: 5 }, label: { color: colors.textMuted, fontSize: 12 }, value: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
