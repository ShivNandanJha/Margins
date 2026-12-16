// Pure logic: no React Native imports, so it can be tested with plain Node.
export type LineType = 'quote' | 'lyric' | 'oneliner';
export type Line = {
  id: string; text: string; type: LineType; author: string; source: string; note: string;
  tags: string[]; favourite: boolean; createdAt: number; shown: number; lastShown: number; sample?: boolean;
};
export type Schedule = '30m' | '1h' | '3h' | 'daily' | 'manual';
export type ThemeId = 'editorial' | 'lyric' | 'mono' | 'bare' | 'art';
export type Source =
  | { kind: 'all' } | { kind: 'type'; value: LineType } | { kind: 'favourites' } | { kind: 'tag'; value: string };
export type WidgetConfig = {
  source: Source; schedule: Schedule; dailyHour: number; theme: ThemeId;
  mode: 'auto' | 'light' | 'dark'; font: 'theme' | 'serif' | 'sans' | 'mono';
  align: 'left' | 'center'; showAuthor: boolean; wallpaper: boolean;
};
export type WidgetState = { config: WidgetConfig; currentId: string | null; changedAt: number; seen: string[] };
export type Settings = {
  defaultSchedule: Schedule; favouriteWeight: number; timeAware: boolean;
  calmTags: string[]; energyTags: string[]; onboarded: boolean; reviewDismissed: string;
};
export type Data = {
  lines: Line[]; widgets: Record<string, WidgetState>; settings: Settings;
  log: { id: string; at: number }[];
};

export const TYPE_LABEL: Record<LineType, string> = { quote: 'Quote', lyric: 'Lyric', oneliner: 'One-liner' };
export const SCHEDULE_LABEL: Record<Schedule, string> = {
  '30m': 'Every 30 minutes', '1h': 'Every hour', '3h': 'Every 3 hours', daily: 'Once a day', manual: 'Only when I tap next',
};

export const defaultSettings: Settings = {
  defaultSchedule: '1h', favouriteWeight: 2, timeAware: false,
  calmTags: ['calm', 'sleep', 'love'], energyTags: ['focus', 'work', 'energy'],
  onboarded: false, reviewDismissed: '',
};
export const defaultConfig = (s: Settings = defaultSettings): WidgetConfig => ({
  source: { kind: 'all' }, schedule: s.defaultSchedule, dailyHour: 8, theme: 'editorial',
  mode: 'auto', font: 'theme', align: 'left', showAuthor: true, wallpaper: false,
});

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function makeLine(p: Partial<Line> & { text: string }, now = Date.now()): Line {
  return {
    id: newId(), type: 'quote', author: '', source: '', note: '', tags: [], favourite: false,
    createdAt: now, shown: 0, lastShown: 0, ...p, text: p.text.trim(),
  };
}

export const parseTags = (s: string) =>
  [...new Set(s.split(/[\s,]+/).map((t) => t.replace(/^#+/, '').toLowerCase()).filter(Boolean))];

export const lengthBucket = (text: string): 'short' | 'medium' | 'long' =>
  text.length < 60 ? 'short' : text.length <= 160 ? 'medium' : 'long';

export function matches(line: Line, source: Source): boolean {
  switch (source.kind) {
    case 'all': return true;
    case 'type': return line.type === source.value;
    case 'favourites': return line.favourite;
    case 'tag': return line.tags.includes(source.value);
  }
}

export function sourceLabel(s: Source): string {
  if (s.kind === 'type') return `${TYPE_LABEL[s.value]}s only`;
  if (s.kind === 'favourites') return 'Favourites';
  if (s.kind === 'tag') return `#${s.value}`;
  return 'All items';
}

export function weightOf(line: Line, settings: Settings, now: Date): number {
  let w = line.favourite ? settings.favouriteWeight : 1;
  if (settings.timeAware) {
    const h = now.getHours();
    const tags = h >= 20 || h < 5 ? settings.calmTags : h < 11 ? settings.energyTags : [];
    if (line.tags.some((t) => tags.includes(t))) w *= 3;
  }
  return w;
}

/** Weighted pick that avoids repeats until most (80%) of the pool has been shown. */
export function pickNext(
  pool: Line[], seen: string[], currentId: string | null, settings: Settings,
  now = new Date(), random = Math.random,
): { id: string | null; seen: string[] } {
  if (!pool.length) return { id: null, seen: [] };
  const inPool = new Set(pool.map((l) => l.id));
  let history = seen.filter((id) => inPool.has(id));
  if (history.length >= Math.ceil(pool.length * 0.8)) history = currentId ? [currentId] : [];
  let candidates = pool.filter((l) => l.id !== currentId && !history.includes(l.id));
  if (!candidates.length) candidates = pool.filter((l) => l.id !== currentId);
  if (!candidates.length) candidates = pool;
  const weights = candidates.map((l) => weightOf(l, settings, now));
  let r = random() * weights.reduce((a, b) => a + b, 0);
  let chosen = candidates[candidates.length - 1];
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r < 0) { chosen = candidates[i]; break; }
  }
  return { id: chosen.id, seen: [...history.filter((id) => id !== chosen.id), chosen.id] };
}

export function isDue(state: WidgetState, now = Date.now()): boolean {
  const { schedule, dailyHour } = state.config;
  if (schedule === 'manual') return false;
  if (schedule === 'daily') {
    const boundary = new Date(now);
    boundary.setHours(dailyHour, 0, 0, 0);
    if (boundary.getTime() > now) boundary.setDate(boundary.getDate() - 1);
    return state.changedAt < boundary.getTime();
  }
  const minutes = { '30m': 30, '1h': 60, '3h': 180 }[schedule];
  // Android wakes the widget roughly every 30 minutes and may drift, so allow 5 minutes of slack.
  return now - state.changedAt >= (minutes - 5) * 60_000;
}

/** Shows `id` (or the next pick) on one widget and records it. Mutates a copy of data. */
export function advance(data: Data, key: string, opts: { id?: string; now?: number } = {}): Data {
  const now = opts.now ?? Date.now();
  const state = data.widgets[key] ?? { config: defaultConfig(data.settings), currentId: null, changedAt: 0, seen: [] };
  const pool = data.lines.filter((l) => matches(l, state.config.source));
  let id: string | null; let seen: string[];
  if (opts.id && data.lines.some((l) => l.id === opts.id)) {
    id = opts.id; seen = [...state.seen.filter((x) => x !== id), id];
  } else {
    ({ id, seen } = pickNext(pool, state.seen, state.currentId, data.settings, new Date(now)));
  }
  return {
    ...data,
    lines: id ? data.lines.map((l) => (l.id === id ? { ...l, shown: l.shown + 1, lastShown: now } : l)) : data.lines,
    log: id ? [...data.log.filter((e) => now - e.at < 3 * 86_400_000), { id, at: now }] : data.log,
    widgets: { ...data.widgets, [key]: { ...state, currentId: id, seen, changedAt: now } },
  };
}

export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function yesterdaysLines(data: Data, now = Date.now()): Line[] {
  const y = new Date(now); y.setDate(y.getDate() - 1);
  const ids = new Set(data.log.filter((e) => dayKey(e.at) === dayKey(y.getTime())).map((e) => e.id));
  return data.lines.filter((l) => ids.has(l.id));
}

const LYRIC_HINT = /♪|♫|spotify|genius\.com|music\.apple|jiosaavn|gaana|music\.youtube|lyrics/i;

/** Cleans shared text and guesses its type. Android does not say which app shared it. */
export function parseShared(raw: string, title = ''): { text: string; type: LineType; author: string; source: string } {
  const url = raw.match(/https?:\/\/\S+/)?.[0] ?? '';
  let text = raw.replace(/https?:\/\/\S+/g, '').trim();
  let author = '';
  const by = text.match(/\n?\s*[—–]\s*([^\n—–]{2,60})$/);
  if (by) { author = by[1].trim(); text = text.slice(0, by.index).trim(); }
  text = text.replace(/^["“”']+|["“”']+$/g, '').trim();
  const rows = text.split('\n').filter((r) => r.trim());
  const type: LineType = LYRIC_HINT.test(`${raw} ${title}`) || (rows.length >= 3 && rows.every((r) => r.length < 50))
    ? 'lyric' : text.length < 60 ? 'oneliner' : 'quote';
  return { text, type, author, source: title || url };
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

export function parseBackup(json: string): Line[] {
  const raw = JSON.parse(json);
  if (raw?.app !== 'margins' || !Array.isArray(raw.lines)) throw new Error('Not a Margins backup file');
  return raw.lines
    .filter((l: any) => typeof l?.text === 'string' && l.text.trim())
    .map((l: any) => {
      const base = makeLine({ text: l.text });
      const out: any = { ...base };
      for (const k of Object.keys(base) as (keyof Line)[]) {
        if (typeof l[k] === typeof base[k] && Array.isArray(l[k]) === Array.isArray(base[k])) out[k] = l[k];
      }
      if (!(out.type in TYPE_LABEL)) out.type = 'quote';
      out.tags = out.tags.filter((t: unknown) => typeof t === 'string');
      return out as Line;
    });
}

export function mergePreview(existing: Line[], incoming: Line[]) {
  const have = new Set(existing.map((l) => norm(l.text)));
  const ids = new Set(existing.map((l) => l.id));
  const fresh: Line[] = [];
  for (const l of incoming) {
    if (have.has(norm(l.text))) continue;
    have.add(norm(l.text));
    const line = ids.has(l.id) ? { ...l, id: newId() } : l;
    ids.add(line.id);
    fresh.push(line);
  }
  return { fresh, duplicates: incoming.length - fresh.length };
}

// Starter lines: old, public-domain wording.
export const sampleLines = (): Line[] => [
  makeLine({ text: 'The impediment to action advances action. What stands in the way becomes the way.', author: 'Marcus Aurelius', source: 'Meditations', tags: ['focus'], sample: true }),
  makeLine({ text: 'Hope is the thing with feathers', author: 'Emily Dickinson', type: 'lyric', tags: ['calm'], sample: true }),
  makeLine({ text: 'Well begun is half done.', author: 'Proverb', type: 'oneliner', tags: ['work'], favourite: true, sample: true }),
];
