import { Image } from 'react-native';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { dayKey, parseTags, TYPE_LABEL, yesterdaysLines, type LineType } from '../lib/core';
import { patchSettings, removeLines, toggleFavourite, update, useData } from '../lib/store';
import { fonts, TYPE_COLOR, useTheme } from '../lib/theme';
import { Button, Chip, Dialog, Glass, Icon, IconButton, Input, LineCard, Press, Screen, T, type DialogState } from '../ui/kit';

type Filter = 'all' | LineType | 'favourites';
const SORTS = { newest: 'Newest', oldest: 'Oldest', shown: 'Most shown' } as const;

export default function Library() {
  const data = useData()!;
  const t = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<keyof typeof SORTS>('newest');
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [review, setReview] = useState(false);

  const lines = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return data.lines
      .filter((l) => filter === 'all' || (filter === 'favourites' ? l.favourite : l.type === filter))
      .filter((l) => !q || [l.text, l.author, l.source, ...l.tags].join(' ').toLowerCase().includes(q))
      .sort((a, b) => sort === 'shown' ? b.shown - a.shown : sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt);
  }, [data.lines, filter, query, sort]);

  const onWidget = Object.values(data.widgets).sort((a, b) => b.changedAt - a.changedAt)[0];
  const hero = data.lines.find((l) => l.id === onWidget?.currentId) ?? data.lines[0];
  const yesterday = yesterdaysLines(data);
  const showReview = yesterday.length > 0 && data.settings.reviewDismissed !== dayKey(Date.now());
  const selecting = selected.length > 0;
  const favourites = data.lines.filter((l) => l.favourite).length;
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const tile = { flex: 1, padding: 14, gap: 6, minHeight: 96, justifyContent: 'space-between' as const };

  const header = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T v="title">{selecting ? `${selected.length} selected` : 'Margins'}</T>
        {selecting ? <Chip label="Done" on onPress={() => setSelected([])} /> : (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconButton name="widgets" label="Widgets" onPress={() => router.push('/widgets')} />
            <IconButton name="gear" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        )}
      </View>

      {!selecting && hero ? (
        <Press label="Open current line" onPress={() => router.push(`/line/${hero.id}`)} style={{ borderRadius: 28, overflow: 'hidden', minHeight: 230, justifyContent: 'flex-end' }}>
          <Image source={require('../../assets/art/stairs.jpg')} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
          <Glass radius={20} intensity={60} style={{ margin: 10, padding: 14, gap: 6 }}>
            <T v="label">{onWidget ? 'On your widget now' : 'Latest line'}</T>
            <T v="quote" numberOfLines={3}>{hero.text}</T>
            {hero.author ? <T v="sub">— {hero.author}</T> : null}
          </Glass>
        </Press>
      ) : null}

      {!selecting ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Press label="Favourites" onPress={() => setFilter('favourites')} style={{ flex: 1 }}>
              <Glass style={tile}>
                <Icon name="heart" filled color={t.heart} />
                <T v="head">{favourites} favourite{favourites === 1 ? '' : 's'}</T>
              </Glass>
            </Press>
            <Press label="Save from screenshot" onPress={() => router.push('/capture')} style={{ flex: 1 }}>
              <Glass style={tile}>
                <Icon name="scan" color={t.accent} />
                <T v="head">From screenshot</T>
              </Glass>
            </Press>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(Object.keys(TYPE_LABEL) as LineType[]).map((k) => (
              <Press key={k} label={TYPE_LABEL[k]} onPress={() => setFilter(k)} style={{ flex: 1, backgroundColor: TYPE_COLOR[k], borderRadius: 20, padding: 12 }}>
                <T style={{ fontFamily: fonts.bold, fontSize: 24, color: '#141414' }}>{data.lines.filter((l) => l.type === k).length}</T>
                <T style={{ color: '#141414', fontSize: 12 }}>{TYPE_LABEL[k]}s</T>
              </Press>
            ))}
          </View>
        </>
      ) : null}

      {!selecting && showReview ? (
        <Glass style={{ padding: 14, gap: 10 }}>
          <Press label="Daily review" onPress={() => setReview(!review)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={require('../../assets/art/door.jpg')} style={{ width: 52, height: 52, borderRadius: 14 }} />
            <View style={{ flex: 1 }}>
              <T v="head">Yesterday’s lines</T>
              <T v="sub">{yesterday.length} passed by on your widget</T>
            </View>
            <Icon name="chevron" size={14} color={t.sub} />
          </Press>
          {review ? (
            <>
              {yesterday.map((l) => <Press key={l.id} onPress={() => router.push(`/line/${l.id}`)}><T v="quote" style={{ fontSize: 16 }}>“{l.text}”</T></Press>)}
              <Button kind="soft" title="Done for today" onPress={() => patchSettings({ reviewDismissed: dayKey(Date.now()) })} />
            </>
          ) : null}
        </Glass>
      ) : null}

      {data.lines.length > 0 && data.lines.every((l) => l.sample) ? (
        <T v="sub">These are sample lines so your widget never starts blank. Tap + to add your own.</T>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="All" on={filter === 'all'} onPress={() => setFilter('all')} />
        {(Object.keys(TYPE_LABEL) as LineType[]).map((k) => <Chip key={k} label={`${TYPE_LABEL[k]}s`} on={filter === k} onPress={() => setFilter(k)} />)}
        <Chip label="Favourites" on={filter === 'favourites'} onPress={() => setFilter('favourites')} />
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: t.chip, borderRadius: 16, paddingLeft: 12 }}>
          <Icon name="search" size={16} color={t.sub} />
          <Input value={query} onChangeText={setQuery} placeholder="Search lines, authors, tags" style={{ flex: 1 }} />
        </View>
        <Chip label={SORTS[sort]} onPress={() => setDialog({ title: 'Sort by', actions: Object.entries(SORTS).map(([k, label]) => ({ label, selected: k === sort, onPress: () => setSort(k as keyof typeof SORTS) })) })} />
      </View>
    </View>
  );

  const footer = selecting ? (
    <Glass radius={30} intensity={70} style={{ flexDirection: 'row', gap: 8, padding: 8, justifyContent: 'space-between' }}>
      <Button kind="soft" title="# Tag" onPress={() => setDialog({ title: 'Add tags', actions: [{ label: 'Cancel' }], input: { placeholder: 'focus, love', onSubmit: (v) => { const tags = parseTags(v); update((d) => ({ ...d, lines: d.lines.map((l) => selected.includes(l.id) ? { ...l, tags: [...new Set([...l.tags, ...tags])] } : l) })); setSelected([]); } } })} />
      <Button kind="soft" title="Favourite" onPress={() => { update((d) => ({ ...d, lines: d.lines.map((l) => selected.includes(l.id) ? { ...l, favourite: true } : l) })); setSelected([]); }} />
      <Button kind="danger" title={`Delete (${selected.length})`} onPress={() => setDialog({ title: `Delete ${selected.length} lines?`, message: 'This can’t be undone.', actions: [{ label: 'Cancel' }, { label: 'Delete', danger: true, onPress: () => { removeLines(selected); setSelected([]); } }] })} />
    </Glass>
  ) : (
    <View style={{ alignItems: 'flex-end' }}>
      <Press label="Quick add" onPress={() => router.push('/add')} style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: t.ink, alignItems: 'center', justifyContent: 'center', elevation: 8 }}>
        <Icon name="plus" size={28} color={t.bg} />
      </Press>
    </View>
  );

  return (
    <Screen scroll={false} footer={footer}>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.id}
        ListHeaderComponent={header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => (
          <LineCard
            line={item}
            selected={selected.includes(item.id)}
            onPress={() => (selecting ? toggle(item.id) : router.push(`/line/${item.id}`))}
            onLongPress={() => toggle(item.id)}
            onHeart={selecting ? undefined : () => toggleFavourite(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
            <Image source={require('../../assets/art/butterfly.jpg')} style={{ width: 160, height: 160, borderRadius: 40 }} />
            <T v="head">{data.lines.length ? 'No matching lines' : 'Nothing saved yet'}</T>
            <T v="sub">{data.lines.length ? 'Try clearing the filter or search.' : 'Add your first line with +.'}</T>
            {data.lines.length ? <Button kind="soft" title="Clear filters" onPress={() => { setFilter('all'); setQuery(''); }} /> : null}
          </View>
        }
      />
      <Dialog state={dialog} onClose={() => setDialog(null)} />
    </Screen>
  );
}
