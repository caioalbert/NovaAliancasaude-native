type ProductNameInput = { nome: string; substancia: string }
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
const readable = (text: string) => text.trim().toLocaleLowerCase('pt-BR').replace(/(^|[\s+/])([a-zà-ú])/g, (_, start: string, letter: string) => start + letter.toLocaleUpperCase('pt-BR'))

export function productPresentation(product: ProductNameInput) {
  const raw = product.nome.trim(), name = normalize(raw)
  const sanitary = /\bABS\b|\bABSORVENTE\b/.test(name + ' ' + normalize(product.substancia))
  const diaper = /\bFD\b|\bFRALDA\b/.test(name + ' ' + normalize(product.substancia))
  if (sanitary || diaper) {
    const brands = sanitary ? ['INTIMUS', 'ALWAYS', 'DAUF', 'SEMPRE LIVRE', 'S LIVRE'] : ['BIGFRAL', 'CONFORT MASTER', 'DAUF']
    const brand = brands.find(value => name.includes(value))
    const brandLabel = brand === 'S LIVRE' ? 'Sempre Livre' : brand ? readable(brand) : ''
    const title = `${sanitary ? 'Absorvente' : 'Fralda geriátrica'}${brandLabel ? ` ${brandLabel}` : ''}`
    const details: string[] = []
    if (sanitary) {
      if (/\bNOT\b|\bNOTURNO\b/.test(name)) details.push('Noturno')
      if (/\bSEC\b|\bSECA\b/.test(name)) details.push('Cobertura seca')
      else if (/\bSV\b|\bSUAV\b|\bSUAVE\b/.test(name)) details.push('Cobertura suave')
      if (/S\s*\/\s*ABA|\bS ABAS\b|SEM ABAS/.test(name)) details.push('Sem abas')
      else if (/C\s*\/\s*ABA|COM ABAS/.test(name)) details.push('Com abas')
    } else {
      const size = name.match(/\b(XG|EG|G|M|P)\s*(?:\/|C\/)/)?.[1]
      if (size) details.push(`Tamanho ${size}`)
      if (/CLASSICA/.test(name)) details.push('Clássica')
      else if (/BASIC/.test(name)) details.push('Basic')
    }
    const count = name.match(/\b(\d+)\s*UN\b/)?.[1]
      || name.match(/(?:C\s*\/\s*|\/)(\d+)(?=\s|PESP|PGM|$)/)?.[1]
    if (count) details.push(`${count} unidades`)
    return { title, subtitle: details.join(' · ') || product.substancia }
  }
  const clean = raw.replace(/_/g, ' ').replace(/^(?:GN|GEN)\s+/i, '').replace(/\bGN\s*[- ]?[^]*$/i, '').trim()
  const dose = clean.search(/(?:\b\d+(?:[.,]\d+)?[xX])?\d+(?:[.,]\d+)?(?:\s*[/+]\s*\d+(?:[.,]\d+)?)*\s*(?:MCG|MG|ML|UI)(?:\b|\/)/i)
  const form = clean.search(/\s+(?:CPD?|CAPS?|ENV|COL|SOLUCAO|SOL|SPRAY|DOSE)(?=\b|\d)/i)
  const eyeConcentration = clean.search(/\d+(?:[.,]\d+)?\s*\/\s*COL/i)
  const cuts = [dose, form, eyeConcentration].filter(position => position > 0)
  const head = (cuts.length ? clean.slice(0, Math.min(...cuts)) : clean).trim()
  const title = readable(head.replace(/^INSUL\b/i, 'Insulina').replace(/^CL\b/i, 'Cloridrato de').replace(/^DIP BECLOMET\b/i, 'Beclometasona')) || readable(raw)
  const count = clean.match(/\b(?:CPD?|CAPS?)\s*(?:C\s*)?\/\s*(\d+(?:\s*[Xx]\s*\d+)?)/)?.[1]
  const packageLabel = count ? `${count.replace(/\s/g, '')} ${/\bCAPS?\b/i.test(clean) ? 'cápsulas' : 'comprimidos'}` : ''
  return { title, subtitle: [product.substancia, packageLabel].filter(Boolean).join(' · ') }
}
