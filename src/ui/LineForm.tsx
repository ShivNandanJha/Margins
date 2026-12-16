import React, { useState } from 'react';
import { View } from 'react-native';
import { lengthBucket, parseTags, TYPE_LABEL, type LineType } from '../lib/core';
import { fonts, useTheme } from '../lib/theme';
import { Chip, Glass, Input, T } from './kit';

export type Draft = { text: string; type: LineType; author: string; source: string; tags: string; note: string };
export const emptyDraft: Draft = { text: '', type: 'quote', author: '', source: '', tags: '', note: '' };
export const draftToLine = (d: Draft) => ({ text: d.text.trim(), type: d.type, author: d.author.trim(), source: d.source.trim(), tags: parseTags(d.tags), note: d.note.trim() });

export function useDraft(initial: Partial<Draft> = {}) {
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft, ...initial });
  return [draft, setDraft] as const;
}

export function LineForm({ draft, setDraft, autoFocus }: { draft: Draft; setDraft: (d: Draft) => void; autoFocus?: boolean }) {
  const t = useTheme();
  const long = lengthBucket(draft.text) === 'long';
  const set = (k: keyof Draft) => (v: string) => setDraft({ ...draft, [k]: v });
  return (
    <View style={{ gap: 12 }}>
      <Glass style={long ? { borderColor: '#F5A623' } : undefined}>
        <Input autoFocus={autoFocus} multiline value={draft.text} onChangeText={set('text')} placeholder="Paste or write a quote, lyric or one-liner…" style={{ fontFamily: fonts.serif, fontSize: 20, minHeight: 130, textAlignVertical: 'top' }} />
        <T v="sub" style={{ alignSelf: 'flex-end', margin: 12, color: long ? '#C77700' : t.sub }}>
          {draft.text.length} chars{draft.text ? ` · ${long ? 'Long' : 'Fits the widget'}` : ''}
        </T>
      </Glass>
      {long ? <T v="sub" style={{ color: '#C77700' }}>Over 160 characters: smaller widgets may cut it with “…”. A tap opens the full line.</T> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(Object.keys(TYPE_LABEL) as LineType[]).map((k) => <Chip key={k} label={TYPE_LABEL[k]} on={draft.type === k} onPress={() => setDraft({ ...draft, type: k })} />)}
      </View>
      <Glass radius={20}>
        <Input value={draft.author} onChangeText={set('author')} placeholder="Author or artist (optional)" />
        <Input value={draft.source} onChangeText={set('source')} placeholder="Book, song or link (optional)" />
        <Input value={draft.tags} onChangeText={set('tags')} placeholder="Tags: focus, love, work" autoCapitalize="none" />
        <Input value={draft.note} onChangeText={set('note')} placeholder="Why it hit you (optional)" multiline />
      </Glass>
    </View>
  );
}
