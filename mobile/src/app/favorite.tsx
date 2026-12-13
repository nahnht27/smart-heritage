import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ListRow } from '../components/ui/list-row';
import { palette } from '../constants/palette';
import { useVisitorHistory } from '../hooks/use-visitor-history';
import { formatDateTime } from '../utils/formatDate';

export default function FavoriteScreen() {
  const router = useRouter();
  const { favorites, history } = useVisitorHistory();

  const openArtifact = (artifactId: number, artifactName: string) =>
    router.push({
      pathname: '/artifact_detail',
      params: { id: String(artifactId), name: artifactName },
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.note}>Dữ liệu được lưu trên thiết bị này, không gửi lên máy chủ.</Text>

      <View style={styles.section}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>⭐ Hiện vật Yêu thích</Text>
          <Text style={styles.count}>{favorites.length}</Text>
        </View>
        {favorites.length === 0 ? (
          <Text style={styles.empty}>
            Chưa có hiện vật yêu thích. Mở một hiện vật và chọn “Lưu vào yêu thích”.
          </Text>
        ) : (
          favorites.map((item) => (
            <ListRow
              key={item.artifactId}
              title={item.artifactName}
              meta={`Đã lưu: ${formatDateTime(item.savedAt)}`}
              onPress={() => openArtifact(item.artifactId, item.artifactName)}
            />
          ))
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>🕒 Lịch sử Tham quan</Text>
          <Text style={styles.count}>{history.length}</Text>
        </View>
        {history.length === 0 ? (
          <Text style={styles.empty}>Bạn chưa tham quan hiện vật nào.</Text>
        ) : (
          history.map((item) => (
            <ListRow
              key={item.id}
              title={item.artifactName}
              badge={item.type === 'BEACON_TRIGGER' ? '📡 Qua iBeacon' : '👆 Xem thủ công'}
              meta={formatDateTime(item.visitedAt)}
              onPress={() => openArtifact(item.artifactId, item.artifactName)}
            />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  content: { padding: 16, paddingBottom: 32 },
  note: { fontSize: 12, color: palette.slate500, marginBottom: 16 },
  section: { marginBottom: 24 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: palette.slate800 },
  count: {
    backgroundColor: palette.slate200,
    color: palette.slate600,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: 'hidden',
  },
  empty: { fontSize: 13, color: palette.slate500, lineHeight: 19 },
});
