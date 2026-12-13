import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { palette } from '../../constants/palette';
import type { AuthFormErrors, AuthFormValues } from '../../utils/authValidation';
import { AppButton } from '../ui/app-button';
import { inputStyles } from './input-styles';
import { PasswordInput } from './password-input';

interface AuthFormCardProps {
  values: AuthFormValues;
  errors: AuthFormErrors;
  isLoading: boolean;
  onChangeField: (field: keyof AuthFormValues, text: string) => void;
  onLogin: () => void;
  onRegister: () => void;
  onForgotPassword: () => void;
  onGuest: () => void;
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

/** Login / register form with the guest entry option. */
export function AuthFormCard({
  values,
  errors,
  isLoading,
  onChangeField,
  onLogin,
  onRegister,
  onForgotPassword,
  onGuest,
}: AuthFormCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Đăng nhập dành cho Khách tham quan</Text>
      <Text style={styles.subtitle}>
        Đăng nhập để lưu lại lịch sử tham quan và hiện vật yêu thích của bạn
      </Text>

      <Field label="Email hoặc Tên đăng nhập" error={errors.identifier}>
        <TextInput
          style={[inputStyles.input, errors.identifier ? inputStyles.inputError : null]}
          placeholder="ví dụ: visitor@example.com"
          placeholderTextColor={palette.slate400}
          value={values.identifier}
          onChangeText={(text) => onChangeField('identifier', text)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          editable={!isLoading}
        />
      </Field>

      <Field label="Email (bắt buộc khi đăng ký)" error={errors.email}>
        <TextInput
          style={[inputStyles.input, errors.email ? inputStyles.inputError : null]}
          placeholder="ví dụ: visitor@example.com"
          placeholderTextColor={palette.slate400}
          value={values.email}
          onChangeText={(text) => onChangeField('email', text)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          editable={!isLoading}
        />
      </Field>

      <Field label="Mật khẩu" error={errors.password}>
        <PasswordInput
          value={values.password}
          onChangeText={(text) => onChangeField('password', text)}
          hasError={Boolean(errors.password)}
          editable={!isLoading}
        />
      </Field>

      <AppButton
        label="Đăng nhập"
        onPress={onLogin}
        loading={isLoading}
        loadingLabel="Đang xác thực..."
        style={styles.primaryAction}
      />
      <AppButton
        label="Đăng ký tài khoản mới"
        onPress={onRegister}
        variant="outline"
        disabled={isLoading}
        style={styles.secondaryAction}
      />

      <TouchableOpacity
        style={styles.forgot}
        onPress={onForgotPassword}
        disabled={isLoading}
        activeOpacity={0.7}
      >
        <Text style={styles.forgotText}>Quên mật khẩu?</Text>
      </TouchableOpacity>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>HOẶC</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        style={styles.guest}
        onPress={onGuest}
        disabled={isLoading}
        activeOpacity={0.7}
      >
        <Text style={styles.guestText}>Tiếp tục với tư cách Khách tham quan →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  title: { fontSize: 18, fontWeight: '700', color: palette.slate800, marginBottom: 6 },
  subtitle: { fontSize: 13, color: palette.slate500, marginBottom: 20, lineHeight: 18 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: palette.slate700, marginBottom: 6 },
  fieldError: { color: palette.redBright, fontSize: 12, marginTop: 4, fontWeight: '500' },
  primaryAction: { marginTop: 8 },
  secondaryAction: { marginTop: 8 },
  forgot: { marginTop: 10, alignItems: 'center' },
  forgotText: { fontSize: 12, color: palette.amber, fontWeight: '600' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: 1, backgroundColor: palette.slate200 },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: palette.slate400,
    fontWeight: '600',
  },
  guest: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: palette.slate300,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: palette.white,
  },
  guestText: { color: palette.slate800, fontSize: 14, fontWeight: '600' },
});
