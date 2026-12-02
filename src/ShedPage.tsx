import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { HarborBackdrop, MarketButton, menu, paint, Sign } from './HarborMenu';

export function ShedPage({ inside, subject, clue, resize, action, children }: {
  inside: boolean;
  subject: string;
  clue: string;
  resize: (side: number) => void;
  action?: { label: string; press: () => void; minor?: boolean };
  children: React.ReactNode;
}) {
  return <View style={{ flex: 1, backgroundColor: paint.teal }}>
    <HarborBackdrop source={require('../assets/shed/siding.jpg')}/>
    <ScrollView canCancelContentTouches={false} onLayout={e => resize(e.nativeEvent.layout.width - 16)}
      contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 22, paddingBottom: 20, gap: 9 }}
      showsVerticalScrollIndicator={false}>
      <Sign icon={inside ? 'reel' : 'shed'}>{inside ? 'The Workbench' : 'Salvage Shed'}</Sign>
      {children}
      <View style={[menu.paper, { marginHorizontal: 4 }]}>
        <Text style={[menu.lettering, { fontSize: 19 }]}>{subject}</Text>
        <Text accessibilityLiveRegion="polite" style={menu.note}>{clue}</Text>
      </View>
      {action && <MarketButton minor={action.minor} onPress={action.press}>{action.label}</MarketButton>}
    </ScrollView>
  </View>;
}
