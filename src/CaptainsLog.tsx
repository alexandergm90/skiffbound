import React, {useState} from 'react';
import {SurveyBoard} from './SurveyBoard';
import { ScrollView, Text, View } from 'react-native';
import { captainStamps, issuePermit, offshoreDepth, startSoundings, type Save } from './campaign';
import { soundingBuoys, recordBounty } from './bell';
import { echoes } from './needle';
import { journalStep } from './goals';
import { transact } from './store';
import { Button, C, u } from './ui';
import { Segments } from './LogChrome';

function Stamp({ name, earned, detail }: { name: string; earned: boolean; detail: string }) {
  return <View style={[u.card, earned && { borderColor: C.teal, backgroundColor: C.pale }]}>
    <Text style={u.label}>{earned ? '✓ STAMP EARNED' : 'STAMP OUTSTANDING'}</Text>
    <Text style={u.sub}>{name}</Text><Text style={u.body}>{detail}</Text>
  </View>;
}
export function CaptainsLog({ s, onChart }: { s: Save; onChart: () => void }) {
  const book = captainStamps(s), issued = !!s.captain?.permit;
  const [section,select]=useState<'Surveys'|'Offshore Permit'>(issued || book.ready || (!s.surveys?.active && !!s.surveys?.filed.length) ? 'Offshore Permit' : 'Surveys');
  return <View style={{flex:1,gap:8}}>
    <Segments options={['Surveys','Offshore Permit'] as const} value={section} onChange={select}/>
    <ScrollView key={section} style={{ flex: 1 }} contentContainerStyle={{ gap: 9, paddingBottom: 10 }}>
    {section==='Surveys' ? <SurveyBoard s={s}/> : <>
    <View style={[u.card,{ backgroundColor: issued ? C.pale : '#f0e0bc' }]}>
      <Text style={u.label}>OLD HARBOR · PORT AUTHORITY</Text>
      <Text style={u.sub}>Offshore Permit{issued ? ' · issued' : ''}</Text>
      <Text style={u.body}>{issued ? 'Pass the twin buoys north of Sheltered Cove to enter Sounding Bank.'
        : 'Earn all three stamps to sail beyond Sheltered Cove into the Outer Banks.'}</Text>
      {!issued && book.ready && <Button onPress={() => transact(issuePermit)}>Claim Offshore Permit</Button>}
      {issued && <Button minor onPress={onChart}>Chart the Outer Banks</Button>}
    </View>
    {offshoreDepth(s) >= 2 && <View style={u.card}>
      <Text style={u.label}>GALE CUT · SOUNDING RUN</Text>
      <Text style={u.sub}>Bell Buoy Drop</Text>
      <Text style={u.body}>{s.bell?.landedBest ? 'Depth sounder fitted. Use Scan school near ordinary fish schools to identify a fish before casting.'
        : s.bell?.charted ? 'Pass the twin buoys north of Gale Cut. Jig at the bell and bring home a golden tilefish to fit your depth sounder.'
        : s.bell?.surveying ? 'Take a reading alongside each striped spar in Gale Cut, then dock at Old Harbor to chart the passage.'
        : s.bell?.galeReturned ? 'The harbor needs two depth readings to chart the northern ledge.'
        : 'Bring a Gale Cut fish to port to commission the sounding run.'}</Text>
      {s.bell?.galeReturned && !s.bell.surveying && <Button onPress={() => transact(startSoundings)}>Start sounding run</Button>}
      {s.bell?.surveying && !s.bell.charted && soundingBuoys.map((b,i) =>
        <Text key={b.name} style={u.body}>{s.bell?.readings?.includes(i) ? '✓ '+b.meters+' m' : '○'} · {b.name}</Text>)}
      {!!s.bell?.landedBest && <Text style={u.small}>Port record {s.bell.landedBest.toFixed(2)} kg · {recordBounty} coins for bringing back a heavier tilefish.</Text>}
    </View>}
    {!!s.bell?.landedBest && <View style={u.card}>
      <Text style={u.label}>BELL BUOY DROP · SOUNDER JOURNAL</Text>
      <Text style={u.sub}>{s.needle?.echoes === echoes.length ? 'Needle Reef' : 'The second echo'}</Text>
      <Text style={u.body}>{journalStep(s)?.detail ?? 'Lamplight Pilings charted. Look for minnows under the dock lamp. Skip into their opening and pull the snook toward the skiff.'}</Text>
      {echoes.slice(0,s.needle?.echoes ?? 0).map(e => <Text key={e.depth} style={u.small}>{e.depth} m · {e.note}</Text>)}
    </View>}
    <Stamp name="Navigation" earned={book.navigation} detail="Sail to Sheltered Cove and return to the pier at Old Harbor."/>
    <View style={[u.card, book.seamanship >= 2 && { borderColor: C.teal, backgroundColor: C.pale }]}>
      <Text style={u.label}>{book.seamanship >= 2 ? '✓ STAMP EARNED' : 'STAMP OUTSTANDING'}</Text>
      <Text style={u.sub}>Seamanship · {Math.min(2,book.seamanship)} / 2</Text>
      <Text style={u.body}>Complete any two of these four feats.</Text>
      {book.feats.map((f) => <Text key={f.name} style={u.body}>{f.done ? '✓' : '○'} {f.name}</Text>)}
    </View>
    <Stamp name={'Trade · '+Math.min(3,book.orders)+' / 3'} earned={book.orders >= 3} detail="Deliver three orders. Regular customers, event buyers and the fishmonger all count."/>
    {issued && <Stamp name="Gale Cut endorsement" earned={offshoreDepth(s) >= 2}
      detail={Math.min(2,s.captain?.bankLanded ?? 0)+' / 2 Sounding Bank fish brought to port. The outer cut has stronger crosswinds and pays a 38-coin premium per fish.'}/>}
    </>}
  </ScrollView></View>;
}
