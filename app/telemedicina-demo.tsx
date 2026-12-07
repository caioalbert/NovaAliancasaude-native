import { Redirect } from 'expo-router';

// A sessão volta a passar pela validação de ambiente antes de abrir a Rapidoc.
export default function TelemedicinaDemo() {
  return <Redirect href="/telemedicina" />;
}
