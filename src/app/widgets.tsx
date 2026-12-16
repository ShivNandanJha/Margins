import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { AppState, View } from 'react-native';
import { requestPinWidget, type WidgetInfo } from 'react-native-android-widget';
import { defaultConfig, sourceLabel } from '../lib/core';
import { useData } from '../lib/store';
import { Button, Group, Row, Screen, T } from '../ui/kit';
import { toast } from '../ui/toast';
import { placedWidgets } from '../widgets/placed';
import { THEMES, WIDGET_NAMES } from '../widgets/render';

export default function Widgets() {
  const data = useData()!;
  const [widgets, setWidgets] = useState<WidgetInfo[]>([]);
  useFocusEffect(useCallback(() => {
    const read = () => placedWidgets().then(setWidgets);
    read();
    const sub = AppState.addEventListener('change', read);
    return () => sub.remove();
  }, []));
  return (
    <Screen title="Widgets" back>
      {widgets.length === 0 ? <T v="sub">No widgets on your home screen yet. Add one below, or long-press the home screen → Widgets → Margins.</T> : (
        <Group title="On your home screen">
          {widgets.map((w) => {
            const c = data.widgets[String(w.widgetId)]?.config ?? defaultConfig(data.settings);
            return <Row key={w.widgetId} label={`${w.widgetName} · ${sourceLabel(c.source)}`} value={THEMES.find((x) => x.id === c.theme)?.name} onPress={() => router.push({ pathname: '/widget/[id]', params: { id: String(w.widgetId), size: w.widgetName } })} />;
          })}
        </Group>
      )}
      <View style={{ gap: 10, marginTop: 20 }}>
        {WIDGET_NAMES.map((name) => (
          <Button key={name} kind="soft" icon="plus" title={`Add ${name.toLowerCase()} widget`} onPress={async () => {
            try { if (!(await requestPinWidget({ widgetName: name }))) toast('Use long-press → Widgets instead'); }
            catch { toast('Use long-press → Widgets instead'); }
          }} />
        ))}
        <Button title="Themes" onPress={() => router.push('/themes')} />
      </View>
    </Screen>
  );
}
