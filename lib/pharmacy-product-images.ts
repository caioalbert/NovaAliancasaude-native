// These generic product photos are explicitly illustrative; they never identify a brand or dosage.
export const ILLUSTRATIVE_IMAGE_ROOT = 'https://novaaliancasaude.com.br/farmacia-popular/ilustrativas/v1/'
export const ILLUSTRATIVE_IMAGE_KINDS = ['comprimidos', 'colirio', 'spray-nasal', 'inalador', 'injetavel', 'absorvente', 'fralda-adulto', 'embalagem'] as const
export type IllustrativeImageKind = typeof ILLUSTRATIVE_IMAGE_KINDS[number]
type ProductImageInput = { nome: string; substancia: string; imagem_url?: string }

export function illustrativeImageKind(product: ProductImageInput): IllustrativeImageKind {
  // Presentation comes from the name/substance, never from a disease category alone.
  const text = `${product.nome} ${product.substancia}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
  if (/\bFRALDA\b|\bFD\b/.test(text)) return 'fralda-adulto'
  if (/\bABSORVENTE\b|\bABS\b/.test(text)) return 'absorvente'
  if (/OFTALM|\bCOLIRIO\b/.test(text)) return 'colirio'
  if (/\bNASAL\b/.test(text)) return 'spray-nasal'
  if (/PULMONAR|\bINALADOR\b|AEROSS?OL|\bHFA\b|\bAEROLIN SPRAY\b|\bAERODINI\b/.test(text)) return 'inalador'
  if (/INJET|\bINJ\b|\bAMPOLA\b|\bSERINGA\b|\bCARPULE\b|\bINSULINA\b|\bINSUL\b|\bPENFIL\b/.test(text)) return 'injetavel'
  if (/COMPRIMID|\bCPD\b|\bCOMP\b/.test(text)) return 'comprimidos'
  // For ambiguous presentations, show only a closed carton, not a guessed delivery device.
  return 'embalagem'
}

export function illustrativeImageUrl(product: ProductImageInput) {
  return `${ILLUSTRATIVE_IMAGE_ROOT}${illustrativeImageKind(product)}.webp`
}
export function isIllustrativeImageUrl(value: string) {
  return ILLUSTRATIVE_IMAGE_KINDS.some(kind => value === `${ILLUSTRATIVE_IMAGE_ROOT}${kind}.webp`)
}
export function medicineDisplayImage(product: ProductImageInput) {
  const url = product.imagem_url?.trim() || illustrativeImageUrl(product)
  return { url, illustrative: isIllustrativeImageUrl(url) }
}
export function withMedicineDisplayImage<T extends ProductImageInput>(product: T) {
  const image = medicineDisplayImage(product)
  return { ...product, imagem_url: image.url, imagem_ilustrativa: image.illustrative }
}
