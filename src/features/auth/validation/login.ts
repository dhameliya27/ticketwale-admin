import type { Credentials } from '../types';

export function getLoginErrors({ email, password }: Pick<Credentials, 'email' | 'password'>) {
  const errors: Partial<Record<'email' | 'password', string>> = {};
  if (!email) {
    errors.email = 'Email address is required.';
  } else if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (new TextEncoder().encode(password).length > 72) {
    errors.password = 'Enter a password up to 72 bytes.';
  }
  return errors;
}
