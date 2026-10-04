export const PRICE_SOURCES = [
  { id: 'paguemenos', name: 'Pague Menos', origin: 'https://www.paguemenos.com.br' },
  { id: 'saopaulo', name: 'Drogaria São Paulo', origin: 'https://www.drogariasaopaulo.com.br' },
  { id: 'pacheco', name: 'Drogarias Pacheco', origin: 'https://www.drogariaspacheco.com.br' },
] as const
export type PriceSourceId = typeof PRICE_SOURCES[number]['id']
export type ProductOffer = { source: PriceSourceId; store: string; price: number; url: string }
export type PriceSourceStatus = { store: string; status: 'available' | 'unavailable' | 'not-found' | 'out-of-stock' }
export type ProductPrices = { ean: string | null; productName: string | null; checkedAt: string; expiresAt: string; offers: ProductOffer[]; sources: PriceSourceStatus[]; comparable: boolean }
type JsonObject = Record<string, unknown>
const object = (value: unknown): JsonObject | null => value && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : null
const array = (value: unknown): unknown[] => Array.isArray(value) ? value : []
export function validProductEan(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(?:\d{8}|\d{12,14})$/.test(value) || /^0+$/.test(value)) return false
  const digits = [...value].map(Number), check = digits.pop()!
  const sum = digits.reverse().reduce((n, digit, index) => n + digit * (index % 2 ? 1 : 3), 0)
  return (10 - sum % 10) % 10 === check
}
export function safeProductOfferUrl(value: unknown, source: typeof PRICE_SOURCES[number]) {
  if (typeof value !== 'string' || value.length > 1500) return null
  try { const url = new URL(value); return url.origin === source.origin && !url.username && !url.password && url.pathname.endsWith('/p') ? url.href : null } catch { return null }
}
export function matchPagueMenosProduct(value: unknown, code: string) {
  const matches = array(value).map(object).filter(p => p && String(p.productId) === code && String(p.productReference) === code)
  if (matches.length !== 1) return null
  const product = matches[0]!
  const items = array(product.items).map(object).filter(item => item && String(item.itemId) === code && array(item.referenceId).some(ref => object(ref)?.Value === code))
  if (items.length !== 1 || !validProductEan(items[0]!.ean)) return null
  return { product, item: items[0]!, ean: items[0]!.ean as string }
}
export function extractProductOffer(value: unknown, ean: string, source: typeof PRICE_SOURCES[number]): { offer: ProductOffer | null; status: PriceSourceStatus['status'] } {
  const matches = array(value).flatMap(row => { const product = object(row); return product ? array(product.items).map(object).filter(item => item?.ean === ean).map(item => ({ product, item: item! })) : [] })
  if (matches.length !== 1) return { offer: null, status: 'not-found' }
  const { product, item } = matches[0], url = safeProductOfferUrl(product.link, source)
  if (!url) return { offer: null, status: 'unavailable' }
  // Compare the retailer's own available offer, excluding marketplace sellers and zero-stock quotes.
  const offers = array(item.sellers).map(object).filter(seller => seller && String(seller.sellerId) === '1').map(seller => object(seller!.commertialOffer)).filter(offer => offer && typeof offer.Price === 'number' && Number.isFinite(offer.Price) && offer.Price > 0 && offer.Price < 100000 && typeof offer.AvailableQuantity === 'number' && offer.AvailableQuantity > 0)
  if (!offers.length) return { offer: null, status: 'out-of-stock' }
  const price = Math.min(...offers.map(offer => offer!.Price as number))
  return { offer: { source: source.id, store: source.name, price, url }, status: 'available' }
}
export async function fetchRetailCatalog(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'NovaAliancaSaude-Catalog/1.0' }, redirect: 'error', signal: AbortSignal.timeout(5000), cache: 'no-store' })
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json') || !response.body) throw new Error('Retail catalog unavailable')
  const reader = response.body.getReader(), chunks: Uint8Array[] = []; let bytes = 0
  try {
    while (true) { const part = await reader.read(); if (part.done) break; bytes += part.value.byteLength; if (bytes > 1024 * 1024) { await reader.cancel(); throw new Error('Retail catalog response too large') } chunks.push(part.value) }
  } finally { reader.releaseLock() }
  const body = new Uint8Array(bytes); let offset = 0; for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length }
  return JSON.parse(new TextDecoder().decode(body))
}
export async function queryProductPrices(rawCode: string, fetchCatalog = fetchRetailCatalog): Promise<ProductPrices> {
  const time = Date.now(), result: ProductPrices = { ean: null, productName: null, checkedAt: new Date(time).toISOString(), expiresAt: new Date(time + 900000).toISOString(), offers: [], sources: [], comparable: false }
  if (!/^\d{1,12}-?$/.test(rawCode)) return result
  const code = rawCode.replace(/-$/, ''), primary = PRICE_SOURCES[0]
  let primaryData: unknown
  try { primaryData = await fetchCatalog(`${primary.origin}/api/catalog_system/pub/products/search?fq=productId:${code}`) }
  catch { return { ...result, sources: [{ store: primary.name, status: 'unavailable' }] } }
  const match = matchPagueMenosProduct(primaryData, code)
  if (!match) return { ...result, sources: [{ store: primary.name, status: 'not-found' }] }
  result.ean = match.ean; result.productName = typeof match.product.productName === 'string' ? match.product.productName.slice(0, 300) : null
  const own = extractProductOffer(primaryData, match.ean, primary)
  result.sources.push({ store: primary.name, status: own.status }); if (own.offer) result.offers.push(own.offer)
  const others = await Promise.all(PRICE_SOURCES.slice(1).map(async source => {
    try { return { source, ...extractProductOffer(await fetchCatalog(`${source.origin}/api/catalog_system/pub/products/search?fq=alternateIds_Ean:${match.ean}&_from=0&_to=9`), match.ean, source) } }
    catch { return { source, offer: null, status: 'unavailable' as const } }
  }))
  for (const other of others) { result.sources.push({ store: other.source.name, status: other.status }); if (other.offer) result.offers.push(other.offer) }
  result.offers.sort((a, b) => a.price - b.price || a.store.localeCompare(b.store))
  result.comparable = new Set(result.offers.map(offer => offer.source)).size >= 2
  return result
}
