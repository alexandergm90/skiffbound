import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Button, C, u } from './ui';
import { dismissTrouble, startOver, useSaveTrouble } from './store';

const card = { backgroundColor: C.paper, borderRadius: 14, padding: 18, gap: 12, width: '100%', maxWidth: 380 } as const;

// A one-time notice when the stored save could not be read, or a quiet banner while saving fails.
export function SaveNotice() {
  const trouble = useSaveTrouble();
  if (trouble === 'unsaved')
    return <View pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, bottom: 90, alignItems: 'center' }}>
      <Text style={[u.body, { backgroundColor: C.coral, color: '#fff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' }]}>
        Progress can’t be saved right now. Free up space on your iPhone.
      </Text>
    </View>;
  if (trouble !== 'recovered') return null;
  return <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,30,36,0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
    <View style={card}>
      <Text style={u.title}>A fresh start</Text>
      <Text style={u.body}>Your saved game couldn’t be read, so a new one has begun. A copy of the old save was kept on this iPhone.</Text>
      <Button onPress={dismissTrouble}>Set sail</Button>
    </View>
  </View>;
}

function CrashScreen({ retry }: { retry: () => void }) {
  const [sure, setSure] = useState(false);
  return <View style={{ flex: 1, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
    <View style={card}>
      <Text style={u.title}>Rough water</Text>
      <Text style={u.body}>Something went wrong. Your progress up to the last action is saved.</Text>
      <Button onPress={retry}>Try again</Button>
      <Button minor onPress={() => { if (!sure) return setSure(true); startOver(); retry(); }}>
        {sure ? 'Tap again to start a new game' : 'Start a new game'}
      </Button>
      {sure && <Text style={[u.body, { color: C.muted }]}>A copy of the current save is kept on this iPhone.</Text>}
    </View>
  </View>;
}

// Catches a render error anywhere in the game instead of closing the app.
export class SafeStart extends React.Component<{ children: React.ReactNode }, { failed: boolean; attempt: number }> {
  state = { failed: false, attempt: 0 };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <CrashScreen retry={() => this.setState((s) => ({ failed: false, attempt: s.attempt + 1 }))} />;
    return <View key={this.state.attempt} style={{ flex: 1 }}>{this.props.children}<SaveNotice /></View>;
  }
}
