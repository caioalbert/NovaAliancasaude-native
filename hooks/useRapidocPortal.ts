import { useRef, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api/client';
import { getRapidocUrl } from '@/lib/api/rapidoc';

export function useRapidocPortal(token: string | null) {
  const { cadastro, cliente } = useAuth();
  const opening = useRef(false);
  const [openingFor, setOpeningFor] = useState<'queue' | 'schedule' | 'appointments' | null>(null);

  async function openPortal(action: NonNullable<typeof openingFor>) {
    if (opening.current) return;
    if (!token) {
      Alert.alert('Sessão expirada', 'Faça login novamente para acessar a telemedicina.');
      return;
    }

    const demo = cadastro?.demo === true;
    if (!cadastro || !cliente || (!demo && cliente.tipo !== 'titular' && cliente.tipo !== 'dependente')) {
      Alert.alert('Acesso à Rapidoc', 'Não foi possível confirmar sua conta. Entre novamente.');
      return;
    }

    opening.current = true;
    setOpeningFor(action);
    try {
      const { url } = await getRapidocUrl(token, demo ? 'sandbox' : 'live');
      await Linking.openURL(url);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        Alert.alert('Sessão expirada', 'Faça login novamente para acessar a telemedicina.');
        return;
      }
      if (demo) {
        Alert.alert('Ambiente de testes Rapidoc', 'O sandbox está indisponível. Nenhum atendimento real foi iniciado.');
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
