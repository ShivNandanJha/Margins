import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import type { WidgetConfigurationScreenProps } from 'react-native-android-widget';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { advance } from '../lib/core';
import { update, useData } from '../lib/store';
import { Button, Screen } from '../ui/kit';
import { WidgetSettings } from './WidgetSettings';
import { draw } from './task';
import type { WidgetSize } from './render';

/** Opens when a widget is added or reconfigured from the home screen. */
export function ConfigScreen({ widgetInfo, renderWidget, setResult }: WidgetConfigurationScreenProps) {
  const data = useData();
  const key = String(widgetInfo.widgetId);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (done) return;
    update((d) => (d.widgets[key]?.currentId ? d : advance(d, key))).then((d) => renderWidget(draw(d, widgetInfo)));
  }, [data?.widgets[key]?.config]);
  return (
    <SafeAreaProvider>
      {data ? (
        <Screen title="Set up widget" footer={<Button title="Done" onPress={async () => { setDone(true); renderWidget(draw(await update((d) => d), widgetInfo)); setResult('ok'); }} />}>
          <WidgetSettings data={data} widgetKey={key} size={widgetInfo.widgetName as WidgetSize} />
        </Screen>
      ) : <View />}
    </SafeAreaProvider>
  );
}
