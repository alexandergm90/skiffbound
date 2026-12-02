import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { enterBay, type Save } from './campaign';
import { chapters, chapterSave, tools, type ChapterId, type ToolId } from './devPresets';
import { readBackup, writeBackup } from './storage';
import { transact } from './store';
import { Button, C, u } from './ui';

// Shown in development builds, or in any build made with EXPO_PUBLIC_DEV_MENU=1.
export const devMenuEnabled = __DEV__ || process.env.EXPO_PUBLIC_DEV_MENU === '1';

const toolNames: Record<ToolId, string> = {
  coins: '+500 coins', nextDay: 'Next fishing day', nextSeason: 'Next season', fillTray: 'Fill tray with 6 fish',
  renown: '+10 renown', legendVoyage: 'Voyage at leg 4 (legend next)',
};

/** Jump to any chapter. The first jump backs up the real save so it can be restored. */
export function DevMenu({ onJump }: { onJump: () => void }) {
  const [backup, setBackup] = useState(() => !!readBackup());
  const [note, setNote] = useState('');
  function keepBackup(s: Save) {
    if (!readBackup()) { writeBackup(JSON.stringify(s)); setBackup(true); }
  }
  function jump(id: ChapterId) {
    transact((s) => { keepBackup(s); return chapterSave(id); });
    setNote('Jumped to ' + chapters.find((c) => c.id === id)!.name + '.');
    onJump();
  }
  function use(id: ToolId) {
    let changed = false;
    transact((s) => { const next = tools[id](s); changed = next !== s; if (changed) keepBackup(s); return next; });
    setNote(changed ? toolNames[id] + ' done.' : toolNames[id] + ' is not available right now.');
  }
  function restore() {
    const raw = readBackup();
    if (!raw) return;
    transact(() => enterBay(JSON.parse(raw) as Save));
    writeBackup(null);
    setBackup(false);
    setNote('Your own save is back.');
    onJump();
  }
  return <View style={[u.card, { gap: 8, borderColor: C.coral }]}>
    <Text style={u.label}>DEVELOPER · CHAPTER JUMP</Text>
    <Text style={u.small}>{backup ? 'Your real save is backed up. Restore it before shipping a build or handing over the device.' : 'The first jump or tool backs up your real save.'}</Text>
    {backup && <Button onPress={restore}>Restore my save</Button>}
    {!!note && <Text accessibilityLiveRegion="polite" style={u.body}>{note}</Text>}
    {chapters.map((c) => <View key={c.id} style={{ gap: 2 }}>
      <Button minor onPress={() => jump(c.id)}>{c.name}</Button>
      <Text style={u.small}>{c.note}</Text>
    </View>)}
    <Text style={u.label}>TOOLS</Text>
    {(Object.keys(toolNames) as ToolId[]).map((id) => <Button minor key={id} onPress={() => use(id)}>{toolNames[id]}</Button>)}
  </View>;
}
