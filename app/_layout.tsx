import 'react-native-reanimated';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { colors } from '@/constants/theme';

function RootLayoutNav() {
  const { token, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const onLogin = ['login', 'primeiro-acesso', 'recuperar-acesso'].includes(String(segments[0]));

    if (!token && !onLogin) {
      router.replace('/login');
    } else if (token && onLogin) {
      router.replace('/(tabs)');
    }
  }, [token, isLoading, segments, router]);

  if (isLoading) {
    return <LoadingSpinner variant="screen" />;
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.midnight },
          headerTintColor: colors.surface,
          headerTitleStyle: { fontWeight: '600' },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="telemedicina" options={{ title: 'Telemedicina' }} />
        <Stack.Screen name="consultas" options={{ title: 'Consultas' }} />
        <Stack.Screen name="telemedicina-demo" options={{ title: 'Telemedicina simulada' }} />
        <Stack.Screen name="farmacia-popular" options={{ title: 'Farmácia Popular' }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="primeiro-acesso" options={{ headerShown: false }} />
        <Stack.Screen name="recuperar-acesso" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ title: 'Início', headerShown: false }} />
        <Stack.Screen
          name="acionamento-funerario"
          options={{ title: 'Acionamento 24h', presentation: 'modal' }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RootLayoutNav />
    </AuthProvider>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const styles = StyleSheet.create({});
