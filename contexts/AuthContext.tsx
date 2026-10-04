import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, ApiError } from '@/lib/api/client';
import { clearSession, getStoredCliente, getToken, saveSession, type StoredCliente } from '@/lib/auth/storage';
import type { Cadastro } from '@/types/cadastro';
import { requestLocationPermissionAfterLogin } from '@/lib/location/permissions';

type LoginParams = {
  cpf: string;
  password: string;
};

type AuthContextValue = {
  token: string | null;
  cliente: StoredCliente | null;
  cadastro: Cadastro | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isDependente: boolean;
  pendingPasswordSetup: boolean;
  requestInitialPassword: (params: { cpf: string }) => Promise<{ message: string }>;
  login: (params: LoginParams) => Promise<void>;
  setPersonalPassword: (password: string, confirmation: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshCadastro: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const [cliente, setCliente] = useState<StoredCliente | null>(null);
  const [cadastro, setCadastro] = useState<Cadastro | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isDependente = cliente?.tipo === 'dependente';

  const refreshCadastro = useCallback(async () => {
    const activeToken = await getToken();
    if (!activeToken) {
      setCadastro(null);
      return;
    }

    setIsRefreshing(true);
    try {
      const data = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', {
        token: activeToken,
      });
      setCadastro(data.cadastro);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearSession();
        setToken(null);
        setCliente(null);
        setCadastro(null);
      }
      throw error;
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const storedToken = await getToken();
        const storedCliente = await getStoredCliente();
        if (!storedToken || !storedCliente) {
          return;
        }
        setToken(storedToken);
        setCliente(storedCliente);
        const data = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', {
          token: storedToken,
        });
        setCadastro(data.cadastro);
      } catch (error) {
        // A timeout or provider outage must not erase a valid saved session.
        if (error instanceof ApiError && error.status === 401) {
          await clearSession();
          setToken(null);
          setCliente(null);
          setCadastro(null);
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  type LoginResult = { token?: string; cliente?: StoredCliente; nextPath?: string; requiresPasswordChange?: boolean; setupToken?: string };
  const requestInitialPassword = useCallback(async ({ cpf }: { cpf: string }) =>
    apiFetch<{ message: string }>('/api/cliente/login', { method: 'POST', body: JSON.stringify({ action: 'request', cpf }) }), []);

  const finalizeLogin = useCallback(async (data: LoginResult) => {
    if (!data.token || !data.cliente) {
      if (data.nextPath === '/cadastro/status') {
        throw new ApiError('Seu cadastro ainda não está ativo. Acesse o site Nova Aliança Saúde para acompanhar a ativação.', 403);
      }
      throw new ApiError('Não foi possível iniciar uma sessão válida. Tente novamente.', 502);
    }

    // Só apresenta uma sessão autenticada depois de carregar o cadastro.
    // Uma falha em /me não pode deixar um token parcial persistido.
    try {
      const me = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', {
        token: data.token,
      });
      if (!me.cadastro) {
        throw new ApiError('Cadastro não retornado pela API.', 502);
      }
      await saveSession(data.token, data.cliente);
      setCadastro(me.cadastro);
      setCliente(data.cliente);
      setToken(data.token);
    } catch (error) {
      await clearSession();
      setToken(null);
      setCliente(null);
      setCadastro(null);
      throw error;
    }

    // Location is optional and must never invalidate a completed login.
    void requestLocationPermissionAfterLogin();
  }, []);

  const login = useCallback(async ({ cpf, password }: LoginParams) => {
    const data = await apiFetch<LoginResult>('/api/cliente/login', {
      method: 'POST', body: JSON.stringify({ cpf: cpf.replace(/\D/g, ''), action: 'password', password }),
    });
    if (data.requiresPasswordChange && data.setupToken) {
      // The restricted token stays only in memory; it cannot open the customer area.
      setSetupToken(data.setupToken);
      return;
    }
    await finalizeLogin(data);
  }, [finalizeLogin]);

  const setPersonalPassword = useCallback(async (password: string, confirmation: string) => {
    if (!setupToken) throw new ApiError('Solicite uma nova senha temporária para continuar.', 401);
    let data: LoginResult;
    try {
      data = await apiFetch<LoginResult>('/api/cliente/password', {
        method: 'POST', token: setupToken, body: JSON.stringify({ password, confirmation }),
      });
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) setSetupToken(null);
      throw error;
    }
    setSetupToken(null);
    await finalizeLogin(data);
  }, [setupToken, finalizeLogin]);

  const logout = useCallback(async () => {
    try {
      if (token) {
        await apiFetch('/api/cliente/logout', { method: 'POST', token });
      }
    } catch {
      // ignora falha de rede no logout
    }
    await clearSession();
    setToken(null);
    setCliente(null);
    setCadastro(null);
    setSetupToken(null);
  }, [token]);

  const value = useMemo(
    () => ({
      token,
      cliente,
      cadastro,
      isLoading,
      isRefreshing,
      isDependente,
      login,
      pendingPasswordSetup: Boolean(setupToken),
      requestInitialPassword,
      setPersonalPassword,
      logout,
      refreshCadastro,
    }),
    [token, setupToken, cliente, cadastro, isLoading, isRefreshing, isDependente, login, requestInitialPassword, setPersonalPassword, logout, refreshCadastro]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
