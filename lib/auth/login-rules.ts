export const INVALID_LOGIN_MESSAGE = 'CPF ou senha inválido.';
export const COMPLETED_FIRST_ACCESS_MESSAGE = 'Usuário já teve o primeiro acesso.';
export const EXPIRED_SETUP_MESSAGE = 'Esta etapa expirou ou já foi concluída. Reinicie o primeiro acesso ou use Esqueceu a senha.';

export type AuthStage = 'login' | 'first-access' | 'password-setup' | 'recovery';
export type FirstAccessResult = { eligible: boolean; message?: string };

// Same check digits as WHITELABEL. Registration and eligibility are checked by the API.
export function isValidCpf(value: string): boolean {
  const cpf = value.replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1+$/.test(cpf)) return false;
  for (const length of [9, 10]) {
    let sum = 0;
    for (let index = 0; index < length; index++) sum += Number(cpf[index]) * (length + 1 - index);
    const digit = (sum * 10) % 11;
    if (Number(cpf[length]) !== (digit === 10 ? 0 : digit)) return false;
  }
  return true;
}

export function firstAccessError(result: FirstAccessResult): string | null {
  if (result.eligible) return null;
  // Supports the deployed API, including its earlier message for an unknown CPF.
  return result.message === COMPLETED_FIRST_ACCESS_MESSAGE ? result.message : INVALID_LOGIN_MESSAGE;
}

export function authErrorMessage(
  error: { status: number; message: string; url?: string } | null,
  stage: AuthStage,
): string {
  if (!error) return 'Erro ao conectar com o servidor. Verifique sua internet e tente novamente.';
  if (stage === 'password-setup' && error.status === 401) return EXPIRED_SETUP_MESSAGE;
  const checkingCredentials = stage === 'login' || stage === 'first-access';
  // Account activation, session loading, rate limits and outages have their own messages.
  if (checkingCredentials && [400, 401, 404, 422].includes(error.status)
    && !error.url?.endsWith('/api/cliente/me')) return INVALID_LOGIN_MESSAGE;
  return error.message;
}
