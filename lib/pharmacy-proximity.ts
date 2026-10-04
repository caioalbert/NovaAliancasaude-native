import type { PharmacyStore } from './pharmacy-catalog'

export type PharmacyPoint = { lat: number; lng: number }
export const PHARMACY_RADIUS_KM = 10
export const PHARMACY_TILE_SIZE = 0.25
export function validPharmacyPoint(point: PharmacyPoint): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180
}
export function pharmacyDistanceKm(a: PharmacyPoint, b: PharmacyPoint): number {
  const rad = (n: number) => n * Math.PI / 180
  const h = Math.min(1, Math.max(0, Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2))
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}
export function nearbyPharmacies(stores: PharmacyStore[], point: PharmacyPoint, radiusKm = PHARMACY_RADIUS_KM): PharmacyStore[] {
  if (!validPharmacyPoint(point) || ![5, 10, 20, 50].includes(radiusKm)) return []
  return stores.flatMap(store => {
    if (!store.ativo || typeof store.latitude !== 'number' || typeof store.longitude !== 'number') return []
    const destination = { lat: store.latitude, lng: store.longitude }
    if (!validPharmacyPoint(destination)) return []
    const distancia_km = pharmacyDistanceKm(point, destination)
    return distancia_km <= radiusKm ? [{ ...store, distancia_km }] : []
  }).sort((a, b) => a.distancia_km - b.distancia_km || a.id.localeCompare(b.id))
}
// Fixed public catalog tiles are reusable between users. Exact customer coordinates are not cache keys.
export function pharmacyTiles(point: PharmacyPoint, radiusKm = PHARMACY_RADIUS_KM): { lat: number; lng: number }[] {
  if (![5, 10, 20, 50].includes(radiusKm) || !validPharmacyPoint(point) || point.lat < -35 || point.lat > 7 || point.lng < -75 || point.lng > -33) return []
  const deltaLat = radiusKm / 110.574
  const deltaLng = radiusKm / (110.574 * Math.cos(point.lat * Math.PI / 180))
  const rows = []
  for (let lat = Math.floor((point.lat - deltaLat) / PHARMACY_TILE_SIZE); lat <= Math.floor((point.lat + deltaLat) / PHARMACY_TILE_SIZE); lat++)
    for (let lng = Math.floor((point.lng - deltaLng) / PHARMACY_TILE_SIZE); lng <= Math.floor((point.lng + deltaLng) / PHARMACY_TILE_SIZE); lng++) rows.push({ lat, lng })
  return rows
}
