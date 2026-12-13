import React, { useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AuthFormCard } from '../components/auth/auth-form-card';
import { AuthHeader } from '../components/auth/auth-header';
import { palette } from '../constants/palette';
import { useAuthForm } from '../hooks/use-auth-form';

export default function LoginScreen() {
  const router = useRouter();
  const goHome = useCallback(() => router.replace('/home'), [router]);
  const form = useAuthForm(goHome);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AuthHeader />

        {form.generalError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{form.generalError}</Text>
          </View>
        ) : null}

        <AuthFormCard
          values={form.values}
          errors={form.errors}
          isLoading={form.isLoading}
          onChangeField={form.setField}
          onLogin={form.submitLogin}
          onRegister={form.submitRegister}
          onForgotPassword={form.showForgotPassword}
          // A guest is not authenticated; content and beacons work without login.
          onGuest={goHome}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.navy },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  errorBanner: {
    backgroundColor: palette.redSoft,
    borderLeftWidth: 4,
    borderLeftColor: palette.redBright,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorBannerText: { color: palette.red, fontSize: 14, fontWeight: '500' },
});
