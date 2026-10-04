import { MedicineImage } from '@/components/MedicineImage';
import { MedicineDetails } from '@/components/MedicineDetails';
import { productPresentation } from '@/lib/pharmacy-product-presentation';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { withTimeout } from '@/lib/async-timeout';
import { API_BASE_URL } from '@/constants/config';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, Text, TextInput, View, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api/client';
import { colors, radius, spacing } from '@/constants/theme';
import { filterMedicines, pharmacyMapsUrl, PHARMACY_NOTICE, type Medicine, type PharmacyStore, type PharmacyCatalog } from '@/lib/pharmacy-catalog';

type Region = { uf: string; cidade: string };
type Item = Medicine | PharmacyStore;
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
export default function PharmacyScreen() {
  const { token } = useAuth();
  const { width } = useWindowDimensions();
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const productWidth = Math.max(0, (width - spacing.lg * 2 - 12) / 2);
  const mapUrlRef = useRef('');
  const mapRef = useRef<WebView>(null);
  const mapRequests = useRef(new Map<string, Promise<unknown>>());
  const handleMapRequest = async (event: { nativeEvent: { data: string; url: string } }) => {
    try {
      const url = new URL(event.nativeEvent.url);
      if (url.origin !== new URL(API_BASE_URL).origin || url.pathname !== '/api/cliente/farmacia-popular/mapa' || event.nativeEvent.url !== mapUrlRef.current || !token || event.nativeEvent.data.length > 2000) return;
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type !== 'PHARMACY_REGION_REQUEST' || typeof message.requestId !== 'string' || !/^\d{1,10}$/.test(message.requestId) || !/^[A-Z]{2}$/.test(message.uf) || typeof message.cidade !== 'string' || !message.cidade.trim() || message.cidade.length > 300) return;
      const query = new URLSearchParams({ tipo: 'mapa', uf: message.uf, cidade: message.cidade });
      const key = query.toString();
      let result: object;
      try {
        if (!mapRequests.current.has(key)) mapRequests.current.set(key, apiFetch(`/api/cliente/farmacia-popular?${query}`, { token, cache: 'no-store' }).finally(() => mapRequests.current.delete(key)));
        result = { requestId: message.requestId, data: await mapRequests.current.get(key) };
      } catch { result = { requestId: message.requestId, error: true }; }
      if (event.nativeEvent.url !== mapUrlRef.current) return;
      mapRef.current?.injectJavaScript(`window.receivePharmacyRegion && window.receivePharmacyRegion(${JSON.stringify(result).replace(/</g, '\\u003c')}); true;`);
    } catch { /* Ignore malformed messages and navigation to another origin. */ }
  };
  const [catalog, setCatalog] = useState<PharmacyCatalog>({ medicamentos: [], lojas: [] });
  const [regions, setRegions] = useState<Region[]>([]);
  const [tab, setTab] = useState<'medicamentos' | 'lojas'>('lojas');
  const [search, setSearch] = useState(''), [uf, setUf] = useState(''), [city, setCity] = useState('');
  const [offset, setOffset] = useState(0), [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true), [loadingStores, setLoadingStores] = useState(false);
  const [error, setError] = useState(''), [regionError, setRegionError] = useState(''), [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false), [showMap, setShowMap] = useState(true), [revision, setRevision] = useState(0);
  const [mapQuery, setMapQuery] = useState({ uf: '', city: '', search: '', offset: 0 });
  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError('');
    try {
      const data = await apiFetch<PharmacyCatalog & { regioes: Region[] }>('/api/cliente/farmacia-popular?tipo=medicamentos', { token, cache: 'no-store' });
      setCatalog(previous => ({ ...previous, medicamentos: data.medicamentos })); setRegions(data.regioes);
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível carregar a lista.'); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { const timer = setTimeout(() => void load(), 0); return () => clearTimeout(timer); }, [load]);
  const region = useMemo(() => regions.find(r => r.uf === uf && normalize(r.cidade) === normalize(city)), [regions, uf, city]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCatalog(previous => ({ ...previous, lojas: [] })); setTotal(0); setRegionError('');
      if (!token || tab !== 'lojas' || !region) return;
      setLoadingStores(true);
      try {
        const query = new URLSearchParams({ tipo: 'lojas', uf: region.uf, cidade: region.cidade, busca: search, offset: String(offset) });
        const data = await apiFetch<{ lojas: PharmacyStore[]; total: number }>(`/api/cliente/farmacia-popular?${query}`, { token, signal: controller.signal, cache: 'no-store' });
        if (!controller.signal.aborted) { setCatalog(previous => ({ ...previous, lojas: data.lojas })); setTotal(data.total); setMapQuery({ uf: region.uf, city: region.cidade, search, offset }); }
      } catch (e) { if (!controller.signal.aborted) setRegionError(e instanceof Error ? e.message : 'Não foi possível consultar as lojas.'); }
      finally { if (!controller.signal.aborted) setLoadingStores(false); }
    }, 300);
    return () => { controller.abort(); clearTimeout(timer); setLoadingStores(false); };
  }, [token, tab, region, search, offset, revision]);
  const locate = async () => {
    setLocating(true); setLocationMessage('Buscando sua cidade…');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Localização não disponível. Escolha estado e cidade.');
      const result = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 15000, 'Localização indisponível. Escolha estado e cidade.');
      const addresses = await withTimeout(Location.reverseGeocodeAsync(result.coords), 10000, 'Não foi possível identificar sua cidade. Escolha estado e cidade.');
      const address = addresses.find(a => a.city || a.subregion);
      const cityName = address?.city || address?.subregion || '';
      const states: Record<string,string> = { AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins' };
      const match = regions.find(r => normalize(r.cidade) === normalize(cityName) && (r.uf === normalize(address?.region || '') || normalize(states[r.uf] || '') === normalize(address?.region || '')));
      if (!match) throw new Error('Não encontramos lojas na sua cidade. Escolha outra região.');
      setUf(match.uf); setCity(match.cidade); setOffset(0); setLocationMessage(`Lojas em ${match.cidade}/${match.uf}.`);
    } catch (e) { setLocationMessage(e instanceof Error ? e.message : 'Escolha estado e cidade.'); }
    finally { setLocating(false); }
  };
  const rows: Item[] = useMemo(() => tab === 'medicamentos' ? filterMedicines(catalog.medicamentos, search) : catalog.lojas, [catalog, search, tab]);
  const chip = (label: string, selected: boolean, onPress: () => void, disabled = false) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={[styles.chip, selected && styles.selected, disabled && { opacity: 0.5 }]}><Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text></Pressable>;
  const mapUrl = `${API_BASE_URL}/api/cliente/farmacia-popular/mapa?${new URLSearchParams({ uf: mapQuery.uf, cidade: mapQuery.city, busca: mapQuery.search, offset: String(mapQuery.offset) })}`;
  useEffect(() => { mapUrlRef.current = mapUrl; return () => { mapUrlRef.current = ""; }; }, [mapUrl]);
  return <><FlatList<Item> key={tab} numColumns={tab === 'medicamentos' ? 2 : 1} columnWrapperStyle={tab === 'medicamentos' ? styles.productRow : undefined} style={styles.screen} contentContainerStyle={styles.content} data={error || loading || loadingStores ? [] : rows} keyExtractor={item => item.id}
    refreshControl={<RefreshControl refreshing={loading || loadingStores} onRefresh={() => { void load(); setRevision(r => r + 1); }} tintColor={colors.link} />}
    ListHeaderComponent={<View style={styles.header}>
      <Text style={styles.brand}>Pague Menos</Text><Text style={styles.title}>Farmácia Popular</Text><Text style={styles.description}>Medicamentos, itens e lojas participantes.</Text>
      <View style={styles.row}>{chip('Medicamentos e itens', tab === 'medicamentos', () => { setTab('medicamentos'); setSearch(''); })}{chip('Lojas Pague Menos', tab === 'lojas', () => { setTab('lojas'); setSearch(''); })}</View>
      <TextInput accessibilityLabel="Buscar na Farmácia Popular" style={styles.input} placeholder={tab === 'lojas' ? 'Endereço, bairro ou CEP na cidade' : 'Nome, substância ou SKU'} placeholderTextColor={colors.textMuted} value={search} onChangeText={value => { setSearch(value); setOffset(0); }} />
      {tab === 'lojas' && <>
        {chip(locating ? 'Localizando…' : 'Usar minha localização', false, () => void locate(), locating || loading)}
        <Text style={styles.caption}>Sua localização será usada apenas para identificar sua região. Ela não é salva no cadastro.</Text>
        {locationMessage ? <Text style={styles.description}>{locationMessage}</Text> : null}
        <TextInput accessibilityLabel="Estado" style={styles.input} placeholder="Estado (ex.: CE)" autoCapitalize="characters" maxLength={2} value={uf} onChangeText={value => { setUf(value.toUpperCase().trim()); setCity(''); setOffset(0); }} />
        <TextInput accessibilityLabel="Cidade" style={styles.input} placeholder="Digite sua cidade" value={city} onChangeText={value => { setCity(value); setOffset(0); }} />
        {uf && !region && <Text style={styles.caption}>Cidades disponíveis: {regions.filter(r => r.uf === uf).map(r => r.cidade).join(', ') || 'Escolha um estado cadastrado.'}</Text>}
        {region && catalog.lojas.length > 0 && <>{chip(showMap ? 'Ocultar mapa' : 'Mostrar mapa interativo', showMap, () => setShowMap(previous => !previous))}{showMap && <View style={{ height: 430, borderRadius: radius.lg, overflow: 'hidden' }}><WebView ref={mapRef} onMessage={event => void handleMapRequest(event)} key={mapUrl} source={{ uri: mapUrl, headers: { Authorization: `Bearer ${token}` } }} originWhitelist={[API_BASE_URL]} onShouldStartLoadWithRequest={request => { try { const url = new URL(request.url), base = new URL(API_BASE_URL); if (url.origin === base.origin && url.pathname === '/api/cliente/farmacia-popular/mapa') return true; if (url.origin === 'https://www.google.com' && url.pathname.startsWith('/maps/')) void Linking.openURL(request.url); } catch {} return false; }} onError={() => setRegionError('Não foi possível carregar o mapa. Tente novamente.')} /></View>}</>}
        {!region && <Text style={styles.description}>Use sua localização ou escolha estado e cidade para consultar as lojas.</Text>}
      </>}
      {error || regionError ? <View accessibilityRole="alert"><Text style={styles.error}>{error || regionError}</Text>{chip('Tentar novamente', false, () => { void load(); setRevision(r => r + 1); })}</View> : <Text style={styles.description}>{loading || loadingStores ? 'Carregando lista…' : tab === 'lojas' ? region ? `${total} lojas nesta cidade · até 20 por página` : '' : `${rows.length} resultados`}</Text>}
    </View>}
    renderItem={({ item }) => 'substancia' in item ? <Pressable accessibilityRole="button" accessibilityLabel={`Ver detalhes de ${item.nome}`} onPress={() => setSelectedMedicine(item)} style={({ pressed }) => [styles.productCard, { width: productWidth }, pressed && styles.productPressed]}>
      <MedicineImage medicine={item} compact />
      <Text numberOfLines={3} style={styles.productName}>{productPresentation(item).title}</Text>
      <Text numberOfLines={3} style={styles.productCategory}>{productPresentation(item).subtitle}</Text>
      <Text style={styles.productAction}>Ver detalhes</Text>
    </Pressable> : <View style={styles.card}><Text style={styles.name}>{item.nome}</Text><Text style={styles.description}>{item.endereco}</Text><Text style={styles.description}>{item.bairro} · {item.cidade}/{item.uf} · CEP {item.cep}</Text><Pressable accessibilityRole="link" onPress={() => { void Linking.openURL(pharmacyMapsUrl(item)).catch(() => setRegionError('Não foi possível abrir o mapa.')); }}><Text style={styles.link}>Ver no mapa ↗</Text></Pressable></View>}
    ListFooterComponent={<View style={{ gap: 12 }}>{tab === 'lojas' && total > 20 && <View style={styles.row}>{chip('Anterior', false, () => { setOffset(Math.max(0, offset - 20)); }, offset === 0)}{chip('Próximas lojas', false, () => { setOffset(offset + 20); }, offset + 20 >= total)}</View>}<Text style={styles.notice}>{PHARMACY_NOTICE}</Text></View>}
  /><MedicineDetails medicine={selectedMedicine} onClose={() => setSelectedMedicine(null)} /></>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: 12, marginBottom: 18 }, brand: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text }, description: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { padding: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary }, chipText: { color: colors.link, fontWeight: '600' }, selectedText: { color: colors.surface },
  input: { minHeight: 48, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, color: colors.text },
  productRow: { gap: 12, alignItems: 'stretch' },
  productCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 10, marginBottom: 12, gap: 8, borderWidth: 1, borderColor: colors.midnightBorder },
  productPressed: { opacity: 0.75 },
  productName: { color: colors.text, fontWeight: '700', fontSize: 15, lineHeight: 21, minHeight: 42 },
  productCategory: { color: colors.textMuted, fontSize: 12, lineHeight: 18, minHeight: 54 },
  productAction: { color: colors.link, fontWeight: '600', fontSize: 12, marginTop: 'auto', paddingVertical: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, marginBottom: 12, gap: 8 },
  name: { fontWeight: '700', color: colors.text, fontSize: 16 }, caption: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  link: { color: colors.link, fontWeight: '600', paddingVertical: 10 }, notice: { color: colors.textMuted, fontSize: 12, lineHeight: 18, paddingVertical: 18 }, error: { color: colors.danger, marginBottom: 12 },
});
