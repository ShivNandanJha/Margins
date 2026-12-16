import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useShareIntent } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, Platform, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useData } from '../lib/store';
import { useTheme } from '../lib/theme';
import { setPending } from '../lib/pending';
import { Toast } from '../ui/kit';
import { useToast } from '../ui/toast';
import { syncWidgets } from '../widgets/task';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const data = useData();
  const t = useTheme();
  const scheme = useColorScheme();
  const path = usePathname();
  const message = useToast();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent({ resetOnBackground: false });

  useEffect(() => { if (data) SplashScreen.hideAsync(); }, [!!data]);

  // Keep widgets in step with the library.
  useEffect(() => {
    if (!data || Platform.OS !== 'android') return;
    const timer = setTimeout(() => syncWidgets().catch(() => {}), 400);
    return () => clearTimeout(timer);
  }, [data?.lines]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') syncWidgets().catch(() => {}); });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!data || !hasShareIntent) return;
    const image = shareIntent.files?.find((f) => f.mimeType.startsWith('image/'));
    setPending({ text: shareIntent.text ?? '', title: shareIntent.meta?.title ?? '', image: image?.path ?? null, at: Date.now() });
    resetShareIntent();
    router.push(image ? '/capture' : '/share');
  }, [!!data, hasShareIntent]);

  useEffect(() => {
    if (data && !data.settings.onboarded && path === '/' && !hasShareIntent) router.replace('/onboarding');
  }, [!!data, data?.settings.onboarded, path]);

  if (!data) return null;
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg }, animation: 'slide_from_right' }}>
          <Stack.Screen name="add" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="share" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="capture" options={{ animation: 'slide_from_bottom' }} />
        </Stack>
        <Toast text={message} />
      </View>
    </SafeAreaProvider>
  );
}
