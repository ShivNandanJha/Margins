import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { makeLine } from '../lib/core';
import { addLine } from '../lib/store';
import { Button, Screen } from '../ui/kit';
import { draftToLine, LineForm, useDraft } from '../ui/LineForm';
import { toast } from '../ui/toast';

export default function Add() {
  const { text } = useLocalSearchParams<{ text?: string }>();
  const [draft, setDraft] = useDraft({ text: text ?? '' });
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Screen title="New line" back footer={
      <Button title="Save" disabled={!draft.text.trim()} onPress={async () => { await addLine(makeLine(draftToLine(draft))); toast('Saved'); close(); }} />
    }>
      <LineForm draft={draft} setDraft={setDraft} autoFocus />
    </Screen>
  );
}
