import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

const TOKEN_KEY = 'nova_alianca_cliente_token';
const CLIENTE_KEY = 'nova_alianca_cliente_profile';
const BIOMETRIC_KEY = 'nova_alianca_biometric_token';
const ENABLED_KEY = 'nova_alianca_biometric_enabled';
const biometricOptions: SecureStore.SecureStoreOptions = {
  requireAuthentication: true,
  keychainService: 'nova.alianca.biometric.session.v1',
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  authenticationPrompt: 'Desbloqueie sua conta Nova Aliança Saúde',
};
export type StoredCliente = { id: string; dependenteId?: string; tipo: 'titular' | 'dependente'; nome: string; email: string };
export async function biometricCapability(): Promise<string | null> {
  if (Platform.OS === 'web' || !SecureStore.canUseBiometricAuthentication()) return null;
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  return Platform.OS === 'ios' && types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION) ? 'Face ID' : 'Biometria';
}
export async function isBiometricEnabled(): Promise<boolean> {
  return Platform.OS !== 'web' && (await SecureStore.getItemAsync(ENABLED_KEY)) === 'true';
}
export async function saveSession(token: string, cliente: StoredCliente): Promise<void> {
  if (await isBiometricEnabled()) {
    await SecureStore.setItemAsync(BIOMETRIC_KEY, token, biometricOptions);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } else await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.setItemAsync(CLIENTE_KEY, JSON.stringify(cliente));
}
export async function getToken(): Promise<string | null> {
  // Startup cannot fall back to a token that bypasses the biometric gate.
  return await isBiometricEnabled() ? null : SecureStore.getItemAsync(TOKEN_KEY);
}
export async function getBiometricToken(): Promise<string | null> {
  if (!await isBiometricEnabled()) return null;
  return SecureStore.getItemAsync(BIOMETRIC_KEY, biometricOptions);
}
export async function enableBiometricSession(token: string): Promise<void> {
  if (!await biometricCapability()) throw new Error('Cadastre a biometria nas configurações do aparelho.');
  await SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions);
  try {
    await SecureStore.setItemAsync(BIOMETRIC_KEY, token, biometricOptions);
    // iOS does not prompt when creating a keychain item; prove access before opting in.
    if (Platform.OS === 'ios' && await SecureStore.getItemAsync(BIOMETRIC_KEY, biometricOptions) !== token) throw new Error('Biometria não confirmada.');
    await SecureStore.setItemAsync(ENABLED_KEY, 'true');
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (error) {
    await SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions);
    await SecureStore.deleteItemAsync(ENABLED_KEY);
    throw error;
  }
}
export async function disableBiometricSession(token: string): Promise<void> {
  // Called only from a validated, unlocked session.
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  await SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions);
  await SecureStore.deleteItemAsync(ENABLED_KEY);
}
export async function getStoredCliente(): Promise<StoredCliente | null> {
  const raw = await SecureStore.getItemAsync(CLIENTE_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as StoredCliente; } catch { return null; }
}
export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(BIOMETRIC_KEY, biometricOptions);
  await SecureStore.deleteItemAsync(ENABLED_KEY);
  await SecureStore.deleteItemAsync(CLIENTE_KEY);
}
