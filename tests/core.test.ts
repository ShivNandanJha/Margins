import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, defaultConfig, defaultSettings, isDue, lengthBucket, makeLine, matches, mergePreview, parseBackup, parseShared, pickNext, yesterdaysLines, type Data, type WidgetState } from '../src/lib/core.ts';

const lines = Array.from({ length: 10 }, (_, i) => makeLine({ text: `line ${i}`, id: `l${i}`, favourite: i === 0 }));

test('no repeats until 80% of the pool is shown', () => {
  for (let run = 0; run < 200; run++) {
    let seen: string[] = []; let cur: string | null = null; const got: string[] = [];
    for (let i = 0; i < 8; i++) { const r = pickNext(lines, seen, cur, defaultSettings); cur = r.id; seen = r.seen; got.push(cur!); }
    assert.equal(new Set(got).size, 8);
  }
});
test('never shows the same line twice in a row', () => {
  let seen: string[] = []; let cur: string | null = null;
  for (let i = 0; i < 500; i++) { const r = pickNext(lines.slice(0, 2), seen, cur, defaultSettings); assert.notEqual(r.id, cur); cur = r.id; seen = r.seen; }
});
test('favourites come back more often', () => {
  let fav = 0; const n = 20000;
  for (let i = 0; i < n; i++) if (pickNext(lines, [], null, defaultSettings).id === 'l0') fav++;
  assert.ok(fav / n > 0.16 && fav / n < 0.21, String(fav / n)); // expected 2/11
});
test('time-aware rotation boosts calm tags at night', () => {
  const pool = [makeLine({ text: 'a', id: 'a', tags: ['calm'] }), makeLine({ text: 'b', id: 'b' })];
  let a = 0;
  for (let i = 0; i < 8000; i++) if (pickNext(pool, [], null, { ...defaultSettings, timeAware: true }, new Date(2026, 0, 1, 23)).id === 'a') a++;
  assert.ok(a / 8000 > 0.71);
});
test('empty pool gives nothing', () => assert.equal(pickNext([], [], null, defaultSettings).id, null));
test('schedules', () => {
  const now = new Date(2026, 11, 16, 9, 0).getTime();
  const s = (schedule: any, ago: number): WidgetState => ({ config: { ...defaultConfig(), schedule }, currentId: null, seen: [], changedAt: now - ago * 60_000 });
  assert.equal(isDue(s('30m', 26), now), true);
  assert.equal(isDue(s('1h', 30), now), false);
  assert.equal(isDue(s('3h', 176), now), true);
  assert.equal(isDue(s('manual', 9999), now), false);
  assert.equal(isDue(s('daily', 30), now), false); // changed 08:30, after the 08:00 mark
  assert.equal(isDue(s('daily', 90), now), true);  // changed 07:30
});
test('advance records the view and yesterday review finds it', () => {
  const data: Data = { lines, widgets: {}, settings: defaultSettings, log: [] };
  const at = new Date(2026, 11, 15, 12).getTime();
  const d = advance(data, 'w', { id: 'l3', now: at });
  assert.equal(d.lines[3].shown, 1);
  assert.deepEqual(yesterdaysLines(d, at + 86_400_000).map((l) => l.id), ['l3']);
});
test('filters and lengths', () => {
  assert.equal(matches(lines[0], { kind: 'favourites' }), true);
  assert.equal(matches(lines[1], { kind: 'tag', value: 'x' }), false);
  assert.equal(lengthBucket('x'.repeat(59)), 'short');
  assert.equal(lengthBucket('x'.repeat(161)), 'long');
});
test('shared text is cleaned and typed', () => {
  assert.deepEqual(parseShared('"Short one" — Someone'), { text: 'Short one', type: 'oneliner', author: 'Someone', source: '' });
  assert.equal(parseShared('words here https://open.spotify.com/x').type, 'lyric');
});
test('backup is validated and duplicates skipped', () => {
  assert.throws(() => parseBackup('{}'));
  const incoming = parseBackup(JSON.stringify({ app: 'margins', lines: [{ text: 'LINE 1' }, { text: 'new', tags: 'bad', type: 'zzz', id: 'l2' }, { text: ' ' }] }));
  assert.deepEqual(incoming[1].tags, []);
  assert.equal(incoming[1].type, 'quote');
  const { fresh, duplicates } = mergePreview(lines, incoming);
  assert.equal(duplicates, 1);
  assert.notEqual(fresh[0].id, 'l2');
});
test('a filter with no matches leaves the library untouched', () => {
  const data: Data = { lines, widgets: { w: { config: { ...defaultConfig(), source: { kind: 'tag', value: 'none' } }, currentId: null, changedAt: 0, seen: [] } }, settings: defaultSettings, log: [] };
  assert.equal(advance(data, 'w').lines, data.lines);
});
