import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { validMedicineImageUrl, type Medicine } from '@/lib/pharmacy-catalog';
import { medicineDisplayImage } from '@/lib/pharmacy-product-images';
export function MedicineImage({ medicine, compact = false }: { medicine: Medicine; compact?: boolean }) {
  const [failedUrl, setFailedUrl] = useState('');
  const { url, illustrative } = medicineDisplayImage(medicine);
  return <View style={[styles.frame, compact && styles.compactFrame]}>{validMedicineImageUrl(url) && failedUrl !== url ?
    <><Image source={{ uri: url }} style={styles.image} resizeMode="contain" accessibilityLabel={illustrative ? `Imagem ilustrativa de ${medicine.nome}` : `Embalagem de ${medicine.nome}`} onError={() => setFailedUrl(url)} />{illustrative && <Text style={styles.caption}>Imagem ilustrativa</Text>}</> :
    <><Ionicons name="cube-outline" size={28} color="#64748B" /><Text style={[styles.placeholder, compact && styles.compactPlaceholder]}>Não foi possível carregar a imagem</Text></>}
  </View>;
}
const styles = StyleSheet.create({
  frame: { height: 140, alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, backgroundColor: '#FFFFFF', padding: 12 },
  compactFrame: { height: 112, padding: 7, gap: 4, borderRadius: 10 },
  compactPlaceholder: { fontSize: 11, textAlign: 'center' },
  caption: { position: 'absolute', bottom: 3, color: '#475569', fontSize: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 5, textAlign: 'center' },
  image: { width: '100%', height: '100%' }, placeholder: { color: '#64748B', fontSize: 12 },
});
