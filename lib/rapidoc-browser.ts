import { openBrowserAsync } from 'expo-web-browser';

export async function openRapidocConsultation(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
    const result = await openBrowserAsync(url.href, { dismissButtonStyle: 'close' });
    if (result.type === 'locked') throw new Error();
  } catch {
    // A URL da sala pode conter uma credencial temporária.
    throw new Error('Não foi possível abrir a janela da Rapidoc. Tente novamente.');
  }
}
