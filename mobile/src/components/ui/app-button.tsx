import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { palette } from '../../constants/palette';

type Variant = 'primary' | 'outline' | 'subtle';
type Size = 'regular' | 'compact';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** The one button style used across the visitor screens. */
export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'regular',
  loading = false,
  loadingLabel,
  disabled = false,
  style,
}: AppButtonProps) {
  const isInactive = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        size === 'compact' ? styles.compact : styles.regular,
        variantStyles[variant],
        isInactive ? styles.inactive : null,
        style,
      ]}
      onPress={onPress}
      disabled={isInactive}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {loading ? (
        <>
          <ActivityIndicator size="small" color={labelColors[variant]} />
          {loadingLabel ? (
            <Text style={[styles.label, { color: labelColors[variant] }]}>
              {loadingLabel}
            </Text>
          ) : null}
        </>
      ) : (
        <Text style={[styles.label, { color: labelColors[variant] }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const labelColors: Record<Variant, string> = {
  primary: palette.white,
  outline: palette.amber,
  subtle: palette.slate600,
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  regular: { minHeight: 48, borderRadius: 10, paddingHorizontal: 18 },
  compact: { borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  inactive: { opacity: 0.65 },
  label: { fontSize: 15, fontWeight: '700' },
});

const variantStyles = StyleSheet.create({
  primary: { backgroundColor: palette.amber },
  outline: {
    backgroundColor: palette.white,
    borderWidth: 1.5,
    borderColor: palette.amber,
  },
  subtle: { backgroundColor: palette.slate100 },
});
