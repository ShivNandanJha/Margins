import TextRecognition from '@react-native-ml-kit/text-recognition';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { getPending } from '../lib/pending';
import { useTheme } from '../lib/theme';
import { Button, Glass, Press, Screen, T } from '../ui/kit';

/** Screenshot → text. Pick the rows you want, then finish in quick add. */
export default function Capture() {
  const t = useTheme();
  const [uri, setUri] = useState<string | null>(() => getPending()?.image ?? null);
  const [rows, setRows] = useState<string[] | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!uri) return;
    setRows(null); setPicked([]); setError('');
    TextRecognition.recognize(uri.startsWith('/') ? `file://${uri}` : uri)
      .then((r) => setRows(r.blocks.flatMap((b) => b.lines.map((l) => l.text))))
      .catch((e) => { setRows([]); setError(String(e?.message ?? e)); });
  }, [uri]);

  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!res.canceled) setUri(res.assets[0].uri);
  }

  const text = picked.slice().sort((a, b) => a - b).map((i) => rows![i]).join(' ');
  return (
    <Screen title="From screenshot" back footer={picked.length ? <Button title={`Use ${picked.length} row${picked.length > 1 ? 's' : ''}`} onPress={() => router.replace({ pathname: '/add', params: { text } })} /> : undefined}>
      <Button kind="soft" icon="scan" title={uri ? 'Choose another picture' : 'Choose a screenshot'} onPress={pick} />
      {uri ? <Image source={{ uri: uri.startsWith('/') ? `file://${uri}` : uri }} style={{ height: 220, marginTop: 14, borderRadius: 20 }} resizeMode="contain" /> : null}
      {uri && !rows ? <ActivityIndicator style={{ marginTop: 20 }} color={t.accent} /> : null}
      {rows ? (
        <View style={{ gap: 8, marginTop: 14 }}>
          <T v="sub">{rows.length ? 'Tap the rows that make up your line.' : error || 'No text found in that picture.'}</T>
          {rows.map((row, i) => (
            <Press key={i} label={row} onPress={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}>
              <Glass radius={16} style={[{ padding: 12 }, picked.includes(i) && { borderColor: t.accent, borderWidth: 2 }]}><T v="quote" style={{ fontSize: 16 }}>{row}</T></Glass>
            </Press>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
