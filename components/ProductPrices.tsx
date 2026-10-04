import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { apiFetch } from '@/lib/api/client';
import { colors, radius } from '@/constants/theme';
import type { ProductPrices as PriceResult } from '@/lib/pharmacy-product-prices';

export function ProductPrices({ productId }: { productId: string }) {
  const { token } = useAuth();
  const [result, setResult] = useState<PriceResult | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const load = async () => {
    if (!token || request.current) return;
    const controller = new AbortController(); request.current = controller;
    setBusy(true); setError('');
    try {
      const data = await apiFetch<PriceResult>(`/api/cliente/farmacia-popular/precos?produto=${encodeURIComponent(productId)}`, { token, signal: controller.signal, cache: 'no-store' });
      if (!controller.signal.aborted) setResult(data);
    } catch { if (!controller.signal.aborted) setError('Não foi possível consultar os preços. Tente novamente.'); }
    finally { if (!controller.signal.aborted) setBusy(false); request.current = null; }
  };
  const open = (url: string) => { void Linking.openURL(url).catch(() => setError('Não foi possível abrir a loja.')); };
  return <View style={styles.section}>
    <Text style={styles.heading}>Preços para compra online</Text>
    <Text style={styles.note}>Antes de comprar, confira seu acesso gratuito ao Farmácia Popular. Estes preços são de compras fora do programa.</Text>
    <Pressable accessibilityRole="button" disabled={busy} accessibilityLabel={result ? 'Consultar preços novamente' : 'Consultar preços deste produto'} onPress={() => void load()} style={[styles.button, busy && { opacity: 0.6 }]}><Text style={styles.buttonText}>{busy ? 'Consultando preços…' : result ? 'Consultar novamente' : 'Consultar preços'}</Text></Pressable>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {result && <>
      {result.productName && <Text style={styles.note}>Apresentação consultada: {result.productName}</Text>}
      {result.offers.length ? <>
        {result.offers.map((offer, index) => <View key={offer.source} style={[styles.offer, result.comparable && index === 0 && styles.lowest]}>
          {result.comparable && index === 0 && <Text style={styles.badge}>Menor preço entre lojas consultadas</Text>}
          <Text style={styles.store}>{offer.store}</Text><Text style={styles.price}>{offer.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</Text>
          <Pressable accessibilityRole="link" accessibilityLabel={`Ver oferta na ${offer.store}`} onPress={() => open(offer.url)} style={styles.link}><Text style={styles.linkText}>Ver na loja ↗</Text></Pressable>
        </View>)}
        {!result.comparable && <Text style={styles.note}>Só uma loja informou preço com disponibilidade. Ainda não há comparação suficiente.</Text>}
        <Text style={styles.note}>Mesma embalagem, conferida pelo código de barras. Preço online sem frete; estoque e condições podem variar por CEP. Confirme na loja antes de comprar.</Text>
      </> : <Text style={styles.note}>Não encontramos preços com disponibilidade confirmada para esta apresentação.</Text>}
      {result.sources.filter(source => source.status !== 'available').map(source => <Text key={source.store} style={styles.note}>{source.store}: {source.status === 'out-of-stock' ? 'sem disponibilidade informada' : source.status === 'not-found' ? 'apresentação não encontrada' : 'consulta indisponível'}</Text>)}
      <Text style={styles.note}>Consultado em {new Date(result.checkedAt).toLocaleString('pt-BR')}</Text>
    </>}
    <Pressable accessibilityRole="link" onPress={() => open('https://www.gov.br/saude/pt-br/composicao/sectics/farmacia-popular')} style={styles.link}><Text style={styles.linkText}>Condições do Farmácia Popular ↗</Text></Pressable>
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: 12 }, heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  note: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  button: { minHeight: 44, padding: 12, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  offer: { padding: 14, gap: 5, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.midnightBorder },
  lowest: { borderColor: colors.link }, badge: { color: colors.link, fontSize: 12, fontWeight: '600' },
  store: { color: colors.text, fontSize: 14, fontWeight: '600' }, price: { color: colors.text, fontSize: 24, fontWeight: '700' },
  link: { minHeight: 44, justifyContent: 'center' }, linkText: { color: colors.link, fontSize: 13, fontWeight: '600' }, error: { color: colors.danger, fontSize: 13 },
});
