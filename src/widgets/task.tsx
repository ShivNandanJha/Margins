import type { WidgetInfo, WidgetTaskHandlerProps } from 'react-native-android-widget';
import { requestWidgetUpdate } from 'react-native-android-widget';
import { advance, defaultConfig, isDue, matches, type Data } from '../lib/core';
import { load, toggleFavourite, update } from '../lib/store';
import { representation, WIDGET_NAMES, type WidgetSize } from './render';

/** Makes sure a widget has a valid current line, moving on if its schedule says so. */
function refresh(data: Data, key: string, force = false): Data {
  const w = data.widgets[key];
  const line = w && data.lines.find((l) => l.id === w.currentId);
  return force || !w || !line || !matches(line, w.config.source) || isDue(w) ? advance(data, key) : data;
}

export function draw(data: Data, info: WidgetInfo) {
  const state = data.widgets[String(info.widgetId)];
  const config = state?.config ?? defaultConfig(data.settings);
  return representation({
    size: info.widgetName as WidgetSize, width: info.width, height: info.height, config,
    line: data.lines.find((l) => l.id === state?.currentId) ?? null, totalLines: data.lines.length,
  });
}

export async function widgetTaskHandler({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }: WidgetTaskHandlerProps) {
  const key = String(widgetInfo.widgetId);
  if (widgetAction === 'WIDGET_DELETED') {
    await update((d) => { const { [key]: _, ...widgets } = d.widgets; return { ...d, widgets }; });
    return;
  }
  if (clickAction === 'HEART' && typeof clickActionData?.id === 'string') await toggleFavourite(clickActionData.id);
  const data = await update((d) => refresh(d, key, clickAction === 'NEXT'));
  renderWidget(draw(data, widgetInfo));
}

/** Redraws every placed widget; called by the app after anything changes. */
export async function syncWidgets() {
  await load();
  for (const widgetName of WIDGET_NAMES) {
    await requestWidgetUpdate({
      widgetName,
      renderWidget: async (info) => draw(await update((d) => refresh(d, String(info.widgetId))), info),
    });
  }
}
