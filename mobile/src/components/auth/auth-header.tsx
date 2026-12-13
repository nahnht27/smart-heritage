import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { palette } from '../../constants/palette';

export function AuthHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.logoBadge}>
        <Text style={styles.logoIcon}>🏛️</Text>
      </View>
      <Text style={styles.title}>Smart Heritage</Text>
      <Text style={styles.subtitle}>Cổng thông tin & Trải nghiệm Di sản Văn hóa</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginBottom: 24 },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: palette.slate800,
    borderWidth: 1,
    borderColor: palette.amber,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: palette.amber,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  logoIcon: { fontSize: 32 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: palette.slate50,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: palette.slate400,
    marginTop: 4,
    textAlign: 'center',
  },
});
