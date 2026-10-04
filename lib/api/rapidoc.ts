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
export async function getRapidocUrl(token: string): Promise<string> {
  const data = await apiFetch<TelemedicinaUrlResponse>(
    '/api/cliente/telemedicina/url',
    { token }
  )

  if (!data.url) {
    const err: RapidocError = {
      message: data.warning ?? 'Serviço de telemedicina temporariamente indisponível.',
      reason:  data.reason,
    }
    throw err
  }

  return data.url
}
