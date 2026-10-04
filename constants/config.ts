/**
 * URL base da API Next.js (mesma do PWA).
 * Produção: https://novaaliancasaude.com.br
 * Local (celular na mesma rede): http://SEU_IP:3000
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ||
  'https://novaaliancasaude.com.br';

export const PRIVACY_POLICY_URL = 'https://novaaliancasaude.com.br/privacidade';
export const ACCOUNT_DELETION_URL = 'https://novaaliancasaude.com.br/exclusao-de-conta';
export const SUPPORT_EMAIL = 'suporte@novaaliancasaude.com.br';
