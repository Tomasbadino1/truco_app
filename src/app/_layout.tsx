import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Colors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: Colors.background },
          tabBarActiveTintColor: Colors.gold,
          tabBarInactiveTintColor: Colors.textSecondary,
          tabBarStyle: {
            backgroundColor: Colors.header,
            borderTopColor: Colors.goldDim,
            borderTopWidth: 1,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '700',
          },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Anotador' }} />
        <Tabs.Screen name="game" options={{ title: 'Jugar vs Bot' }} />
        <Tabs.Screen name="explore" options={{ href: null }} />
      </Tabs>
    </>
  );
}
