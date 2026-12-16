import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { BackHandler, Image, View } from 'react-native';
import { makeLine, parseShared, TYPE_LABEL } from '../lib/core';
import { getPending } from '../lib/pending';
import { addLine } from '../lib/store';
import { Button, Screen, T } from '../ui/kit';
import { draftToLine, LineForm, useDraft } from '../ui/LineForm';

export default function Share() {
  const pending = getPending();
  const parsed = parseShared(pending?.text ?? '', pending?.title ?? '');
  const [draft, setDraft] = useDraft(parsed);
  const [saved, setSaved] = useState(false);

  // Leaving the app puts you back in the one you were reading.
  const leave = () => { router.replace('/'); setTimeout(() => BackHandler.exitApp(), 50); };

  if (saved) {
    return (
      <Screen scroll={false}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Image source={require('../../assets/art/butterfly.jpg')} style={{ width: 140, height: 140, borderRadius: 40 }} />
          <T v="head">Saved to Margins</T>
          <T v="sub">Added as {TYPE_LABEL[draft.type]}. Going back…</T>
        </View>
      </Screen>
    );
  }
  if (!parsed.text) {
    return (
      <Screen title="Nothing readable was shared" back>
        <T v="sub" style={{ marginBottom: 16 }}>That app sent no selectable text.</T>
        <View style={{ gap: 10 }}>
          <Button title="Paste clipboard" onPress={async () => { const text = await Clipboard.getStringAsync(); router.replace({ pathname: '/add', params: { text } }); }} />
          <Button kind="soft" title="Type it in" onPress={() => router.replace('/add')} />
        </View>
      </Screen>
    );
  }
  return (
    <Screen title="Save to Margins" footer={
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button kind="soft" title="Cancel" onPress={leave} /></View>
        <View style={{ flex: 2 }}><Button title="Save and go back" disabled={!draft.text.trim()} onPress={async () => { await addLine(makeLine(draftToLine(draft))); setSaved(true); setTimeout(leave, 900); }} /></View>
      </View>
    }>
      <T v="sub" style={{ marginBottom: 10 }}>Guessed type: {TYPE_LABEL[parsed.type]}. Change it if I got it wrong.</T>
      <LineForm draft={draft} setDraft={setDraft} />
    </Screen>
  );
}
