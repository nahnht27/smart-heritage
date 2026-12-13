import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { palette } from '../../constants/palette';

interface ListRowProps {
  title: string;
  meta?: string;
  badge?: string;
  onPress: () => void;
}

/** A tappable row: title, optional badge and meta line, trailing arrow. */
export function ListRow({ title, meta, badge, onPress }: ListRowProps) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.metaRow}>
          {badge ? <Text style={styles.badge}>{badge}</Text> : null}
          {meta ? <Text style={styles.meta}>{meta}</Text> : null}
        </View>
      </View>
      <Text style={styles.arrow}>→</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: palette.white,
    borderRadius: 10,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: palette.slate200,
  },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600', color: palette.slate900, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    fontSize: 11,
    color: palette.blue,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  meta: { fontSize: 12, color: palette.slate500 },
  arrow: { fontSize: 16, color: palette.slate400, marginLeft: 8 },
});
