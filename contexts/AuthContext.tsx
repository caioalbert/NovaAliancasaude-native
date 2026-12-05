import { AppState } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, ApiError } from '@/lib/api/client';
import { clearSession, getStoredCliente, getToken, getBiometricToken, biometricCapability, isBiometricEnabled, enableBiometricSession, disableBiometricSession, saveSession, type StoredCliente } from '@/lib/auth/storage';
import type { Cadastro } from '@/types/cadastro';
import { requestLocationPermissionAfterLogin } from '@/lib/location/permissions';
import { EXPIRED_SETUP_MESSAGE, type FirstAccessResult } from '@/lib/auth/login-rules';

type LoginParams = {
  cpf: string;
  password: string;
  firstAccess?: boolean;
};

type AuthContextValue = {
  token: string | null;
  cliente: StoredCliente | null;
  cadastro: Cadastro | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isDependente: boolean;
  pendingPasswordSetup: boolean;
  requestPasswordRecovery: (cpf: string) => Promise<{ emailHint?: string; retryAfter?: number }>;
  verifyPasswordRecovery: (cpf: string, code: string) => Promise<void>;
  login: (params: LoginParams) => Promise<void>;
  setPersonalPassword: (password: string, confirmation: string) => Promise<void>;
  checkFirstAccess: (cpf: string) => Promise<FirstAccessResult>;
  cancelPasswordSetup: () => void;
  biometricLabel: string | null;
  biometricEnabled: boolean;
  unlockWithBiometrics: () => Promise<void>;
  setBiometrics: (enabled: boolean) => Promise<void>;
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
  const [biometricLabel, setBiometricLabel] = useState<string | null>(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const authEpoch = useRef(0);
  const changingBiometrics = useRef(false);
  const isDependente = cliente?.tipo === 'dependente';

  const refreshCadastro = useCallback(async () => {
    const activeToken = token;
    const epoch = authEpoch.current;
    if (!activeToken) {
      setCadastro(null);
      return;
    }

    setIsRefreshing(true);
    try {
      const data = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', {
        token: activeToken,
      });
      if (epoch === authEpoch.current) setCadastro(data.cadastro);
    } catch (error) {
      if (epoch === authEpoch.current && error instanceof ApiError && error.status === 401) {
        await clearSession();
        setToken(null);
        setCliente(null);
        setCadastro(null);
      }
      throw error;
    } finally {
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    (async () => {
      try {
        setBiometricLabel(await biometricCapability());
        setBiometricEnabled(await isBiometricEnabled());
        const storedToken = await getToken();
        const storedCliente = await getStoredCliente();
        if (!storedToken || !storedCliente) {
          return;
        }
        const data = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', {
          token: storedToken,
        });
        if (data.cadastro) { setToken(storedToken); setCliente(storedCliente); setCadastro(data.cadastro); }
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
  const requestPasswordRecovery = useCallback((cpf: string) =>
    apiFetch<{ emailHint?: string; retryAfter?: number }>('/api/cliente/recuperar-acesso', {
      method: 'POST', body: JSON.stringify({ action: 'request', cpf }),
    }), []);

  const verifyPasswordRecovery = useCallback(async (cpf: string, code: string) => {
    const epoch = authEpoch.current;
    const data = await apiFetch<{ setupToken?: string }>('/api/cliente/recuperar-acesso', {
      method: 'POST', body: JSON.stringify({ action: 'verify', cpf, token: code }),
    });
    if (epoch !== authEpoch.current) return;
    if (!data.setupToken) throw new ApiError('Não foi possível validar o código. Tente novamente.', 502);
    setSetupToken(data.setupToken);
  }, []);

  const cancelPasswordSetup = useCallback(() => {
    // Discard late login responses when the user leaves or restarts an access screen.
    authEpoch.current++;
    setSetupToken(null);
  }, []);

  const finalizeLogin = useCallback(async (data: LoginResult, epoch: number) => {
    if (epoch !== authEpoch.current) return;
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
      if (epoch !== authEpoch.current) return;
      await saveSession(data.token, data.cliente);
      if (epoch !== authEpoch.current) { await clearSession(); return; }
      setCadastro(me.cadastro);
      setCliente(data.cliente);
      setToken(data.token);
    } catch (error) {
      if (epoch !== authEpoch.current) throw error;
      await clearSession();
      setBiometricEnabled(false);
      setToken(null);
      setCliente(null);
      setCadastro(null);
      throw error;
    }

    // Location is optional and must never invalidate a completed login.
    void requestLocationPermissionAfterLogin();
  }, []);

  const login = useCallback(async ({ cpf, password, firstAccess }: LoginParams) => {
    const epoch = authEpoch.current;
    const data = await apiFetch<LoginResult>('/api/cliente/login', {
      method: 'POST', body: JSON.stringify({ cpf: cpf.replace(/\D/g, ''), action: firstAccess ? 'first-password' : 'password', password }),
    });
    if (epoch !== authEpoch.current) return;
    if (data.requiresPasswordChange) {
      if (!data.setupToken) throw new ApiError('Não foi possível iniciar a criação de senha. Tente novamente.', 502);
      // The restricted token stays only in memory; it cannot open the customer area.
      setSetupToken(data.setupToken);
      return;
    }
    if (firstAccess) throw new ApiError('Não foi possível iniciar o primeiro acesso. Tente novamente.', 502);
    await finalizeLogin(data, epoch);
  }, [finalizeLogin]);

  const setPersonalPassword = useCallback(async (password: string, confirmation: string) => {
    if (!setupToken) throw new ApiError(EXPIRED_SETUP_MESSAGE, 401);
    const epoch = authEpoch.current;
    let data: LoginResult;
    try {
      data = await apiFetch<LoginResult>('/api/cliente/password', {
        method: 'POST', token: setupToken, body: JSON.stringify({ password, confirmation }),
      });
    } catch (error) {
      if (epoch === authEpoch.current && error instanceof ApiError && (error.status === 401 || error.status === 403)) setSetupToken(null);
      throw error;
    }
    if (epoch !== authEpoch.current) return;
    setSetupToken(null);
    await finalizeLogin(data, epoch);
  }, [setupToken, finalizeLogin]);

  const checkFirstAccess = useCallback(async (cpf: string) => {
    const result = await apiFetch<FirstAccessResult>('/api/cliente/primeiro-acesso', {
      method: 'POST', body: JSON.stringify({ cpf: cpf.replace(/\D/g, '') }),
    });
    if (!result || typeof result.eligible !== 'boolean') {
      throw new ApiError('Não foi possível verificar seu cadastro. Tente novamente.', 502);
    }
    return result;
  }, []);
  const unlockWithBiometrics = useCallback(async () => {
    const epoch = authEpoch.current;
    const savedToken = await getBiometricToken();
    const savedCliente = await getStoredCliente();
    if (!savedToken || !savedCliente) { await clearSession(); setBiometricEnabled(false); throw new Error('Entre com CPF e senha para habilitar a biometria novamente.'); }
    try {
      const data = await apiFetch<{ cadastro: Cadastro }>('/api/cliente/me', { token: savedToken });
      if (!data.cadastro) throw new Error('Não foi possível verificar sua conta.');
      if (epoch !== authEpoch.current) return;
      setCadastro(data.cadastro); setCliente(savedCliente); setToken(savedToken);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { await clearSession(); setBiometricEnabled(false); throw new Error('Sua sessão expirou. Entre com CPF e senha.'); }
      throw error;
    }
  }, []);
  const setBiometrics = useCallback(async (enabled: boolean) => {
    if (!token || setupToken) throw new Error('Entre com sua senha pessoal antes de habilitar a biometria.');
    if (changingBiometrics.current) return;
    changingBiometrics.current = true;
    const epoch = authEpoch.current;
    try {
      if (enabled) await enableBiometricSession(token); else await disableBiometricSession(token);
      if (epoch !== authEpoch.current) { await clearSession(); return; }
      setBiometricEnabled(enabled);
      if (enabled && AppState.currentState === 'background') { authEpoch.current++; setToken(null); setCliente(null); setCadastro(null); }
    } finally { changingBiometrics.current = false; }
  }, [token, setupToken]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background' && biometricEnabled) { authEpoch.current++; setToken(null); setCliente(null); setCadastro(null); }
    });
    return () => subscription.remove();
  }, [biometricEnabled]);
  const logout = useCallback(async () => {
    authEpoch.current++;
    try {
      if (token) {
        await apiFetch('/api/cliente/logout', { method: 'POST', token });
      }
    } catch {
      // ignora falha de rede no logout
    }
    await clearSession();
    setBiometricEnabled(false);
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
      checkFirstAccess, biometricLabel, biometricEnabled, unlockWithBiometrics, setBiometrics,
      requestPasswordRecovery,
      verifyPasswordRecovery,
      cancelPasswordSetup,
      setPersonalPassword,
      logout,
      refreshCadastro,
    }),
    [token, setupToken, cliente, cadastro, isLoading, isRefreshing, isDependente, login, requestPasswordRecovery, verifyPasswordRecovery, cancelPasswordSetup, setPersonalPassword, logout, refreshCadastro, checkFirstAccess, biometricLabel, biometricEnabled, unlockWithBiometrics, setBiometrics]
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
