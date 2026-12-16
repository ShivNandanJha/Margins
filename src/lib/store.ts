import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { advance, defaultSettings, sampleLines, type Data, type Line } from './core';

const KEY = 'margins:data:v1';
let cache: Data | null = null;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

export async function load(): Promise<Data> {
  if (cache) return cache;
  const raw = await AsyncStorage.getItem(KEY);
  if (cache) return cache;
  if (raw) {
    const parsed = JSON.parse(raw);
    cache = { lines: [], widgets: {}, log: [], ...parsed, settings: { ...defaultSettings, ...parsed.settings } };
  } else {
    cache = { lines: sampleLines(), widgets: {}, log: [], settings: defaultSettings };
    await AsyncStorage.setItem(KEY, JSON.stringify(cache));
  }
  return cache!;
}

/** All writes go through here, one at a time, so app and widget taps can't overwrite each other. */
export function update(fn: (d: Data) => Data): Promise<Data> {
  const next = queue.then(async () => {
    const data = fn(await load());
    await AsyncStorage.setItem(KEY, JSON.stringify(data));
    cache = data;
    listeners.forEach((l) => l());
    return data;
  });
  queue = next.catch(() => {});
  return next;
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useData(): Data | null {
  const data = useSyncExternalStore(subscribe, () => cache);
  useEffect(() => { load().then(() => listeners.forEach((l) => l())); }, []);
  return data;
}

export const addLine = (line: Line) => update((d) => ({ ...d, lines: [line, ...d.lines] }));
export const editLine = (id: string, patch: Partial<Line>) =>
  update((d) => ({ ...d, lines: d.lines.map((l) => (l.id === id ? { ...l, ...patch, sample: false } : l)) }));
export const removeLines = (ids: string[]) =>
  update((d) => {
    let next: Data = { ...d, lines: d.lines.filter((l) => !ids.includes(l.id)) };
    for (const [key, w] of Object.entries(d.widgets)) if (w.currentId && ids.includes(w.currentId)) next = advance(next, key);
    return next;
  });
export const toggleFavourite = (id: string) =>
  update((d) => ({ ...d, lines: d.lines.map((l) => (l.id === id ? { ...l, favourite: !l.favourite } : l)) }));
export const patchSettings = (patch: Partial<Data['settings']>) =>
  update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
