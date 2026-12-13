import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { ArtifactInfo } from '../components/artifact/artifact-info';
import { ImageGallery } from '../components/artifact/media-gallery';
import { MediaSection } from '../components/artifact/media-section';
import { RemoteImage } from '../components/remote-image';
import { AppButton } from '../components/ui/app-button';
import { ErrorView, LoadingView } from '../components/ui/state-views';
import { palette } from '../constants/palette';
import { useArtifactDetail } from '../hooks/use-artifact-detail';
import { useFavorite } from '../hooks/use-favorite';

export default function ArtifactDetailScreen() {
  const { id } = useLocalSearchParams();
  const artifactId = Array.isArray(id) ? id[0] : id;
  const isFocused = useIsFocused();

  const detail = useArtifactDetail(artifactId);
  const favorite = useFavorite(detail.artifact);

  if (detail.isLoading) {
    return <LoadingView />;
  }

  if (detail.error || !detail.artifact) {
    return <ErrorView message={detail.error || 'Không tìm thấy hiện vật'} onRetry={detail.retry} />;
  }

  const { artifact, media } = detail;
  const heroImageUrl = media.images.length > 0 ? media.images[0].url : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <RemoteImage uri={heroImageUrl} style={styles.hero} accessibilityLabel={artifact.name} />

      {detail.isMultimediaLoading ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={palette.amber} />
          <Text style={styles.statusText}>Đang tải nội dung multimedia...</Text>
        </View>
      ) : null}

      {detail.multimediaError ? (
        <View style={styles.statusBox}>
          <Text style={styles.errorText}>{detail.multimediaError}</Text>
          <AppButton
            label="Thử lại"
            onPress={detail.retryMultimedia}
            size="compact"
          />
        </View>
      ) : null}

      <ImageGallery images={media.images} fallbackLabel={artifact.name} />
      <MediaSection
        title="Thuyết minh"
        items={media.audio}
        activeMediaId={detail.activeMediaId}
        shouldPause={!isFocused}
        onActivate={detail.activateMedia}
        onAudioPlay={detail.recordAudioPlay}
      />
      <MediaSection
        title="Video giới thiệu"
        items={media.video}
        activeMediaId={detail.activeMediaId}
        shouldPause={!isFocused}
        onActivate={detail.activateMedia}
      />
      <MediaSection title="Nội dung khác" items={media.other} />

      <ArtifactInfo
        artifact={artifact}
        isFavorite={favorite.isFavorite}
        onToggleFavorite={favorite.toggle}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  content: { paddingBottom: 40 },
  hero: { width: '100%', height: 260, backgroundColor: palette.navy },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  statusBox: { alignItems: 'flex-start', gap: 8, paddingHorizontal: 16, marginTop: 12 },
  statusText: { color: palette.slate500, fontSize: 13, fontWeight: '600' },
  errorText: { color: palette.red, fontSize: 13, fontWeight: '600' },
});
