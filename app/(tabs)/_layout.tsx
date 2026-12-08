import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';

type TabIcon = keyof typeof Ionicons.glyphMap;

function TabBarIcon({ name, color }: { name: TabIcon; color: ColorValue }) {
  return <Ionicons size={24} name={name} color={typeof color === 'number' ? colors.textMuted : color ?? colors.textMuted} style={{ marginBottom: -2 }} />;
}

export default function TabLayout() {
  const { isDependente } = useAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.surface,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.midnight,
          borderTopColor: colors.border,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
        }}
      />

      <Tabs.Screen
        name="pagamentos"
        options={{
          title: 'Financeiro',
          href: isDependente ? null : '/pagamentos',
          tabBarIcon: ({ color }) => <TabBarIcon name="card" color={color} />,
        }}
      />
      <Tabs.Screen
        name="dependentes"
        options={{
          title: 'Dependentes',
          href: isDependente ? null : '/dependentes',
          tabBarIcon: ({ color }) => <TabBarIcon name="people" color={color} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Minha conta',
          tabBarIcon: ({ color }) => <TabBarIcon name="person" color={color} />,
        }}
      />
      <Tabs.Screen
        name="saude"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen name="telemedicina" options={{ href: null }} />
      <Tabs.Screen name="funeraria" options={{ href: null }} />
    </Tabs>
    </SafeAreaView>
  );
}
