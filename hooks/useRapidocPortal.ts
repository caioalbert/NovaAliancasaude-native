import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { openRapidocConsultation } from '@/lib/rapidoc-browser';
import { ApiError } from '@/lib/api/client';
import { getRapidocUrl } from '@/lib/api/rapidoc';

export function useRapidocPortal(token: string | null) {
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
      const { url, sandbox } = await getRapidocUrl(token);
      if (sandbox && !(await new Promise<boolean>(resolve => {
        Alert.alert('Ambiente de testes da Rapidoc',
          'Não haverá consulta real nem cobrança. A Rapidoc não permite testes no ambiente real.',
          [
            { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
            { text: 'Continuar', onPress: () => resolve(true) },
          ], { cancelable: true, onDismiss: () => resolve(false) });
      }))) return;
      await openRapidocConsultation(url);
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
