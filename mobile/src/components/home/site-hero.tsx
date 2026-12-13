import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { HeritageSite } from '../../services/heritageApi';
import { palette } from '../../constants/palette';
import { EmptyView, ErrorView, LoadingView } from '../ui/state-views';

interface SiteHeroProps {
  site: HeritageSite | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

/** Landing banner with the heritage site name, description and address. */
export function SiteHero({ site, isLoading, error, onRetry }: SiteHeroProps) {
  if (isLoading) {
    return (
      <View style={styles.banner}>
        <LoadingView message="Đang tải nội dung..." tone="dark" />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.banner}>
        <ErrorView message={error} onRetry={onRetry} tone="dark" />
      </View>
    );
  }
  if (!site) {
    return (
      <View style={styles.banner}>
        <EmptyView message="Chưa có dữ liệu di sản" tone="dark" />
      </View>
    );
  }

  return (
    <View style={styles.banner}>
      <View style={styles.overlay}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Khu Di tích Lịch sử</Text>
        </View>
        <Text style={styles.name}>{site.name}</Text>
        <Text style={styles.tagline}>{site.description || ''}</Text>
        <Text style={styles.address}>📍 {site.address}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    height: 220,
    backgroundColor: palette.navy,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  overlay: { padding: 16 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: palette.amber,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  badgeText: {
    color: palette.white,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  name: { fontSize: 22, fontWeight: '800', color: palette.white, marginBottom: 4 },
  tagline: { fontSize: 13, color: palette.slate200, marginBottom: 8 },
  address: { fontSize: 11, color: palette.slate300 },
});
