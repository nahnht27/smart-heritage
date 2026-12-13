import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { HeritageSite } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { AppButton } from '../ui/app-button';

interface SiteCardProps {
  site: HeritageSite;
  onOpenMap: () => void;
  onViewArtifacts: () => void;
}

export function SiteCard({ site, onOpenMap, onViewArtifacts }: SiteCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{site.name}</Text>
      {site.address ? <Text style={styles.address}>📍 {site.address}</Text> : null}
      {site.description ? (
        <Text style={styles.description} numberOfLines={3}>
          {site.description}
        </Text>
      ) : null}
      <View style={styles.actions}>
        <AppButton label="Mở Google Maps" onPress={onOpenMap} size="compact" />
        <AppButton
          label="Xem hiện vật"
          onPress={onViewArtifacts}
          variant="outline"
          size="compact"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.slate200,
  },
  name: { fontSize: 17, fontWeight: '800', color: palette.slate900 },
  address: { fontSize: 13, color: palette.slate700, marginTop: 6 },
  description: { fontSize: 13, color: palette.slate600, lineHeight: 19, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});
