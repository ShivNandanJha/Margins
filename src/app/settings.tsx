import { router } from 'expo-router';
import React, { useState } from 'react';
import { exportBackup, pickBackup } from '../lib/backup';
import { mergePreview, parseTags, SCHEDULE_LABEL, type Schedule } from '../lib/core';
import { patchSettings, update, useData } from '../lib/store';
import { Dialog, Group, Input, Row, Screen, T, Toggle, type DialogState } from '../ui/kit';
import { toast } from '../ui/toast';

export default function Settings() {
  const data = useData()!;
  const s = data.settings;
  const [dialog, setDialog] = useState<DialogState>(null);
  const [calm, setCalm] = useState(s.calmTags.join(', '));
  const [energy, setEnergy] = useState(s.energyTags.join(', '));

  async function doExport() {
    try { const r = await exportBackup(); setDialog({ title: 'Backup ready', message: `${r.count} lines in ${r.name}`, actions: [{ label: 'OK' }] }); }
    catch { toast('Export failed'); }
  }

  async function doImport() {
    try {
      const picked = await pickBackup();
      if (!picked) return;
      const { fresh, duplicates } = mergePreview(data.lines, picked.lines);
      setDialog({
        title: 'Import backup',
        message: `${picked.lines.length} lines found. ${fresh.length} new, ${duplicates} already saved.`,
        actions: [
          { label: `Merge ${fresh.length} new lines`, onPress: () => { update((d) => ({ ...d, lines: [...mergePreview(d.lines, picked.lines).fresh, ...d.lines] })); toast(`Imported ${fresh.length}`); } },
          { label: 'Replace entire library', danger: true, onPress: () => setDialog({ title: 'Replace everything?', message: `Your ${data.lines.length} saved lines will be removed.`, actions: [{ label: 'Cancel' }, { label: 'Replace', danger: true, onPress: () => { update((d) => ({ ...d, lines: picked.lines })); toast('Library replaced'); } }] }) },
          { label: 'Cancel' },
        ],
      });
    } catch (e: any) {
      setDialog({ title: 'Couldn’t import', message: e?.message ?? 'That file isn’t a Margins backup.', actions: [{ label: 'OK' }] });
    }
  }

  return (
    <Screen title="Settings" back>
      <Group title="Widgets">
        <Row label="Default shuffle" value={SCHEDULE_LABEL[s.defaultSchedule]} onPress={() => setDialog({ title: 'Default shuffle', actions: (Object.entries(SCHEDULE_LABEL) as [Schedule, string][]).map(([v, label]) => ({ label, selected: v === s.defaultSchedule, onPress: () => patchSettings({ defaultSchedule: v }) })) })} />
        <Row label="Favourites come back" value={`${s.favouriteWeight}× as often`} onPress={() => setDialog({ title: 'Favourite weight', actions: [1, 2, 3, 5].map((n) => ({ label: `${n}×`, selected: n === s.favouriteWeight, onPress: () => patchSettings({ favouriteWeight: n }) })) })} />
        <Row label="How to place a widget" onPress={() => router.push('/onboarding')} />
      </Group>
      <Group title="Time-aware rotation">
        <Row label="Match the time of day" right={<Toggle label="Time-aware rotation" on={s.timeAware} onChange={(timeAware) => patchSettings({ timeAware })} />} />
        {s.timeAware ? (
          <>
            <Input value={calm} onChangeText={setCalm} onEndEditing={() => patchSettings({ calmTags: parseTags(calm) })} placeholder="Night tags (8 pm – 5 am)" autoCapitalize="none" />
            <Input value={energy} onChangeText={setEnergy} onEndEditing={() => patchSettings({ energyTags: parseTags(energy) })} placeholder="Morning tags (5 – 11 am)" autoCapitalize="none" />
          </>
        ) : null}
      </Group>
      {s.timeAware ? <T v="sub" style={{ margin: 6 }}>Lines with these tags are 3× as likely at night (first row) or in the morning (second row).</T> : null}
      <Group title="Backup (stored on this phone)">
        <Row label="Export backup" value={`${data.lines.length} lines`} onPress={doExport} />
        <Row label="Import backup" onPress={doImport} />
      </Group>
      <Group title="About">
        <Row label="Margins" value="1.0 · on this phone only" />
      </Group>
      <Dialog state={dialog} onClose={() => setDialog(null)} />
    </Screen>
  );
}
