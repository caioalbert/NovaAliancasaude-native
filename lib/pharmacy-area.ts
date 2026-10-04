import { normalizePharmacySearch as normalizeSearch, type PharmacyStore } from './pharmacy-catalog'
import { validPharmacyPoint, type PharmacyPoint } from './pharmacy-proximity'

export type PharmacyRegion = { uf: string; cidade: string; bairros?: string[] }
export const PHARMACY_SEARCH_RADII = [5, 10, 20, 50] as const
export const PHARMACY_DEFAULT_RADIUS = 5
export function validPharmacyRadius(value: number) {
  return PHARMACY_SEARCH_RADII.some(radius => radius === value)
}
// A selected city/neighborhood uses an approximate center of its verified public stores.
// Device coordinates remain a separate search origin and are never used for these public centers.
export function pharmacyAreaCenter(stores: PharmacyStore[], neighborhood = ''): PharmacyPoint | null {
  const points = stores.filter(store => store.ativo && (!neighborhood || normalizeSearch(store.bairro) === normalizeSearch(neighborhood)))
    .map(store => ({ lat: store.latitude, lng: store.longitude }))
    .filter((point): point is PharmacyPoint => typeof point.lat === 'number' && typeof point.lng === 'number' && validPharmacyPoint({ lat: point.lat, lng: point.lng }))
  if (!points.length) return null
  const median = (values: number[]) => { values.sort((a, b) => a - b); const middle = Math.floor(values.length / 2); return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2 }
  return { lat: median(points.map(point => point.lat)), lng: median(points.map(point => point.lng)) }
}
export function pharmacyLocality(regions: PharmacyRegion[], uf: string, city: string, neighborhood: string) {
  const region = regions.find(item => item.uf === uf && normalizeSearch(item.cidade) === normalizeSearch(city))
  const bairro = region?.bairros?.find(item => normalizeSearch(item) === normalizeSearch(neighborhood)) || neighborhood
  return { uf, cidade: region?.cidade || city, bairro }
}
