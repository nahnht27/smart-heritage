export interface AuthFormValues {
  identifier: string;
  email: string;
  password: string;
}

export type AuthFormErrors = Partial<Record<keyof AuthFormValues, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkPassword(password: string): string | undefined {
  if (!password) {
    return 'Vui lòng nhập mật khẩu';
  }
  if (password.length < 6) {
    return 'Mật khẩu phải chứa ít nhất 6 ký tự';
  }
  return undefined;
}

export function validateLogin(values: AuthFormValues): AuthFormErrors {
  const errors: AuthFormErrors = {};

  if (!values.identifier.trim()) {
    errors.identifier = 'Vui lòng nhập Email hoặc Tên đăng nhập';
  }
  const password = checkPassword(values.password);
  if (password) {
    errors.password = password;
  }

  return errors;
}

export function validateRegister(values: AuthFormValues): AuthFormErrors {
  const errors: AuthFormErrors = {};

  const username = values.identifier.trim();
  if (!username) {
    errors.identifier = 'Vui lòng nhập Tên đăng nhập';
  } else if (username.length < 3) {
    errors.identifier = 'Tên đăng nhập phải có ít nhất 3 ký tự';
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = 'Vui lòng nhập Email';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Định dạng email chưa hợp lệ';
  }

  const password = checkPassword(values.password);
  if (password) {
    errors.password = password;
  }

  return errors;
}

export function hasErrors(errors: AuthFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
