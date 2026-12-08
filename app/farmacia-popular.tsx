import { PharmacySelect } from '@/components/PharmacySelect';
import { pharmacyLocality, PHARMACY_SEARCH_RADII, PHARMACY_DEFAULT_RADIUS, type PharmacyRegion } from '@/lib/pharmacy-area';
import { Ionicons } from '@expo/vector-icons';
import type { PharmacyPoint } from '@/lib/pharmacy-proximity';
import { MedicineImage } from '@/components/MedicineImage';
import { MedicineDetails } from '@/components/MedicineDetails';
import { productPresentation } from '@/lib/pharmacy-product-presentation';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { withTimeout } from '@/lib/async-timeout';
import { API_BASE_URL } from '@/constants/config';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, RefreshControl, Text, TextInput, View, StyleSheet, useWindowDimensions } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api/client';
import { colors, radius, spacing } from '@/constants/theme';
import { filterMedicines, pharmacyMapsUrl, pharmacyPhoneUrl, PHARMACY_FREE_TITLE, PHARMACY_FREE_DESCRIPTION, PHARMACY_PROGRAM_URL, PHARMACY_NOTICE, type Medicine, type PharmacyStore, type PharmacyCatalog } from '@/lib/pharmacy-catalog';

type Region = PharmacyRegion;
type Item = Medicine | PharmacyStore;
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
export default function PharmacyScreen() {
  const { token, cadastro } = useAuth();
  const demo = cadastro?.demo === true;
  const { width } = useWindowDimensions();
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const productWidth = Math.max(0, (width - spacing.lg * 2 - 12) / 2);
  const mapUrlRef = useRef('');
  const mapRef = useRef<WebView<object>>(null);
  const mapRequests = useRef(new Map<string, Promise<unknown>>());
  const [catalog, setCatalog] = useState<PharmacyCatalog>({ medicamentos: [], lojas: [] });
  const [regions, setRegions] = useState<Region[]>([]);
  const [tab, setTab] = useState<'medicamentos' | 'lojas'>('lojas');
  const [search, setSearch] = useState(''), [uf, setUf] = useState(''), [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState(''), [radiusKm, setRadiusKm] = useState<number>(PHARMACY_DEFAULT_RADIUS);
  const [fromDevice, setFromDevice] = useState(true);
  const locationSequence = useRef(0);
  const [offset, setOffset] = useState(0), [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true), [loadingStores, setLoadingStores] = useState(false);
  const [error, setError] = useState(''), [regionError, setRegionError] = useState(''), [locationMessage, setLocationMessage] = useState('');
  const [locating, setLocating] = useState(false), [showMap, setShowMap] = useState(true), [revision, setRevision] = useState(0);
  const [mapQuery, setMapQuery] = useState('');
  const [point, setPoint] = useState<PharmacyPoint | null>(null);
  const automaticLocation = useRef(false), locationBusy = useRef(false);
  const handleMapRequest = async (event: { nativeEvent: { data: string; url: string } }) => {
    try {
      const url = new URL(event.nativeEvent.url);
      if (url.origin !== new URL(API_BASE_URL).origin || url.pathname !== '/api/cliente/farmacia-popular/mapa' || event.nativeEvent.url !== mapUrlRef.current || !token || event.nativeEvent.data.length > 2000) return;
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type === 'PHARMACY_LOCATION_RESULT') {
        if (!fromDevice || !point || !message.point || !Number.isFinite(message.point.lat) || !Number.isFinite(message.point.lng) || Math.abs(message.point.lat - point.lat) > 0.000001 || Math.abs(message.point.lng - point.lng) > 0.000001 || !/^[A-Z]{2}$/.test(message.uf) || typeof message.cidade !== 'string' || message.cidade.length > 300 || typeof message.bairro !== 'string' || message.bairro.length > 300 || (uf && neighborhood)) return;
        const locality = pharmacyLocality(regions, message.uf, message.cidade, message.bairro);
        setUf(locality.uf); setCity(locality.cidade); setNeighborhood(locality.bairro); return;
      }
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
    if (fromDevice || !token || !uf || !city) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingStores(true); setRegionError('');
      try {
        const query = new URLSearchParams({ tipo: 'area', uf, cidade: city, bairro: neighborhood });
        const data = await apiFetch<{ centro: PharmacyPoint | null }>(`/api/cliente/farmacia-popular?${query}`, { token, signal: controller.signal, cache: 'no-store' });
        if (!controller.signal.aborted) {
          setPoint(data.centro);
          if (!data.centro) setRegionError('Não encontramos endereços confirmados nesta área. Escolha outra cidade ou bairro.');
        }
      } catch (e) { if (!controller.signal.aborted) setRegionError(e instanceof Error ? e.message : 'Não foi possível consultar a área.'); }
      finally { if (!controller.signal.aborted) setLoadingStores(false); }
    }, 250);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [fromDevice, token, uf, city, neighborhood, revision]);
  const chooseArea = (nextUf: string, nextCity: string, nextNeighborhood: string) => {
    if (!fromDevice && nextUf === uf && nextCity === city && nextNeighborhood === neighborhood && point) return;
    setRevision(value => value + 1); locationSequence.current++; setFromDevice(false); setPoint(null); setMapQuery(''); setCatalog(previous => ({ ...previous, lojas: [] })); setTotal(0);
    setUf(nextUf); setCity(nextCity); setNeighborhood(nextNeighborhood); setOffset(0); setShowMap(true);
    setLocationMessage('Busca ao redor do centro aproximado da área escolhida.');
  };
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCatalog(previous => ({ ...previous, lojas: [] })); setTotal(0); setRegionError('');
      if (!token || tab !== 'lojas' || !point) return;
      setLoadingStores(true);
      try {
        const query = new URLSearchParams({ tipo: 'proximas', raio: String(radiusKm), offset: String(offset), basis: fromDevice ? 'device' : 'area', autofill: fromDevice && offset === 0 ? '1' : '0' });
        if (point) { query.set('lat', String(point.lat)); query.set('lng', String(point.lng)); }

        const data = await apiFetch<{ lojas: PharmacyStore[]; total: number }>(`/api/cliente/farmacia-popular?${query}`, { token, signal: controller.signal, cache: 'no-store' });
        if (!controller.signal.aborted) { setCatalog(previous => ({ ...previous, lojas: data.lojas })); setTotal(data.total); setMapQuery(query.toString()); }
      } catch (e) { if (!controller.signal.aborted) setRegionError(e instanceof Error ? e.message : 'Não foi possível consultar as lojas.'); }
      finally { if (!controller.signal.aborted) setLoadingStores(false); }
    }, 300);
    return () => { controller.abort(); clearTimeout(timer); setLoadingStores(false); };
  }, [token, tab, point, radiusKm, fromDevice, offset, revision]);
  const locate = useCallback(async (requestPermission: boolean) => {
    if (locationBusy.current) return;
    locationBusy.current = true; const operation = ++locationSequence.current; setLocating(true);
    try {
      const permission = requestPermission ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync();
      if (!permission.granted) { if (requestPermission) setLocationMessage('Localização não disponível. Escolha estado e cidade.'); return; }
      setLocationMessage('Obtendo sua localização…');
      const result = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), 15000, 'Localização indisponível. Escolha estado e cidade.');
      if (operation !== locationSequence.current) return;
      setFromDevice(true); setPoint({ lat: result.coords.latitude, lng: result.coords.longitude }); setUf(''); setCity(''); setNeighborhood(''); setOffset(0); setShowMap(true);
      setLocationMessage('Localização aplicada. Lojas mais próximas primeiro.');
      try {
        const addresses = await withTimeout(Location.reverseGeocodeAsync({ latitude: result.coords.latitude, longitude: result.coords.longitude }), 8000, '');
        const address = addresses[0];
        if (operation === locationSequence.current && address) {
          const state = address.region || '';
          const stateNames: Record<string, string> = { ACRE: 'AC', ALAGOAS: 'AL', AMAPA: 'AP', AMAZONAS: 'AM', BAHIA: 'BA', CEARA: 'CE', 'DISTRITO FEDERAL': 'DF', 'ESPIRITO SANTO': 'ES', GOIAS: 'GO', MARANHAO: 'MA', 'MATO GROSSO': 'MT', 'MATO GROSSO DO SUL': 'MS', 'MINAS GERAIS': 'MG', PARA: 'PA', PARAIBA: 'PB', PARANA: 'PR', PERNAMBUCO: 'PE', PIAUI: 'PI', 'RIO DE JANEIRO': 'RJ', 'RIO GRANDE DO NORTE': 'RN', 'RIO GRANDE DO SUL': 'RS', RONDONIA: 'RO', RORAIMA: 'RR', 'SANTA CATARINA': 'SC', 'SAO PAULO': 'SP', SERGIPE: 'SE', TOCANTINS: 'TO' };
          const stateCode = stateNames[normalize(state)] || (/^[A-Z]{2}$/.test(state) ? state : '');
          if (stateCode && (address.city || address.subregion)) { setUf(stateCode); setCity(address.city || address.subregion || ''); setNeighborhood(previous => address.district || previous); }
        }
      } catch { /* The map can fill selectors if native reverse geocoding is unavailable. */ }
    } catch (e) { if (operation === locationSequence.current) setLocationMessage(e instanceof Error ? e.message : 'Escolha estado e cidade.'); }
    finally { locationBusy.current = false; setLocating(false); }
  }, []);
  useEffect(() => {
    if (!token || automaticLocation.current) return;
    automaticLocation.current = true;
    void locate(false);
  }, [token, locate]);
  const rows: Item[] = useMemo(() => tab === 'medicamentos' ? filterMedicines(catalog.medicamentos, search) : catalog.lojas, [catalog, search, tab]);
  const chip = (label: string, selected: boolean, onPress: () => void, disabled = false) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={[styles.chip, selected && styles.selected, disabled && { opacity: 0.5 }]}><Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text></Pressable>;
  const mapUrl = `${API_BASE_URL}/api/cliente/farmacia-popular/mapa?${mapQuery}`;
  useEffect(() => { mapUrlRef.current = mapUrl; return () => { mapUrlRef.current = ""; }; }, [mapUrl]);
  return <><FlatList<Item> key={tab} numColumns={tab === 'medicamentos' ? 2 : 1} columnWrapperStyle={tab === 'medicamentos' ? styles.productRow : undefined} style={styles.screen} contentContainerStyle={styles.content} data={error || loading || loadingStores ? [] : rows} keyExtractor={item => item.id}
    refreshControl={<RefreshControl refreshing={loading || loadingStores} onRefresh={() => { void load(); setRevision(r => r + 1); }} tintColor={colors.link} />}
    ListHeaderComponent={<View style={styles.header}>
      <Text style={styles.brand}>Pague Menos</Text><Text style={styles.title}>Farmácia Popular</Text>
      <View style={styles.row}>{chip('Lojas Pague Menos', tab === 'lojas', () => { setTab('lojas'); setSearch(''); })}{chip('Medicamentos e itens', tab === 'medicamentos', () => { setTab('medicamentos'); setSearch(''); })}</View>
      {tab === 'medicamentos' && <><View style={styles.freeBanner}><Ionicons name="checkmark-circle" size={24} color="#93E6BB" /><View style={{ flex: 1, gap: 6 }}><Text style={styles.freeTitle}>{PHARMACY_FREE_TITLE}</Text><Text style={styles.freeDescription}>{PHARMACY_FREE_DESCRIPTION}</Text><Pressable accessibilityRole="link" onPress={() => void Linking.openURL(PHARMACY_PROGRAM_URL).catch(() => setRegionError("Não foi possível abrir as regras do programa."))}><Text style={styles.freeLink}>Como retirar gratuitamente</Text></Pressable></View></View>
        <TextInput accessibilityLabel="Buscar na Farmácia Popular" style={styles.input} placeholder="Nome, substância ou SKU" placeholderTextColor={colors.textMuted} value={search} onChangeText={setSearch} />
      </>}
      {tab === 'lojas' && <>
        <Text style={styles.name}>Encontre a loja mais próxima de você.</Text>
        {point && mapQuery && showMap ? <View style={{ height: Math.min(380, width * 0.95), borderRadius: radius.lg, overflow: 'hidden' }}><WebView<object> ref={mapRef} onMessage={event => void handleMapRequest(event)} key={mapUrl} source={{ uri: mapUrl, headers: { Authorization: `Bearer ${token}` } }} originWhitelist={[API_BASE_URL]} onShouldStartLoadWithRequest={request => { try { const url = new URL(request.url), base = new URL(API_BASE_URL); if (url.origin === base.origin && url.pathname === '/api/cliente/farmacia-popular/mapa') return true; if (url.origin === 'https://www.google.com' && url.pathname.startsWith('/maps/')) void Linking.openURL(request.url); } catch {} return false; }} onError={() => setRegionError('Não foi possível carregar o mapa. Tente novamente.')} /></View> : <View style={styles.mapPlaceholder}><Ionicons name="map-outline" size={36} color={colors.link} /><Text style={styles.description}>{locating || loadingStores ? 'Localizando no mapa…' : 'Use sua localização ou escolha uma cidade para abrir o mapa.'}</Text></View>}
        <Text style={styles.label}>Raio de busca</Text><View style={styles.row}>{PHARMACY_SEARCH_RADII.map(value => chip(`${value} km`, radiusKm === value, () => { setRadiusKm(value); setOffset(0); setShowMap(true); }))}</View>
        <Pressable accessibilityRole="button" disabled={locating || loading} onPress={() => void locate(true)} style={styles.chip}><Text style={styles.chipText}>{locating ? 'Localizando…' : 'Usar minha localização'}</Text></Pressable>
        <PharmacySelect label="Estado" value={uf} placeholder="Escolha um estado" options={[...new Set(regions.map(r => r.uf))].sort()} onChange={value => { const first = regions.find(r => r.uf === value); chooseArea(value, first?.cidade || '', ''); }} />
        <PharmacySelect label="Cidade" value={region?.cidade || city} placeholder="Escolha uma cidade" disabled={!uf} options={regions.filter(r => r.uf === uf).map(r => r.cidade)} onChange={value => chooseArea(uf, value, '')} />
        <PharmacySelect label="Bairro" value={neighborhood} placeholder="Toda a cidade" disabled={!city} options={region?.bairros || []} onChange={value => chooseArea(uf, city, value)} />
        <Text style={styles.caption}>Raio em linha reta a partir de você ou do centro aproximado da área escolhida. Inclui lojas de bairros e cidades vizinhos. Sua localização não é salva no cadastro.</Text>
        {locationMessage ? <Text style={styles.description}>{locationMessage}</Text> : null}
      </>}
      {error || regionError ? <View accessibilityRole="alert"><Text style={styles.error}>{error || regionError}</Text>{chip('Tentar novamente', false, () => { void load(); setRevision(r => r + 1); })}</View> : <Text style={styles.description}>{loading || loadingStores ? 'Carregando lista…' : tab === 'lojas' ? point ? `${total} lojas a até ${radiusKm} km · mais próximas primeiro` : '' : `${rows.length} resultados`}</Text>}
    </View>}
    renderItem={({ item }) => 'substancia' in item ? <Pressable accessibilityRole="button" accessibilityLabel={`Ver detalhes de ${item.nome}`} onPress={() => setSelectedMedicine(item)} style={({ pressed }) => [styles.productCard, { width: productWidth }, pressed && styles.productPressed]}>
      <MedicineImage medicine={item} compact />
      <Text numberOfLines={3} style={styles.productName}>{productPresentation(item).title}</Text>
      <Text numberOfLines={3} style={styles.productCategory}>{productPresentation(item).subtitle}</Text>
      <Text style={styles.productAction}>Ver detalhes</Text>
    </Pressable> : <View style={styles.card}><Text style={styles.name}>{item.nome}</Text>
      {typeof item.distancia_km === 'number' && <Text style={styles.distance}>{item.distancia_km.toFixed(1).replace('.', ',')} km {fromDevice ? 'de você' : 'da área escolhida'} · aprox.</Text>}
      <Text style={styles.description}>{item.endereco}</Text><Text style={styles.description}>{item.bairro} · {item.cidade}/{item.uf} · CEP {item.cep}</Text>
      <View style={styles.storeActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ligar para ${item.nome}`}
          disabled={!demo && !pharmacyPhoneUrl(item)}
          style={[styles.storeButton, !demo && !pharmacyPhoneUrl(item) && styles.disabled]}
          onPress={() => {
            if (demo) return Alert.alert('Demonstração', 'Ligação para a farmácia simulada.');
            const url = pharmacyPhoneUrl(item);
            if (url) void Linking.openURL(url).catch(() => setRegionError('Não foi possível abrir o telefone.'));
          }}
        >
          <Ionicons name="call-outline" size={19} color={colors.link} /><Text style={styles.storeButtonText}>Ligar</Text>
        </Pressable>
        <Pressable
          accessibilityRole={demo ? 'button' : 'link'}
          accessibilityLabel={`Como chegar a ${item.nome}`}
          style={styles.storeButton}
          onPress={() => {
            if (demo) return Alert.alert('Demonstração', 'Abertura da rota para a farmácia simulada.');
            void Linking.openURL(pharmacyMapsUrl(item)).catch(() => setRegionError('Não foi possível abrir a rota.'));
          }}
        >
          <Ionicons name="navigate-outline" size={19} color={colors.link} /><Text style={styles.storeButtonText}>Como chegar</Text>
        </Pressable>
      </View>
      {!demo && !pharmacyPhoneUrl(item) && <Text style={styles.caption}>Telefone da unidade não informado.</Text>}
    </View>}
    ListFooterComponent={<View style={{ gap: 12 }}>{tab === 'lojas' && (point || region) && !loadingStores && !loading && !total && !regionError && <Text style={styles.description}>{point ? `Nenhuma loja com localização confirmada a até ${radiusKm} km. Aumente o raio ou escolha outra área.` : 'Nenhuma loja encontrada para esta busca.'}</Text>}{tab === 'lojas' && total > 20 && <View style={styles.row}>{chip('Anterior', false, () => { setOffset(Math.max(0, offset - 20)); }, offset === 0)}{chip('Próximas lojas', false, () => { setOffset(offset + 20); }, offset + 20 >= total)}</View>}<Text style={styles.notice}>{PHARMACY_NOTICE}</Text></View>}
  /><MedicineDetails medicine={selectedMedicine} onClose={() => setSelectedMedicine(null)} /></>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.lg, paddingBottom: spacing.xl },
  header: { gap: 12, marginBottom: 18 }, brand: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text }, description: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { padding: 12, backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary }, chipText: { color: colors.link, fontWeight: '600' }, selectedText: { color: colors.surface },
  input: { minHeight: 48, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, color: colors.text },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  mapPlaceholder: { minHeight: 200, borderRadius: radius.lg, padding: 24, gap: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  productRow: { gap: 12, alignItems: 'stretch' },
  productCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 10, marginBottom: 12, gap: 8, borderWidth: 1, borderColor: colors.midnightBorder },
  productPressed: { opacity: 0.75 },
  productName: { color: colors.text, fontWeight: '700', fontSize: 15, lineHeight: 21, minHeight: 42 },
  productCategory: { color: colors.textMuted, fontSize: 12, lineHeight: 18, minHeight: 54 },
  productAction: { color: colors.link, fontWeight: '600', fontSize: 12, marginTop: 'auto', paddingVertical: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, marginBottom: 12, gap: 8 },
  name: { fontWeight: '700', color: colors.text, fontSize: 16 }, caption: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  freeBanner: { flexDirection: 'row', gap: 10, padding: 16, backgroundColor: '#123F39', borderColor: '#32725C', borderWidth: 1, borderRadius: radius.lg },
  freeTitle: { color: '#C2F6DA', fontWeight: '700', fontSize: 18, lineHeight: 25 },
  freeDescription: { color: '#D9EDE5', fontSize: 13, lineHeight: 20 }, freeLink: { color: '#93E6BB', fontWeight: '600', fontSize: 13, paddingVertical: 8 },
  distance: { color: '#93E6BB', fontWeight: '600', fontSize: 14 },
  storeActions: { flexDirection: 'row', gap: 8, marginTop: 6 },
  storeButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, paddingVertical: 10, paddingHorizontal: 6, borderRadius: radius.md, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  storeButtonText: { color: colors.link, fontSize: 13, fontWeight: '600' }, disabled: { opacity: 0.4 },
  link: { color: colors.link, fontWeight: '600', paddingVertical: 10 }, notice: { color: colors.textMuted, fontSize: 12, lineHeight: 18, paddingVertical: 18 }, error: { color: colors.danger, marginBottom: 12 },
});
