/** Apenas para a branch de teste no Expo Go. Não usar para publicar. */
const raw = process.env.EXPO_PUBLIC_API_URL?.trim() || '';

function localApiUrl(input: string) {
  try {
    const url = new URL(input);
    const privateIp = /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)\d+\.\d+(?:\.\d+)?$/.test(url.hostname);
    if (privateIp && ['http:', 'https:'].includes(url.protocol) &&
        url.pathname === '/' && !url.search && !url.hash && !url.username && !url.password) return url.origin;
  } catch {}
  throw new Error('Expo Go de teste: configure EXPO_PUBLIC_API_URL com o IP local do PC. Não use produção.');
}

export const API_BASE_URL = localApiUrl(raw);

export const PRIVACY_POLICY_URL = 'https://novaaliancasaude.com.br/privacidade';
export const ACCOUNT_DELETION_URL = 'https://novaaliancasaude.com.br/exclusao-de-conta';
export const SUPPORT_EMAIL = 'suporte@novaaliancasaude.com.br';
