import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { Multimedia } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { RemoteImage } from '../remote-image';

/** Related images, with the credit line open image licences require. */
export function ImageGallery({
  images,
  fallbackLabel,
}: {
  images: Multimedia[];
  fallbackLabel: string;
}) {
  if (images.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <Text style={styles.title}>Hình ảnh liên quan</Text>
      <View style={styles.row}>
        {images.map((image) => (
          <TouchableOpacity key={image.id} style={styles.thumb} onPress={() => {}}>
            <RemoteImage
              uri={image.url}
              style={styles.image}
              accessibilityLabel={image.title ?? fallbackLabel}
            />
          </TouchableOpacity>
        ))}
      </View>
      {images.map((image, index) =>
        image.title ? (
          <Text key={image.id} style={styles.caption}>
            {index + 1}. {image.title}
          </Text>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, marginVertical: 12 },
  title: { fontSize: 16, fontWeight: '700', color: palette.slate800, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  thumb: {
    width: 110,
    height: 110,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.slate200,
  },
  image: { width: '100%', height: '100%' },
  caption: { fontSize: 11, color: palette.slate500, marginBottom: 2 },
});
