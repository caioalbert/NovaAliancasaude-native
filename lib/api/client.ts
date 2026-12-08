import { API_BASE_URL } from '@/constants/config';

export class ApiError extends Error {
  status: number;
  url: string;

  constructor(message: string, status: number, url = '') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.url = url;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const method = (options.method || 'GET').toUpperCase();
  const allowed = (method === 'POST' && path === '/api/cliente/login')
    || (method === 'GET' && (path === '/api/cliente/me' || path === '/api/cliente/telemedicina/url?flow=sandbox'));
  if (!allowed) throw new ApiError('Este teste do Expo Go permite apenas login e telemedicina de homologação.', 403);

  const controller = new AbortController();
  let timedOut = false;
  const abortFromCaller = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) abortFromCaller();
  else options.signal?.addEventListener('abort', abortFromCaller, { once: true });
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 30000);

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    if (response.status === 204) return undefined as T;
    let data: unknown;
    try { data = await response.json(); }
    catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ApiError('O serviço retornou uma resposta inválida. Tente novamente.', response.ok ? 502 : response.status, url);
    }

    if (!response.ok) {
      const serverMsg = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string' ? data.error : '';
      throw new ApiError(serverMsg || 'Não foi possível concluir a solicitação. Tente novamente.', response.status, url);
    }
    return data as T;
  } catch (error) {
    if (timedOut) throw new ApiError('A conexão demorou mais que o esperado. Tente novamente.', 408, url);
    throw error;
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abortFromCaller);
  }
}
