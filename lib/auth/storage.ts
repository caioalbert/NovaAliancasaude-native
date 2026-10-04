import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'nova_alianca_cliente_token';
const CLIENTE_KEY = 'nova_alianca_cliente_profile';

export type StoredCliente = {
  id: string;
  dependenteId?: string;
  tipo: 'titular' | 'dependente';
  nome: string;
  email: string;
};

export async function saveSession(token: string, cliente: StoredCliente): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(CLIENTE_KEY, JSON.stringify(cliente));
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function getStoredCliente(): Promise<StoredCliente | null> {
  const raw = await SecureStore.getItemAsync(CLIENTE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredCliente;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(CLIENTE_KEY);
}
