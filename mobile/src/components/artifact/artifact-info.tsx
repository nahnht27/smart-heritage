import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Artifact } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { AppButton } from '../ui/app-button';

interface ArtifactInfoProps {
  artifact: Artifact;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export function ArtifactInfo({ artifact, isFavorite, onToggleFavorite }: ArtifactInfoProps) {
  return (
    <View style={styles.content}>
      <Text style={styles.badge}>{artifact.siteName || 'Di sản'}</Text>
      <Text style={styles.title}>{artifact.name}</Text>

      <AppButton
        label={isFavorite ? '★ Đã lưu vào yêu thích' : '☆ Lưu vào yêu thích'}
        onPress={onToggleFavorite}
        variant={isFavorite ? 'primary' : 'outline'}
        size="compact"
        style={styles.favorite}
      />

      {artifact.address ? (
        <View style={styles.location}>
          <Text style={styles.locationIcon}>📍</Text>
          <View style={styles.locationText}>
            <Text style={styles.locationLabel}>Vị trí trưng bày:</Text>
            <Text style={styles.locationValue}>{artifact.address}</Text>
          </View>
        </View>
      ) : null}

      <Text style={styles.sectionHeader}>Mô tả hiện vật</Text>
      <Text style={styles.description}>{artifact.description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.amberSoft,
    color: palette.amber,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  title: { fontSize: 24, fontWeight: '800', color: palette.slate900, marginBottom: 12 },
  favorite: { alignSelf: 'flex-start', marginBottom: 16 },
  location: {
    backgroundColor: palette.white,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: palette.slate200,
  },
  locationIcon: { fontSize: 20, marginRight: 10 },
  locationText: { flex: 1 },
  locationLabel: { fontSize: 11, color: palette.slate500, fontWeight: '600' },
  locationValue: { fontSize: 13, color: palette.slate800, fontWeight: '700', marginTop: 2 },
  sectionHeader: { fontSize: 16, fontWeight: '700', color: palette.slate800, marginBottom: 8 },
  description: { fontSize: 15, lineHeight: 24, color: palette.slate700, marginBottom: 24 },
});
