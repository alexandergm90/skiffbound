import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { sightings, type DailySightings, type SightingId } from './sightings';
import { placeName } from './bay';
import { Icon, serif } from './ui';

export function HarborChalkboard({ board, onLocate, ribbon }: {
  board: DailySightings;
  ribbon?: boolean;
  onLocate: (id: SightingId) => void;
}) {
  const reports: SightingId[] = ribbon ? [...board.reports, 'ribbon'] : board.reports;
  return (
    <View style={styles.board} testID="harbor-chalkboard">
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.heading}>Harbor chalkboard</Text>
        <Text style={styles.day}>Day {board.day}</Text>
      </View>
      {reports.map((id) => {
        const report = sightings[id];
        return (
          <Pressable key={id} accessibilityRole="button"
            accessibilityLabel={'Show on chart: ' + report.title}
            accessibilityHint={report.clue}
            onPress={() => onLocate(id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
            <View style={styles.copy}>
              <Text style={styles.location}>{id === 'ribbon' ? 'Ferryhand’s note · ' : ''}{placeName(report.point.y, report.point.x)}</Text>
              <Text style={styles.title}>{report.title}</Text>
              <Text style={styles.clue}>{report.clue}</Text>
            </View>
            <Icon name="chart" size={19} color="#eed69c" />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: '#233d36', borderColor: '#8c6946', borderWidth: 4, borderRadius: 9, paddingHorizontal: 13 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 10 },
  heading: { ...serif, flexShrink: 1, fontStyle: 'italic', fontSize: 23, fontWeight: 'bold', color: '#faf2d9' },
  day: { fontSize: 13, fontWeight: '600', color: '#eed69c' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderColor: '#60736a' },
  pressed: { backgroundColor: '#344f45' },
  copy: { flex: 1, gap: 3 },
  location: { fontSize: 11, fontWeight: '700', color: '#bcdace' },
  title: { ...serif, color: '#fff6df', fontSize: 18, fontWeight: 'bold' },
  clue: { fontSize: 13, lineHeight: 18, color: '#eef1e2' },
});
