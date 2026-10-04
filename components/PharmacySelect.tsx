import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius } from '@/constants/theme';

export function PharmacySelect({ label, value, options, placeholder, disabled = false, onChange }: {
  label: string; value: string; options: string[]; placeholder: string; disabled?: boolean; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false), [search, setSearch] = useState('');
  const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const choices = ['', ...new Set(value ? [value, ...options] : options)].filter(item => !item || normalize(item).includes(normalize(search)));
  return <View style={{ gap: 6 }}><Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, expanded: open }} disabled={disabled} onPress={() => { setSearch(''); setOpen(true); }} style={[styles.field, disabled && { opacity: 0.5 }]}>
      <Text style={[styles.text, { flex: 1 }]}>{value || placeholder}</Text><Ionicons name="chevron-down" size={18} color={colors.link} />
    </Pressable>
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
      <SafeAreaView style={styles.sheet}><View style={styles.heading}><Text style={styles.title}>{label}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Fechar ${label}`} onPress={() => setOpen(false)} style={{ padding: 12 }}><Ionicons name="close" size={24} color={colors.text} /></Pressable></View>
        <TextInput accessibilityLabel={`Filtrar opções de ${label}`} value={search} onChangeText={setSearch} placeholder="Filtrar opções" placeholderTextColor={colors.textMuted} style={styles.search} />
        <FlatList data={choices} keyExtractor={item => item || 'empty'} keyboardShouldPersistTaps="handled" renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={item || placeholder} accessibilityState={{ selected: item === value }} onPress={() => { onChange(item); setOpen(false); }} style={styles.option}><Text style={[styles.text, { flex: 1 }]}>{item || placeholder}</Text>{item === value && <Ionicons name="checkmark" size={20} color={colors.link} />}</Pressable>} ListEmptyComponent={<Text style={styles.text}>Nenhuma opção encontrada.</Text>} />
      </SafeAreaView>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '600' }, text: { color: colors.text, fontSize: 14 },
  field: { minHeight: 48, borderRadius: radius.md, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  sheet: { flex: 1, padding: 20, backgroundColor: colors.background }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 }, title: { fontWeight: '700', fontSize: 22, color: colors.text },
  search: { minHeight: 48, padding: 12, margin: 12, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md }, option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
});
