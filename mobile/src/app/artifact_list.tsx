import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArtifactCard } from '../components/artifact/artifact-card';
import { EmptyView, ErrorView, LoadingView } from '../components/ui/state-views';
import { palette } from '../constants/palette';
import { useArtifactList } from '../hooks/use-artifact-list';

export default function ArtifactListScreen() {
  const router = useRouter();
  const { siteId } = useLocalSearchParams();
  const resolvedSiteId = Array.isArray(siteId) ? siteId[0] : siteId;
  const list = useArtifactList(resolvedSiteId);

  const subtitle = list.isLoading
    ? 'Đang tải danh sách hiện vật...'
    : `${list.filtered.length} hiện vật${resolvedSiteId ? ' tại khu di sản' : ''}`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Danh mục Hiện vật</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {!list.isLoading && !list.error && list.artifacts.length > 0 ? (
        <TextInput
          style={styles.search}
          value={list.search}
          onChangeText={list.setSearch}
          placeholder="Tìm kiếm hiện vật..."
          placeholderTextColor={palette.slate400}
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Tìm kiếm hiện vật"
        />
      ) : null}

      {list.isLoading ? (
        <LoadingView />
      ) : list.error ? (
        <ErrorView message={list.error} onRetry={list.retry} />
      ) : list.artifacts.length === 0 ? (
        <EmptyView message="Chưa có hiện vật nào được hiển thị" />
      ) : list.filtered.length === 0 ? (
        <EmptyView message="Không tìm thấy hiện vật phù hợp" />
      ) : (
        <View style={styles.list}>
          {list.filtered.map((artifact) => (
            <ArtifactCard
              key={artifact.id}
              artifact={artifact}
              onPress={() =>
                router.push({
                  pathname: '/artifact_detail',
                  params: { id: String(artifact.id), name: artifact.name },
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
  header: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800', color: palette.slate800 },
  subtitle: { fontSize: 13, color: palette.slate500, marginTop: 4 },
  search: {
    backgroundColor: palette.white,
    borderColor: palette.slate200,
    borderRadius: 10,
    borderWidth: 1,
    color: palette.slate800,
    fontSize: 14,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  list: { gap: 12 },
});
