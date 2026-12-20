export const websiteApiPath = '/api/v1';
export const uploadApiPath = '/api/uploads';
export const authApiPath = websiteApiPath + '/auth';
export const backendOriginKey = 'VITE_API_BASE_URL';

export function parseBackendOrigin(value?: string) {
  const origin = value?.trim();
  if (!origin) {
    return { error: `Set ${backendOriginKey} to the backend HTTP or HTTPS origin in the admin environment.` };
  }

  try {
    const url = new URL(origin);
    if (/^https?:\/\/[^/?#\\\s]+\/?$/i.test(origin) && !url.username && !url.password && url.port !== '0') {
      return { origin: url.origin };
    }
  } catch {
    // Report one configuration message for malformed URLs and unsupported formats.
  }

  return { error: `${backendOriginKey} must be an HTTP or HTTPS origin without credentials, a path, a query, or a fragment.` };
}
