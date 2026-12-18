import React, { Suspense } from 'react';
import { Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../state/AppContext';
import { migrate } from '../db/migrations';
import { expoDriver } from '../db/expoDriver';

function Navigator() {
  const { colors, isDark } = useApp();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
          headerBackTitle: 'Back',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[id]" options={{ title: '' }} />
        <Stack.Screen name="subject/[id]" options={{ title: '' }} />
        <Stack.Screen name="quiz" options={{ title: 'Practice', gestureEnabled: false }} />
        <Stack.Screen name="gym" options={{ title: 'Brain Gym' }} />
        <Stack.Screen name="bookmarks" options={{ title: 'Saved topics' }} />
        <Stack.Screen name="about" options={{ title: 'About & sources' }} />
        <Stack.Screen name="quest" options={{ title: 'Kai\'s quest' }} />
        <Stack.Screen name="exam" options={{ title: 'Exam Hall' }} />
        <Stack.Screen name="brain-gym" options={{ title: 'Brain Gym' }} />
        <Stack.Screen name="memory" options={{ title: 'Memory Grid' }} />
        <Stack.Screen name="patterns" options={{ title: 'Pattern Spotter' }} />
        <Stack.Screen name="shortcuts" options={{ title: 'Shortcut Lab' }} />
        <Stack.Screen name="lab/index" options={{ title: "Kai's Lab" }} />
        <Stack.Screen name="lab/[id]" options={{ title: "Kai's Lab" }} />
        <Stack.Screen name="explore/[title]" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

function Splash() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F1B2D' }}>
      <Text style={{ color: '#E8ECEF', fontSize: 22, fontWeight: '700' }}>Spark</Text>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Suspense fallback={<Splash />}>
        <SQLiteProvider databaseName="spark.db" onInit={(db) => migrate(expoDriver(db)).then(() => undefined)} useSuspense>
          <AppProvider>
            <Navigator />
          </AppProvider>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}

export { ErrorBoundary } from 'expo-router';
