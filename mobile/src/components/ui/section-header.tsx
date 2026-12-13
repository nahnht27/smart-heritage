import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette } from '../../constants/palette';

export function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, marginTop: 20, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '800', color: palette.slate800 },
  subtitle: { fontSize: 12, color: palette.slate500, marginTop: 2 },
});
