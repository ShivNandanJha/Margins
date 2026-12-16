import React, { useCallback, useState } from 'react';
import { Platform, useColorScheme, useWindowDimensions, View } from 'react-native';
import { WidgetPreview } from 'react-native-android-widget';
import { advance, defaultConfig, makeLine, SCHEDULE_LABEL, sourceLabel, TYPE_LABEL, type Data, type LineType, type Schedule, type Source, type WidgetConfig } from '../lib/core';
import { update } from '../lib/store';
import { Dialog, Glass, Group, Row, Segmented, T, Toggle, type DialogState } from '../ui/kit';
import { QuoteWidget, THEMES, WIDGET_SIZE, type WidgetSize } from './render';
import { syncWidgets } from './task';

const SAMPLES = {
  short: 'Well begun is half done.',
  medium: 'The impediment to action advances action. What stands in the way becomes the way.',
  long: 'It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us, if it were all well invested.',
};

export function Preview({ config, size, text }: { config: WidgetConfig; size: WidgetSize; text: string }) {
  const scheme = useColorScheme();
  const dark = config.mode === 'auto' ? scheme === 'dark' : config.mode === 'dark';
  const window = useWindowDimensions();
  const base = WIDGET_SIZE[size];
  const width = Math.min(base.width, window.width - 64);
  const height = size === 'Medium' ? base.height : Math.round(base.height * (width / base.width));
  const render = useCallback(() => (
    <QuoteWidget size={size} width={width} height={height} config={config} dark={dark} totalLines={1}
      line={{ ...makeLine({ text, author: 'Seneca', source: 'Letters' }), id: 'preview' }} />
  ), [config, size, text, dark, width, height]);
  return <WidgetPreview renderWidget={render} width={width} height={height} />;
}

export function WidgetSettings({ data, widgetKey, size }: { data: Data; widgetKey: string; size: WidgetSize }) {
  const [length, setLength] = useState<keyof typeof SAMPLES>('medium');
  const [dialog, setDialog] = useState<DialogState>(null);
  const config = data.widgets[widgetKey]?.config ?? defaultConfig(data.settings);

  async function set(patch: Partial<WidgetConfig>) {
    await update((d) => {
      const prev = d.widgets[widgetKey] ?? { config: defaultConfig(d.settings), currentId: null, changedAt: 0, seen: [] };
      const next = { ...d, widgets: { ...d.widgets, [widgetKey]: { ...prev, config: { ...prev.config, ...patch } } } };
      return patch.source || !prev.currentId ? advance(next, widgetKey) : next;
    });
    if (Platform.OS === 'android') syncWidgets().catch(() => {});
  }

  function choose<V>(title: string, options: [V, string][], current: V, apply: (v: V) => void) {
    setDialog({ title, actions: options.map(([v, label]) => ({ label, selected: JSON.stringify(v) === JSON.stringify(current), onPress: () => apply(v) })) });
  }

  const tags = [...new Set(data.lines.flatMap((l) => l.tags))].sort();
  const sources: [Source, string][] = ([
    { kind: 'all' }, ...(Object.keys(TYPE_LABEL) as LineType[]).map((value) => ({ kind: 'type', value })), { kind: 'favourites' },
    ...tags.map((value) => ({ kind: 'tag', value })),
  ] as Source[]).map((s) => [s, sourceLabel(s)]);

  return (
    <View>
      <Glass style={{ paddingVertical: 16, gap: 14, alignItems: 'center' }}>
        <Preview config={config} size={size} text={SAMPLES[length]} />
        <View style={{ alignSelf: 'stretch', paddingHorizontal: 16 }}>
          <Segmented options={[['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']]} value={length} onChange={setLength} />
        </View>
      </Glass>
      <Group title="Content">
        <Row label="Draw from" value={sourceLabel(config.source)} onPress={() => choose('Draw from', sources, config.source, (source) => set({ source }))} />
        <Row label="Shuffle" value={SCHEDULE_LABEL[config.schedule]} onPress={() => choose('Shuffle', Object.entries(SCHEDULE_LABEL) as [Schedule, string][], config.schedule, (schedule) => set({ schedule }))} />
        {config.schedule === 'daily' ? (
          <Row label="Time of day" value={`${config.dailyHour}:00`} onPress={() => choose('New line at', Array.from({ length: 24 }, (_, h) => [h, `${h}:00`] as [number, string]), config.dailyHour, (dailyHour) => set({ dailyHour }))} />
        ) : null}
      </Group>
      <Group title="Look">
        <Row label="Theme" value={THEMES.find((x) => x.id === config.theme)?.name} onPress={() => choose('Theme', THEMES.map((x) => [x.id, x.name]), config.theme, (theme) => set({ theme }))} />
        <Row label="Light or dark" value={{ auto: 'Follow phone', light: 'Light', dark: 'Dark' }[config.mode]} onPress={() => choose('Light or dark', [['auto', 'Follow phone'], ['light', 'Light'], ['dark', 'Dark']], config.mode, (mode) => set({ mode: mode as WidgetConfig['mode'] }))} />
        <Row label="Font" value={{ theme: 'Theme default', serif: 'Serif', sans: 'Sans', mono: 'Mono' }[config.font]} onPress={() => choose('Font', [['theme', 'Theme default'], ['serif', 'Serif'], ['sans', 'Sans'], ['mono', 'Mono']], config.font, (font) => set({ font: font as WidgetConfig['font'] }))} />
        <Row label="Alignment" value={config.align === 'left' ? 'Left' : 'Centre'} onPress={() => set({ align: config.align === 'left' ? 'center' : 'left' })} />
        <Row label="Show author" right={<Toggle label="Show author" on={config.showAuthor} onChange={(showAuthor) => set({ showAuthor })} />} />
        <Row label="Match wallpaper" right={<Toggle label="Match wallpaper" on={config.wallpaper} onChange={(wallpaper) => set({ wallpaper })} />} />
      </Group>
      <T v="sub" style={{ marginTop: 10, marginHorizontal: 6 }}>Android refreshes widgets at most every 30 minutes, and timing can drift while the phone rests.</T>
      <Dialog state={dialog} onClose={() => setDialog(null)} />
    </View>
  );
}
