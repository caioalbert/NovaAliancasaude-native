import { Redirect } from 'expo-router';

export default function ConsultaScreen() {
  return <Redirect href={{ pathname: '/consultas', params: { tab: 'appointments' } }} />;
}
