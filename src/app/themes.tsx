import React, { useState } from 'react';
import { View } from 'react-native';
import { defaultConfig, type ThemeId } from '../lib/core';
import { update, useData } from '../lib/store';
import { useTheme } from '../lib/theme';
import { Button, Glass, Press, Screen, T } from '../ui/kit';
import { toast } from '../ui/toast';
import { placedWidgets } from '../widgets/placed';
import { THEMES } from '../widgets/render';
import { syncWidgets } from '../widgets/task';
import { Preview } from '../widgets/WidgetSettings';

export default function Themes() {
  const data = useData()!;
  const t = useTheme();
  const [chosen, setChosen] = useState<ThemeId>(Object.values(data.widgets)[0]?.config.theme ?? 'editorial');

  async function apply() {
    const widgets = await placedWidgets();
    if (!widgets.length) return toast('Add a widget first');
    await update((d) => {
      const next = { ...d.widgets };
      for (const w of widgets) {
        const key = String(w.widgetId);
        const state = next[key] ?? { config: defaultConfig(d.settings), currentId: null, changedAt: 0, seen: [] };
        next[key] = { ...state, config: { ...state.config, theme: chosen } };
      }
      return { ...d, widgets: next };
    });
    await syncWidgets();
    toast('Theme applied');
  }

  return (
    <Screen title="Themes" back footer={<Button title="Apply to my widgets" onPress={apply} />}>
      <View style={{ gap: 12 }}>
        {THEMES.map((theme) => (
          <Press key={theme.id} label={theme.name} onPress={() => setChosen(theme.id)}>
            <Glass style={[{ padding: 12, gap: 10, alignItems: 'center' }, chosen === theme.id && { borderColor: t.accent, borderWidth: 2 }]}>
              <View pointerEvents="none"><Preview config={{ ...defaultConfig(), theme: theme.id }} size="Medium" text="Well begun is half done." /></View>
              <View style={{ alignSelf: 'stretch' }}><T v="head">{theme.name}</T><T v="sub">{theme.hint}</T></View>
            </Glass>
          </Press>
        ))}
      </View>
    </Screen>
  );
}
