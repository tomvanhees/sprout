import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { usePlantStore } from '@/store/usePlantStore';
import { colors } from '@/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  const hydrate = usePlantStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
    // Re-hydrate (and reschedule reminders) when returning to the foreground.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') hydrate();
    });
    return () => sub.remove();
  }, [hydrate]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="plant/new" options={{ presentation: 'modal', title: 'Add plant' }} />
          <Stack.Screen name="plant/[id]" options={{ title: '' }} />
          <Stack.Screen name="plant/complete" options={{ presentation: 'modal', title: 'Log care' }} />
          <Stack.Screen name="plant/repot" options={{ presentation: 'modal', title: 'Repot' }} />
          <Stack.Screen name="plant/note" options={{ presentation: 'modal', title: 'Add note' }} />
          <Stack.Screen name="room/new" options={{ presentation: 'modal', title: 'Add room' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
