import { useRef, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { openBrowserAsync } from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { ApiError } from '@/lib/api/client';
import { getRapidocUrl } from '@/lib/api/rapidoc';

export function useRapidocPortal(token: string | null) {
  const router = useRouter();
  const opening = useRef(false);
  const [openingFor, setOpeningFor] = useState<'queue' | 'schedule' | 'appointments' | null>(null);

  async function openPortal(action: NonNullable<typeof openingFor>) {
    if (opening.current) return;
    if (!token) {
      Alert.alert('Sessão expirada', 'Faça login novamente para acessar a telemedicina.');
      return;
    }

    opening.current = true;
    setOpeningFor(action);
    try {
      const { url, demo } = await getRapidocUrl(token);
      if (demo) {
        router.push('/telemedicina-demo');
      } else if (Platform.OS === 'ios') {
        const portal = new URL(url);
        if (portal.protocol !== 'https:' || portal.username || portal.password) {
          throw new Error('Não foi possível abrir o portal seguro da Rapidoc.');
        }
        try {
          await openBrowserAsync(url, { dismissButtonStyle: 'close' });
        } catch {
          // The provider URL can include a short-lived credential; do not expose it in an alert.
          throw new Error('Não foi possível abrir a janela da Rapidoc. Tente novamente em instantes.');
        }
      } else {
        await Linking.openURL(url);
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        Alert.alert('Sessão expirada', 'Faça login novamente para acessar a telemedicina.');
        return;
      }
      const failure = error as { message?: unknown; reason?: string } | null;
      const message = failure?.reason === 'not_found'
        ? 'Seu CPF ainda não está cadastrado na Rapidoc. Entre em contato com o suporte da Nova Aliança Saúde.'
        : typeof failure?.message === 'string' && !(error instanceof ApiError && error.status >= 500)
          ? failure.message
          : 'Não foi possível abrir a Rapidoc. Tente novamente em instantes.';
      Alert.alert('Acesso à Rapidoc', message, [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Tentar novamente', onPress: () => void openPortal(action) },
      ]);
    } finally {
      opening.current = false;
      setOpeningFor(null);
    }
  }

  return { openingFor, openPortal };
}
