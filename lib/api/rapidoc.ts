/**
 * Integração com a API Rapidoc Telemedicina via backend Nova Aliança Saúde.
 *
 * Fluxo quando o token da API está configurado:
 *  1. App chama GET /api/cliente/telemedicina/url (autenticado com o token do cliente)
 *  2. O backend do PWA resolve a URL do beneficiário via API TEMA da Rapidoc:
 *       GET /api/beneficiaries/{cpf}           → uuid do beneficiário
 *       GET /api/beneficiaries/{uuid}/request-appointment → url de acesso à fila
 *  3. App abre a URL retornada no browser (portal do paciente)
 *
 * Documentação Rapidoc TEMA: https://documenter.getpostman.com/view/17451655/U16onhqm
 * Sandbox API: https://sandbox.rapidoc.tech/tema/api
 * Prod    API: https://api.rapidoc.tech/tema/api
 *
 * NOTA: Enquanto o token sandbox/prod não está validado pela Rapidoc,
 * o endpoint retorna { url: null, warning: "..." } e o app exibe mensagem amigável.
 */
import { apiFetch } from '@/lib/api/client';

type TelemedicinaUrlResponse = {
  url: string | null
  demo?: boolean
  sandbox?: boolean
  warning?: string
  reason?: 'auth' | 'not_found' | 'api_error' | 'no_config'
}

export type RapidocError = {
  message: string
  reason?: TelemedicinaUrlResponse['reason']
}

/**
 * Obtém a URL de acesso do beneficiário à telemedicina via API do PWA.
 * Lança RapidocError com mensagem amigável e reason code em caso de falha.
 */
export async function getRapidocUrl(token: string): Promise<{ url: string; sandbox: boolean }> {
  const data = await apiFetch<TelemedicinaUrlResponse>(
    '/api/cliente/telemedicina/url?flow=auto',
    { token }
  )

  if (!data.url) {
    const err: RapidocError = {
      message: data.warning ?? 'Serviço de telemedicina temporariamente indisponível.',
      reason:  data.reason,
    }
    throw err
  }

  const url = httpsUrl(data.url);
  const sandbox = data.sandbox === true;
  const isSandboxOrigin = !!url && ['https://sandbox.rapidoc.tech', 'https://sandbox-consulta.rapidoc.tech'].includes(new URL(url).origin);
  if (!url || (sandbox && (data.demo !== true || !isSandboxOrigin))
    || (!sandbox && (data.demo === true || isSandboxOrigin))) {
    throw new Error('Não foi possível confirmar o ambiente da Rapidoc.');
  }
  return { url, sandbox };
}

type RapidocRecord = Record<string, unknown>;
type RapidocOverview = {
  referrals?: unknown;
  appointments?: unknown;
  specialties?: unknown;
  schedulingEnabled?: boolean;
};

const servicesPath = '/api/cliente/servicos-saude';
const closedStatuses = ['CANCELLED', 'CANCELED', 'FINISHED', 'COMPLETED', 'ATTENDED'];

function record(value: unknown): RapidocRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as RapidocRecord : {};
}

function stringAt(value: RapidocRecord, ...keys: string[]): string {
  for (const key of keys) {
    const field = value[key];
    if (typeof field === 'string' && field.trim()) return field.trim();
  }
  return '';
}

function records(value: unknown, keys: string[]): RapidocRecord[] {
  if (Array.isArray(value)) return value.map(record);
  const item = record(value);
  const container = [...keys, 'data', 'items', 'results', 'records'].find(key => item[key] !== undefined);
  if (container) return records(item[container], keys);
  return Object.keys(item).length ? [item] : [];
}

function httpsUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.toString();
  } catch {
    return undefined;
  }
}

export function consultationDateLabel(date: string): string {
  const isoDay = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return isoDay ? [isoDay[3], isoDay[2], isoDay[1]].join('/') : date;
}

function consultationRecord(item: RapidocRecord, kind: 'referral' | 'appointment') {
  const specialty = record(item.specialty);
  const professional = record(item.professional);
  const details = record(item.detail);
  const status = stringAt(item, 'status', 'state').toUpperCase();
  const date = stringAt(details, 'date') || stringAt(item, 'date', 'createdAt', 'created_at', 'issuedAt');
  const time = stringAt(details, 'from') || stringAt(item, 'from', 'time');
  return {
    id: stringAt(item, 'uuid', 'id', 'appointmentUuid', 'beneficiaryMedicalReferralUuid'),
    title: stringAt(item, 'title', 'name', 'description', 'type', 'specialtyName') ||
      stringAt(specialty, 'name') || (kind === 'referral' ? 'Encaminhamento' : 'Consulta agendada'),
    details: [stringAt(professional, 'name'), consultationDateLabel(date), time, status].filter(Boolean).join(' · '),
    url: httpsUrl(kind === 'referral' ? stringAt(item, 'urlPath') : stringAt(item, 'beneficiaryUrl', 'url')),
    specialtyId: stringAt(item, 'specialtyUuid') || stringAt(specialty, 'uuid', 'id'),
    available: kind === 'referral' ? status === 'PENDING' : !closedStatuses.includes(status),
  };
}

export type ConsultationRecord = ReturnType<typeof consultationRecord>;

export async function getConsultations(token: string, signal?: AbortSignal) {
  const { data, demo } = await apiFetch<{ data: RapidocOverview; demo?: boolean }>(`${servicesPath}?action=overview`, { token, signal });
  return {
    demo: demo === true,
    schedulingEnabled: data?.schedulingEnabled === true,
    referrals: records(data?.referrals, ['referrals', 'medicalReferrals']).map(item => consultationRecord(item, 'referral')),
    appointments: records(data?.appointments, ['appointments']).map(item => consultationRecord(item, 'appointment')),
    specialties: records(data?.specialties, ['specialties']).map(item => ({
      id: stringAt(item, 'uuid', 'id'),
      name: stringAt(item, 'name', 'description'),
    })).filter(item => item.id && item.name),
  };
}

export async function getConsultationSlots(token: string, specialtyUuid: string, dateInitial: string, dateFinal: string) {
  const query = new URLSearchParams({ action: 'availability', specialtyUuid, dateInitial, dateFinal });
  const { data } = await apiFetch<{ data: unknown }>(`${servicesPath}?${query}`, { token });
  return records(data, ['availability', 'availabilities', 'slots']).flatMap(item => {
    const detail = record(item.detail);
    const id = stringAt(item, 'availabilityUuid', 'uuid', 'id') || stringAt(detail, 'uuid');
    const date = stringAt(detail, 'date') || stringAt(item, 'date', 'day');
    const from = stringAt(detail, 'from') || stringAt(item, 'from', 'start', 'startTime');
    const to = stringAt(detail, 'to') || stringAt(item, 'to', 'end', 'endTime');
    return id && date ? [{ id, label: [consultationDateLabel(date), [from, to].filter(Boolean).join(' – ')].filter(Boolean).join(' · ') }] : [];
  });
}

export type ConsultationSlot = Awaited<ReturnType<typeof getConsultationSlots>>[number];

export async function bookConsultation(token: string, input: { availabilityUuid: string; specialtyUuid: string; referralUuid: string }) {
  await apiFetch(servicesPath, { token, method: 'POST', body: JSON.stringify(input) });
}

export async function cancelConsultation(token: string, uuid: string) {
  await apiFetch(`${servicesPath}?uuid=${encodeURIComponent(uuid)}`, { token, method: 'DELETE' });
}
