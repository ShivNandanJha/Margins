import { Platform } from 'react-native';
import { getWidgetInfo, type WidgetInfo } from 'react-native-android-widget';
import { advance, matches } from '../lib/core';
import { update } from '../lib/store';
import { WIDGET_NAMES } from './render';
import { syncWidgets } from './task';

export async function placedWidgets(): Promise<WidgetInfo[]> {
  if (Platform.OS !== 'android') return [];
  try { return (await Promise.all(WIDGET_NAMES.map((n) => getWidgetInfo(n)))).flat(); }
  catch { return []; }
}

/** "Show on widget now": puts one line on every widget, whatever its filter. */
export async function showOnWidgets(lineId: string): Promise<number> {
  const widgets = await placedWidgets();
  if (!widgets.length) return 0;
  let shown = 0;
  await update((d) => {
    const line = d.lines.find((l) => l.id === lineId);
    if (!line) return d;
    return widgets.reduce((acc, w) => {
      const key = String(w.widgetId);
      const source = acc.widgets[key]?.config.source ?? { kind: 'all' as const };
      if (!matches(line, source)) return acc; // its filter excludes this line
      shown++;
      return advance(acc, key, { id: lineId });
    }, d);
  });
  await syncWidgets();
  return shown;
}
