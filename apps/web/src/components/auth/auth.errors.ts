import axios from 'axios';

type AuthErrorKey =
  | 'invalidCredentials'
  | 'emailTaken'
  | 'emailNotVerified'
  | 'rateLimited'
  | 'generic';

const STATUS_MAP: Record<number, AuthErrorKey> = {
  401: 'invalidCredentials',
  403: 'emailNotVerified',
  409: 'emailTaken',
  429: 'rateLimited',
};

export function authErrorKey(error: unknown): AuthErrorKey {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (status && STATUS_MAP[status]) return STATUS_MAP[status];
  }
  return 'generic';
}
