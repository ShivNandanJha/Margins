import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey, parseBackup, type Line } from './core';
import { load } from './store';

export async function exportBackup(): Promise<{ name: string; count: number }> {
  const { lines } = await load();
  const name = `margins-backup-${dayKey(Date.now())}.json`;
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify({ app: 'margins', version: 1, lines }, null, 2));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your backup' });
  return { name, count: lines.length };
}

export async function pickBackup(): Promise<{ name: string; lines: Line[] } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/*', '*/*'], copyToCacheDirectory: true });
  if (res.canceled) return null;
  const asset = res.assets[0];
  return { name: asset.name, lines: parseBackup(await new File(asset.uri).text()) };
}
