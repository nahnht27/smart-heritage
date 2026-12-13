import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SiteCard } from '../components/map/site-card';
import { EmptyView, ErrorView, LoadingView } from '../components/ui/state-views';
import { palette } from '../constants/palette';
import { useHeritageSites } from '../hooks/use-heritage-sites';
import { buildMapsUrl } from '../utils/maps';

export default function MapScreen() {
  const router = useRouter();
  const { sites, isLoading, error, retry } = useHeritageSites();

  const openMap = async (site: (typeof sites)[number]) => {
    try {
      await Linking.openURL(buildMapsUrl(site));
    } catch {
      Alert.alert('Không mở được bản đồ', 'Vui lòng kiểm tra kết nối mạng hoặc ứng dụng bản đồ.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Địa điểm Di sản</Text>
      <Text style={styles.note}>
        Chỉ đường mở bằng Google Maps và cần kết nối mạng. Trong khu di tích, ứng dụng nhận
        diện hiện vật qua iBeacon.
      </Text>

      {isLoading ? (
        <LoadingView />
      ) : error ? (
        <ErrorView message={error} onRetry={retry} />
      ) : sites.length === 0 ? (
        <EmptyView message="Chưa có dữ liệu di sản" />
      ) : (
        <View style={styles.list}>
          {sites.map((site) => (
            <SiteCard
              key={site.id}
              site={site}
              onOpenMap={() => openMap(site)}
              onViewArtifacts={() =>
                router.push({
                  pathname: '/artifact_list',
                  params: { siteId: String(site.id) },
                })
              }
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: palette.slate800 },
  note: { fontSize: 12, color: palette.slate500, marginTop: 4, marginBottom: 16, lineHeight: 18 },
  list: { gap: 12 },
});
