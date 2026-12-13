import { hasErrors, validateLogin, validateRegister } from '../authValidation';

describe('validateLogin', () => {
  it('accepts an identifier and a password of 6+ characters', () => {
    const errors = validateLogin({ identifier: 'visitor', email: '', password: 'secret1' });
    expect(hasErrors(errors)).toBe(false);
  });

  it('requires identifier and password', () => {
    const errors = validateLogin({ identifier: '  ', email: '', password: '' });
    expect(errors.identifier).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('rejects a short password', () => {
    const errors = validateLogin({ identifier: 'visitor', email: '', password: '12345' });
    expect(errors.password).toBeDefined();
  });
});

describe('validateRegister', () => {
  const valid = { identifier: 'visitor', email: 'visitor@example.com', password: 'secret1' };

  it('accepts valid input', () => {
    expect(hasErrors(validateRegister(valid))).toBe(false);
  });

  it('requires a well-formed email', () => {
    expect(validateRegister({ ...valid, email: '' }).email).toBeDefined();
    expect(validateRegister({ ...valid, email: 'not-an-email' }).email).toBeDefined();
  });

  it('requires a username of at least 3 characters', () => {
    expect(validateRegister({ ...valid, identifier: 'ab' }).identifier).toBeDefined();
  });
});
