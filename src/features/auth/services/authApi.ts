import { authApiPath } from '../../../config/api';
import { WEBSITE_ROLES } from '../../../constants/roles';
import { ApiError as AuthApiError, request } from '../../../services/apiClient';
import type { AdminUser, Credentials, Organization } from '../types';

export { AuthApiError };

const authRequest = <T,>(path: string, options?: RequestInit) => request<T>(authApiPath + path, options);

export async function getCurrentUser(signal?: AbortSignal): Promise<AdminUser> {
  const user = await authRequest<AdminUser>('/currentUser', { signal }).catch((error: unknown) => {
    if (error instanceof AuthApiError && error.status === 404) {
      throw new AuthApiError('Website authentication is unavailable at the configured backend. Check the V1 settings.', 503);
    }
    throw error;
  });
  const isSuperAdmin = user?.role === WEBSITE_ROLES.SUPER_ADMIN && user.organization === null;
  const isOrganizer = user?.role === WEBSITE_ROLES.ORGANIZER &&
    typeof user.organization?.name === 'string' && /^[a-f0-9]{24}$/.test(user.organization.id);

  if (typeof user?.name !== 'string' || (!isSuperAdmin && !isOrganizer)) {
    throw new AuthApiError('The session could not be confirmed.', 503);
  }
  return user;
}

export async function login(credentials: Credentials) {
  if (!window.isSecureContext) {
    throw new AuthApiError('Open the admin site in a secure browser context to sign in.', 403);
  }
  await authRequest<AdminUser>('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  return getCurrentUser();
}

export async function logout() {
  await authRequest<void>('/session', { method: 'DELETE' });
}

export function getOrganizations(cursor: string | null, signal: AbortSignal) {
  const query = cursor ? '?' + new URLSearchParams({ cursor }) : '';
  return authRequest<{ items: Organization[]; nextCursor: string | null }>('/organizations' + query, { signal });
}
