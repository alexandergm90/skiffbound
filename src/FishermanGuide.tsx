import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { menu, paint } from './HarborMenu';
import { transact } from './store';
import type { GuideNotes } from './campaign';

export const lessons = {
  steer: 'Put your thumb on the water. Drag and hold in the direction you want to row, then lift to coast.',
  find: 'See the little fish swimming together? Row closer. We want the school within casting distance.',
  cast: 'Close enough! Tap the swimming fish to cast your line right into the school.',
  float: 'Watch the bobber. The moment it dips under, tap Set hook.',
  reel: 'Hold the reel to bring the fish closer. When the tension climbs into orange, lift your thumb. Reel again as it eases.',
  home: 'First fish aboard! Row back to the wooden pier. Tap Dock there to take your catch to the stall.',
  panel: 'See those white letters under the pier? Tap the water beside the lettering to catch the old ferry board on your line.',
  pullPanel: 'You caught the board! Hold the reel button below until the panel is aboard. I’ll keep it safe in the shed.',
  arrow: 'That flash of blue in the wake is enamel. Bring the skiff alongside and tap the arrowhead to lift it aboard.',
  salvage: 'That floating wreckage is close enough to reach. Tap it to haul the find aboard.',
};
export type Lesson = keyof typeof lessons;

export function FishermanGuide({ lesson, advice, notes }: {
  lesson?: Lesson; advice: string; notes?: GuideNotes;
}) {
  const [requested, setRequested] = useState(false);
  const [automatic, setAutomatic] = useState<Lesson>();
  const quiet = !!notes?.quiet;

  useEffect(() => {
    setAutomatic(undefined);
    if (!lesson || quiet) return;
    let fold: ReturnType<typeof setTimeout> | undefined;
    // Let the sailing HUD settle before introducing a lesson at a range boundary.
    const introduce = setTimeout(() => {
      let first = false;
      transact(save => {
        if (save.guide?.quiet || save.guide?.seen?.includes(lesson)) return save;
        first = true;
        return { ...save, guide: { ...save.guide, seen: [...(save.guide?.seen ?? []), lesson] } };
      });
      if (first) {
        setAutomatic(lesson);
        fold = setTimeout(() => setAutomatic(undefined), 12500);
      }
    }, 240);
    return () => { clearTimeout(introduce); clearTimeout(fold); };
  }, [lesson, quiet]);

  const expanded = requested || (!!lesson && !quiet && automatic === lesson);
  function toggle() {
    setRequested(!expanded);
    setAutomatic(undefined);
    transact(save => ({ ...save, guide: { ...save.guide, quiet: expanded } }));
  }

  return <View pointerEvents="box-none" style={styles.edge}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
      accessibilityLabel={expanded ? 'Old Niko. ' + advice : 'Ask the old fisherman'}
      accessibilityHint={expanded ? 'Collapses the advice to a portrait.' : 'Opens advice for what you can do here.'}
      onPress={toggle} style={({ pressed }) => [styles.speaker, pressed && { opacity: 0.85 }]}>
      <Image accessible={false} source={require('../assets/menus/fisherman.png')} resizeMode="contain" style={styles.head}/>
      {expanded && <View style={styles.card}>
        <View style={styles.heading}><Text style={[menu.lettering, styles.name]}>Old Niko</Text>
          <Text style={styles.fold}>−</Text></View>
        <Text style={styles.speech}>{advice}</Text>
      </View>}
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  edge: { alignSelf: 'stretch', marginLeft: -12, alignItems: 'flex-start' },
  speaker: { maxWidth: '96%', flexDirection: 'row', alignItems: 'center' },
  head: { width: 46, height: 52, zIndex: 1 },
  card: { maxWidth: 235, flexShrink: 1, marginLeft: -5, paddingLeft: 12, paddingRight: 10,
    paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: paint.edge, backgroundColor: paint.cream },
  heading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 15 }, fold: { color: paint.teal, fontSize: 19, lineHeight: 20, fontWeight: 'bold' },
  speech: { color: paint.deep, fontSize: 14, lineHeight: 18 },
});
