import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp, useData } from '../../state/AppContext';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Reels', icon: 'play-circle-outline', iconActive: 'play-circle' },
  { name: 'home', title: 'Home', icon: 'home-outline', iconActive: 'home' },
  { name: 'library', title: 'Library', icon: 'library-outline', iconActive: 'library' },
  { name: 'practice', title: 'Practice', icon: 'barbell-outline', iconActive: 'barbell' },
  { name: 'you', title: 'You', icon: 'person-circle-outline', iconActive: 'person-circle' },
];

export default function TabsLayout() {
  const { colors } = useApp();
  const { data: due } = useData((r) => r.dueCount());
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            ...(t.name === 'index'
              ? { tabBarStyle: { backgroundColor: '#0A1220', borderTopColor: '#0A1220' }, tabBarActiveTintColor: '#FFFFFF', tabBarInactiveTintColor: 'rgba(255,255,255,0.55)' }
              : {}),
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? t.iconActive : t.icon} color={color as string} size={size} />
            ),
            tabBarBadge: t.name === 'practice' && due ? due : undefined,
            tabBarAccessibilityLabel: t.name === 'practice' && due ? `Practice, ${due} reviews due` : t.title,
          }}
        />
      ))}
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}
