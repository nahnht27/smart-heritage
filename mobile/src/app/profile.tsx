import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/ui/app-button';
import { ErrorView, LoadingView } from '../components/ui/state-views';
import { palette } from '../constants/palette';
import { useProfile } from '../hooks/use-profile';
import { LANGUAGE_OPTIONS } from '../services/profileApi';

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const state = useProfile();

  if (state.isLoading) {
    return <LoadingView />;
  }
  if (!state.profile) {
    return <ErrorView message={state.error || 'Không có hồ sơ'} onRetry={state.retry} />;
  }

  const { profile } = state;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Hồ sơ cá nhân</Text>

      <View style={styles.card}>
        <InfoRow label="Tên đăng nhập" value={profile.username} />
        <InfoRow label="Email" value={profile.email} />
        <InfoRow label="Vai trò" value={profile.role} />
      </View>

      <Text style={styles.sectionTitle}>Ngôn ngữ ưa thích</Text>
      <View style={styles.languages}>
        {LANGUAGE_OPTIONS.map((option) => (
          <AppButton
            key={option.id}
            label={option.label}
            onPress={() => state.chooseLanguage(option.id)}
            variant={profile.preferredLanguageId === option.id ? 'primary' : 'outline'}
            size="compact"
            disabled={state.isSaving}
          />
        ))}
      </View>
      <Text style={styles.note}>
        Lựa chọn được lưu vào tài khoản. Nội dung hiện vật hiện mới có tiếng Việt; bản dịch sẽ
        được áp dụng khi quản trị viên bổ sung.
      </Text>

      {state.message ? <Text style={styles.success}>{state.message}</Text> : null}
      {state.error ? <Text style={styles.error}>{state.error}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  content: { padding: 16, paddingBottom: 32 },
  title: { fontSize: 22, fontWeight: '800', color: palette.slate800, marginBottom: 16 },
  card: {
    backgroundColor: palette.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: palette.slate200,
    marginBottom: 24,
    gap: 12,
  },
  infoRow: { gap: 2 },
  infoLabel: { fontSize: 11, color: palette.slate500, fontWeight: '600' },
  infoValue: { fontSize: 15, color: palette.slate900, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: palette.slate800, marginBottom: 10 },
  languages: { flexDirection: 'row', gap: 10 },
  note: { fontSize: 12, color: palette.slate500, lineHeight: 18, marginTop: 10 },
  success: { color: '#15803D', fontSize: 13, fontWeight: '600', marginTop: 12 },
  error: { color: palette.red, fontSize: 13, fontWeight: '600', marginTop: 12 },
});
