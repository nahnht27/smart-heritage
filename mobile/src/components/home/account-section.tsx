import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import type { CurrentUser } from '../../hooks/use-current-user';
import { AppButton } from '../ui/app-button';

interface AccountSectionProps {
  user: CurrentUser | null;
  isLoading: boolean;
  onLogout: () => void;
  onSignIn: () => void;
  onOpenProfile: () => void;
}

export function AccountSection({
  user,
  isLoading,
  onLogout,
  onSignIn,
  onOpenProfile,
}: AccountSectionProps) {
  return (
    <View style={styles.section}>
      {isLoading ? (
        <ActivityIndicator />
      ) : user ? (
        <View style={styles.row}>
          <Text style={styles.greeting}>Xin chào, {user.username}</Text>
          <AppButton label="Hồ sơ" onPress={onOpenProfile} variant="outline" size="compact" />
          <AppButton label="Đăng xuất" onPress={onLogout} variant="subtle" size="compact" />
        </View>
      ) : (
        <AppButton
          label="← Đăng nhập / Đổi tài khoản"
          onPress={onSignIn}
          variant="subtle"
          size="compact"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 28, paddingHorizontal: 16, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  greeting: { fontSize: 13, color: '#1E293B', fontWeight: '600' },
});
