import React, { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, Text, View } from 'react-native';
import { palette } from '../../constants/palette';
import { inputStyles } from './input-styles';

interface PasswordInputProps {
  value: string;
  onChangeText: (text: string) => void;
  hasError?: boolean;
  editable?: boolean;
}

/** Password field with a show / hide toggle. */
export function PasswordInput({
  value,
  onChangeText,
  hasError = false,
  editable = true,
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <View style={styles.wrapper}>
      <TextInput
        style={[
          inputStyles.input,
          styles.withToggle,
          hasError ? inputStyles.inputError : null,
        ]}
        placeholder="Nhập ít nhất 6 ký tự"
        placeholderTextColor={palette.slate400}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!isVisible}
        autoCapitalize="none"
        editable={editable}
      />
      <TouchableOpacity
        style={styles.toggle}
        onPress={() => setIsVisible((current) => !current)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      >
        <Text style={styles.toggleIcon}>{isVisible ? '👁️' : '🙈'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', justifyContent: 'center' },
  withToggle: { paddingRight: 45 },
  toggle: {
    position: 'absolute',
    right: 12,
    height: 48,
    justifyContent: 'center',
  },
  toggleIcon: { fontSize: 18 },
});
