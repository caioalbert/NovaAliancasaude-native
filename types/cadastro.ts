import { colors } from '@/constants/theme';

export type Dependente = {
  id: string;
  nome: string;
  relacao: string;
  cpf?: string;
  data_nascimento?: string;
  email?: string;
  telefone_celular?: string;
  sexo?: string;
};

export type Cadastro = {
  id: string;
  nome: string;
  email: string;
  cpf: string;
  telefone: string;
  endereco?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  status: string;
  tipo_plano: string;
  mensalidade_valor?: number | string | null;
  mensalidade_billing_type: string;
  adesao_pago_em: string | null;
  financeiro_status?: 'EM_DIA' | 'EM_ATRASO' | 'ADESAO_NAO_CONCLUIDA' | string | null;
  created_at: string;
  dependentes: Dependente[];
  demo?: boolean;
};

export type ClienteSession = {
  id: string;
  nome: string;
  email: string;
};

export type Payment = {
  id: string;
  status?: string;
  value?: number;
  dueDate?: string;
  description?: string;
  billingType?: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  paymentDate?: string;
  clientPaymentDate?: string;
  demo?: boolean;
};

export type Plano = {
  codigo: string;
  nome: string;
  permite_dependentes: boolean;
  min_dependentes: number;
  max_dependentes: number | null;
};

export const PAYMENT_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  PENDING:   { label: 'Pendente',     color: colors.warning, bg: colors.warningBg },
  RECEIVED:  { label: 'Pago',         color: colors.success, bg: colors.successBg },
  CONFIRMED: { label: 'Pago',         color: colors.success, bg: colors.successBg },
  OVERDUE:   { label: 'Vencido',      color: colors.danger, bg: colors.dangerBg },
  REFUNDED:  { label: 'Reembolsado',  color: colors.textMuted, bg: colors.neutralBg },
};

export const BILLING_TYPE: Record<string, string> = {
  PIX:         'PIX',
  BOLETO:      'BolePIX',
  CREDIT_CARD: 'Cartão de Crédito',
};

export const RELACOES = ['Cônjuge', 'Filho(a)', 'Pai/Mãe', 'Irmão(ã)', 'Outro'] as const;
export const SEXOS    = ['Masculino', 'Feminino'] as const;
