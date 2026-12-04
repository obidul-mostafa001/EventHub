const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors: Array<{ field?: string; message: string }>;
  public readonly data?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    errors: Array<{ field?: string; message: string }> = [],
    data?: unknown,
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.data = data;
  }
}

async function refreshSessionToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'EventHub-Client',
          },
        });
        if (!res.ok) {
          inMemoryAccessToken = null;
          return null;
        }
        const json = await res.json();
        const nextToken = json?.data?.accessToken ?? null;
        inMemoryAccessToken = nextToken;
        return nextToken;
      } catch {
        inMemoryAccessToken = null;
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;
  const isFormData = rest.body instanceof FormData;

  const makeHeaders = (token: string | null) => {
    const hdrs: Record<string, string> = {
      'X-Requested-With': 'EventHub-Client',
      ...(customHeaders as Record<string, string> | undefined),
    };
    if (!isFormData && !hdrs['Content-Type']) {
      hdrs['Content-Type'] = 'application/json';
    }
    if (token) {
      hdrs['Authorization'] = `Bearer ${token}`;
    }
    return hdrs;
  };

  let res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    credentials: 'include',
    headers: makeHeaders(inMemoryAccessToken),
  });

  if (
    res.status === 401 &&
    !skipAuthRefresh &&
    !path.startsWith('/api/v1/auth/login') &&
    !path.startsWith('/api/v1/auth/register') &&
    !path.startsWith('/api/v1/auth/refresh')
  ) {
    const newToken = await refreshSessionToken();
    if (newToken) {
      res = await fetch(`${BASE_URL}${path}`, {
        ...rest,
        credentials: 'include',
        headers: makeHeaders(newToken),
      });
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!res.ok) {
      throw new ApiError(res.status, 'REQUEST_FAILED', 'Request failed.');
    }
    return (await res.text()) as unknown as T;
  }

  const payload = await res.json();
  if (!res.ok || payload?.success === false) {
    throw new ApiError(
      res.status,
      payload?.code || 'API_ERROR',
      payload?.message || 'Operation failed.',
      payload?.errors || [],
      payload?.data,
    );
  }

  return payload.data as T;
}

export async function tryRefreshToken() {
  return refreshSessionToken();
}

export function getApiBaseUrl() {
  return BASE_URL;
}
