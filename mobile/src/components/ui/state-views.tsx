import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { palette } from '../../constants/palette';
import { AppButton } from './app-button';

type Tone = 'light' | 'dark';

/** Centered spinner for a screen or section that is still loading. */
export function LoadingView({ message, tone = 'light' }: { message?: string; tone?: Tone }) {
  return (
    <View testID="loading-container" style={styles.centered}>
      <ActivityIndicator size="large" color={palette.amber} />
      {message ? <Text style={[styles.message, toneText[tone]]}>{message}</Text> : null}
    </View>
  );
}

export function ErrorView({
  message,
  onRetry,
  tone = 'light',
}: {
  message: string;
  onRetry: () => void;
  tone?: Tone;
}) {
  return (
    <View style={styles.centered}>
      <Text style={[styles.errorText, tone === 'dark' ? styles.errorOnDark : null]}>
        {message}
      </Text>
      <AppButton label="Thử lại" onPress={onRetry} size="compact" />
    </View>
  );
}

export function EmptyView({ message, tone = 'light' }: { message: string; tone?: Tone }) {
  return (
    <View style={styles.centered}>
      <Text style={[styles.message, toneText[tone]]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  errorText: {
    fontSize: 14,
    color: palette.red,
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '600',
  },
  errorOnDark: { color: '#FCA5A5' },
  message: { fontSize: 16, fontWeight: '600', marginTop: 10 },
  lightText: { color: palette.slate500 },
  darkText: { color: palette.slate300 },
});

const toneText = { light: styles.lightText, dark: styles.darkText };
