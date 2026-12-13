import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Artifact } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { RemoteImage } from '../remote-image';

interface ArtifactCardProps {
  artifact: Pick<Artifact, 'id' | 'name' | 'description' | 'imageUrl' | 'siteName'>;
  onPress: () => void;
  /** `featured` is a tall card (home); `row` is a compact list item. */
  variant?: 'featured' | 'row';
}

export function ArtifactCard({ artifact, onPress, variant = 'row' }: ArtifactCardProps) {
  const isFeatured = variant === 'featured';

  return (
    <TouchableOpacity
      style={[styles.card, isFeatured ? null : styles.cardRow]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <RemoteImage
        uri={artifact.imageUrl}
        style={isFeatured ? styles.imageFeatured : styles.imageRow}
        accessibilityLabel={artifact.name}
      />
      <View style={isFeatured ? styles.bodyFeatured : styles.bodyRow}>
        <Text style={styles.badge}>{artifact.siteName || 'Di sản'}</Text>
        <Text style={isFeatured ? styles.nameFeatured : styles.nameRow}>{artifact.name}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {artifact.description}
        </Text>
        {isFeatured ? <Text style={styles.link}>Xem thông tin chi tiết →</Text> : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.white,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.slate200,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardRow: { flexDirection: 'row' },
  imageFeatured: { width: '100%', height: 140, backgroundColor: palette.slate200 },
  imageRow: { width: 100, height: 110, backgroundColor: palette.slate200 },
  bodyFeatured: { padding: 14 },
  bodyRow: { flex: 1, padding: 12, justifyContent: 'center' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.amberSoft,
    color: palette.amber,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 6,
  },
  nameFeatured: { fontSize: 16, fontWeight: '700', color: palette.slate900, marginBottom: 4 },
  nameRow: { fontSize: 15, fontWeight: '700', color: palette.slate900, marginBottom: 3 },
  description: { fontSize: 12, color: palette.slate600, lineHeight: 17, marginBottom: 4 },
  link: { fontSize: 12, fontWeight: '700', color: palette.blue, marginTop: 4 },
});
