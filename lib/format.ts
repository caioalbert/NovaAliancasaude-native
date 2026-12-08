export function formatCpf(value: string): string {
  const numbers = value.replace(/\D/g, '').slice(0, 11);
  return numbers
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function cpfDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Quantidade de dígitos iniciais do CPF usados como senha no login. */
export const CPF_SENHA_LENGTH = 4;

export function formatCurrency(value: number | string | null | undefined): string {
  const amount = typeof value === 'number'
    ? value
    : typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim())
      ? Number(value)
      : NaN;
  return Number.isFinite(amount) ? amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—';
}

export function formatMonthlyFee(value: number | string | null | undefined): string {
  const amount = formatCurrency(value);
  return amount === '—' ? 'Não informada' : `${amount}/mês`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export function initials(name: string | null | undefined): string {
  if (typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function maskCpf(cpf: string | null | undefined): string {
  if (typeof cpf !== 'string' || !cpf.trim()) return 'CPF não informado';
  const d = cpf.replace(/\D/g, '');
  if (d.length < 11) return cpf;
  return `•••.${d.slice(3, 6)}.${d.slice(6, 9)}-••`;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDate(isoDate?: string | null): string {
  if (!isoDate) return '—';
  try {
    // Parse as local date to avoid UTC offset shifting the day
    const [y, mo, d] = isoDate.split('T')[0].split('-');
    return `${d}/${mo}/${y}`;
  } catch {
    return isoDate;
  }
}

export function formatPhone(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) {
    return d
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  }
  return d
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}
