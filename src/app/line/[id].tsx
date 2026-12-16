import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useRef, useState } from 'react';
import { ImageBackground, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { TYPE_LABEL, type Line } from '../../lib/core';
import { editLine, removeLines, toggleFavourite, useData } from '../../lib/store';
import { fonts, useTheme } from '../../lib/theme';
import { Button, Dialog, Glass, IconButton, Screen, Segmented, T, TypeBadge, type DialogState } from '../../ui/kit';
import { draftToLine, LineForm, useDraft } from '../../ui/LineForm';
import { toast } from '../../ui/toast';
import { showOnWidgets } from '../../widgets/placed';

const STYLES = {
  glow: { art: require('../../../assets/art/orb.jpg'), bg: '#F7C9B5', ink: '#2A1712' },
  night: { art: require('../../../assets/art/moon.jpg'), bg: '#101A45', ink: '#FFFFFF' },
  paper: { art: null, bg: '#FAF8F4', ink: '#141414' },
} as const;

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const line = useData()!.lines.find((l) => l.id === id);
  if (!line) {
    return <Screen title="Line not found" back><T v="sub">It may have been deleted.</T></Screen>;
  }
  return <Loaded key={line.id} line={line} />;
}

function Loaded({ line }: { line: Line }) {
  const t = useTheme();
  const [editing, setEditing] = useState(false);
  const [style, setStyle] = useState<keyof typeof STYLES>('glow');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [draft, setDraft] = useDraft({ text: line.text, type: line.type, author: line.author, source: line.source, note: line.note, tags: line.tags.join(', ') });
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const look = STYLES[style];

  if (editing) {
    return (
      <Screen title="Edit line" right={<Button kind="soft" title="Cancel" onPress={() => setEditing(false)} />}
        footer={<Button title="Save" disabled={!draft.text.trim()} onPress={async () => { await editLine(line.id, draftToLine(draft)); setEditing(false); toast('Saved'); }} />}>
        <LineForm draft={draft} setDraft={setDraft} />
      </Screen>
    );
  }

  async function shareImage() {
    try {
      const uri = await captureRef(shot, { format: 'png', quality: 1, width: 1080, height: 1080 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png' });
    } catch { toast('Couldn’t create the image'); }
  }

  const size = line.text.length < 60 ? 32 : line.text.length <= 160 ? 24 : 18;
  const Card = (
    <View style={{ flex: 1, justifyContent: 'space-between', padding: 26 }}>
      <T v="label" style={{ color: look.ink }}>{TYPE_LABEL[line.type]}</T>
      <T v="quote" style={{ fontSize: size, lineHeight: size * 1.3, color: look.ink }}>{line.text}</T>
      <T style={{ fontFamily: fonts.italic, color: look.ink }}>{[line.author, line.source].filter(Boolean).join(' · ')}</T>
    </View>
  );

  return (
    <Screen back right={<>
      <IconButton name="heart" label="Favourite" filled={line.favourite} color={line.favourite ? t.heart : t.ink} onPress={() => toggleFavourite(line.id)} />
      <Button kind="soft" title="Edit" onPress={() => { setDraft({ text: line.text, type: line.type, author: line.author, source: line.source, note: line.note, tags: line.tags.join(', ') }); setEditing(true); }} />
    </>}>
      <View style={{ borderRadius: 28, overflow: 'hidden' }}>
        {/* Captured square for "share as image" */}
        <View ref={shot} collapsable={false} style={{ aspectRatio: 1, backgroundColor: look.bg }}>
          {look.art ? <ImageBackground source={look.art} style={{ flex: 1 }}>{Card}</ImageBackground> : Card}
        </View>
      </View>
      <View style={{ marginVertical: 12 }}>
        <Segmented options={[['glow', 'Glow'], ['night', 'Night'], ['paper', 'Paper']]} value={style} onChange={setStyle} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button kind="soft" icon="copy" title="Copy" onPress={async () => { await Clipboard.setStringAsync(line.author ? `${line.text} — ${line.author}` : line.text); toast('Copied'); }} /></View>
        <View style={{ flex: 1 }}><Button kind="soft" icon="share" title="Image" onPress={shareImage} /></View>
        <View style={{ flex: 1 }}><Button kind="soft" icon="trash" title="Delete" onPress={() => setDialog({ title: 'Delete this line?', message: 'It will leave your library and every widget.', actions: [{ label: 'Cancel' }, { label: 'Delete', danger: true, onPress: async () => { if (router.canGoBack()) router.back(); else router.replace('/'); await removeLines([line.id]); } }] })} /></View>
      </View>
      <View style={{ marginTop: 10 }}>
        <Button title="Show on widget now" onPress={async () => toast((await showOnWidgets(line.id)) ? 'On your widget' : 'No widget accepts this line')} />
      </View>
      <Glass radius={20} style={{ marginTop: 16, padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <TypeBadge type={line.type} />
          {line.tags.map((tag) => <T key={tag} v="sub">#{tag}</T>)}
        </View>
        {line.note ? <View><T v="label">Note</T><T>{line.note}</T></View> : null}
        <View><T v="label">Saved</T><T>{new Date(line.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</T></View>
        <View><T v="label">On widgets</T><T>Shown {line.shown} times{line.lastShown ? ` · last ${new Date(line.lastShown).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</T></View>
      </Glass>
      <Dialog state={dialog} onClose={() => setDialog(null)} />
    </Screen>
  );
}
