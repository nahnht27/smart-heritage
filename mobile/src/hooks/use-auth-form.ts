import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { authApi } from '../services/authApi';
import {
  hasErrors,
  validateLogin,
  validateRegister,
  type AuthFormErrors,
  type AuthFormValues,
} from '../utils/authValidation';

const EMPTY_VALUES: AuthFormValues = { identifier: '', email: '', password: '' };

/** State and submit logic of the login / register form. */
export function useAuthForm(onLoggedIn: () => void) {
  const [values, setValues] = useState<AuthFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<AuthFormErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const setField = useCallback((field: keyof AuthFormValues, text: string) => {
    setValues((current) => ({ ...current, [field]: text }));
    // Editing a field clears its own error only.
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current,
    );
  }, []);

  const submitLogin = useCallback(async () => {
    setGeneralError(null);

    const found = validateLogin(values);
    setErrors(found);
    if (hasErrors(found)) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await authApi.login({
        username: values.identifier.trim(),
        password: values.password,
      });

      if (!result.ok || !result.data?.accessToken) {
        setGeneralError(result.error || 'Đăng nhập không thành công. Vui lòng thử lại.');
        return;
      }
      onLoggedIn();
    } catch (error: unknown) {
      setGeneralError(
        error instanceof Error && error.message
          ? error.message
          : 'Đăng nhập không thành công. Vui lòng thử lại sau.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [values, onLoggedIn]);

  const submitRegister = useCallback(async () => {
    setGeneralError(null);

    const found = validateRegister(values);
    setErrors(found);
    if (hasErrors(found)) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await authApi.register({
        username: values.identifier.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      if (!result.ok) {
        setGeneralError(result.error || 'Đăng ký không thành công. Vui lòng thử lại.');
        return;
      }

      Alert.alert(
        'Đăng ký thành công',
        `Tài khoản ${result.data?.username || values.identifier.trim()} đã được tạo. Vui lòng đăng nhập.`,
        [{ text: 'OK', style: 'cancel' }],
      );
    } catch (error: unknown) {
      setGeneralError(
        error instanceof Error && error.message
          ? error.message
          : 'Đăng ký không thành công. Vui lòng thử lại sau.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [values]);

  const showForgotPassword = useCallback(() => {
    Alert.alert(
      'Chưa hỗ trợ',
      'Chức năng quên mật khẩu chưa có API backend. Vui lòng liên hệ quản trị viên.',
    );
  }, []);

  return {
    values,
    errors,
    generalError,
    isLoading,
    setField,
    submitLogin,
    submitRegister,
    showForgotPassword,
  };
}
