import { router } from 'expo-router';
import React from 'react';
import { Image, View } from 'react-native';
import { patchSettings } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Button, Glass, Screen, T } from '../ui/kit';

const STEPS = [
  ['Long-press your home screen', 'Then tap Widgets.'],
  ['Find Margins', 'Drag out Small, Medium or Large.'],
  ['Pick a theme and schedule', 'Sample lines are ready right away.'],
];

export default function Onboarding() {
  const t = useTheme();
  const done = async (next: '/' | '/add' | '/widgets') => {
    await patchSettings({ onboarded: true });
    router.replace('/');
    if (next !== '/') router.push(next);
  };
  return (
    <Screen>
      <Image source={require('../../assets/art/seated.jpg')} style={{ width: '100%', height: 280, borderRadius: 32 }} />
      <T v="quote" style={{ fontSize: 32, lineHeight: 38, marginVertical: 14 }}>Keep the lines that stay with you.</T>
      <Glass style={{ padding: 16, gap: 12, marginBottom: 16 }}>
        {STEPS.map(([title, sub], i) => (
          <View key={title} style={{ flexDirection: 'row', gap: 12 }}>
            <T v="head" style={{ color: t.accent }}>{i + 1}</T>
            <View style={{ flex: 1 }}><T v="head">{title}</T><T v="sub">{sub}</T></View>
          </View>
        ))}
      </Glass>
      <View style={{ gap: 10 }}>
        <Button title="Add your first line" onPress={() => done('/add')} />
        <Button kind="soft" title="Place a widget" onPress={() => done('/widgets')} />
        <Button kind="soft" title="Just look around" onPress={() => done('/')} />
      </View>
    </Screen>
  );
}
