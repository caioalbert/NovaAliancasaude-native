export const PHARMACY_NOTICE = 'Consulte a disponibilidade e as condições do programa diretamente na loja. Esta lista não substitui orientação médica.'
export const pharmacyKinds = ['medicamentos', 'lojas'] as const
export type PharmacyKind = typeof pharmacyKinds[number]
export type Medicine = { id: string; codigo: string; dv: string; nome: string; indicacao: string; substancia: string; ativo: boolean; imagem_url?: string; imagem_ilustrativa?: boolean }
export type PharmacyStore = { id: string; codigo: string; nome: string; endereco: string; bairro: string; cidade: string; uf: string; cep: string; ativo: boolean; latitude?: number | null; longitude?: number | null }
export type PharmacyCatalog = { medicamentos: Medicine[]; lojas: PharmacyStore[] }
export function normalizePharmacySearch(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()
}
export function filterMedicines(items: Medicine[], search: string, category = '') {
  const q = normalizePharmacySearch(search)
  return items.filter(m => (!category || m.indicacao === category) && normalizePharmacySearch(`${m.nome} ${m.substancia} ${m.indicacao} ${m.codigo}-${m.dv}`).includes(q))
}
export function filterStores(items: PharmacyStore[], search: string, uf = '', city = '') {
  const q = normalizePharmacySearch(search)
  return items.filter(s => (!uf || s.uf === uf) && (!city || s.cidade === city) && normalizePharmacySearch(`${s.nome} ${s.codigo} ${s.endereco} ${s.bairro} ${s.cidade} ${s.uf} ${s.cep}`).includes(q))
}
export function pharmacyMapsUrl(store: Pick<PharmacyStore, 'endereco' | 'bairro' | 'cidade' | 'uf' | 'cep'>) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([store.endereco, store.bairro, store.cidade, store.uf, store.cep].filter(Boolean).join(', '))}`
}

export function validMedicineImageUrl(value: string) {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && (!url.port || url.port === '443') &&
      (['novaaliancasaude.com.br', 'www.novaaliancasaude.com.br', 'paguemenos.vteximg.com.br', 'paguemenos.vtexassets.com'].includes(url.hostname) || url.hostname.endsWith('.public.blob.vercel-storage.com'))
  } catch { return false }
}
