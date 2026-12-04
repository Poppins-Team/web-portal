import { ENV } from '@/lib/env';
import { getAccessToken, refreshAccessToken } from '@/lib/supabase';
import { ApiError, parseApiError } from './errors';
import { buildQueryString } from './mappers';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  /** Si es true genera un UUID automáticamente; si es string usa ese valor. */
  idempotencyKey?: boolean | string;
  /** Omite el header Authorization (útil para endpoints públicos como /registro/empresa). */
  skipAuth?: boolean;
  /** Evita reintento automático en 401. */
  skipAuthRetry?: boolean;
  signal?: AbortSignal;
}

type SessionExpiredListener = (error: ApiError) => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onApiSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifySessionExpired(error: ApiError): void {
  sessionExpiredListeners.forEach((listener) => {
    try {
      listener(error);
    } catch {
      // ignore listener errors
    }
  });
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function performRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  responseType: 'json' | 'text' = 'json'
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${ENV.API_BASE_URL}${normalizedPath}${buildQueryString(options.query)}`;
  const correlationId = generateUuid();

  const buildHeaders = (token: string | null): Record<string, string> => {
    const headers: Record<string, string> = {
      'X-Correlation-Id': correlationId,
      ...(options.headers || {}),
    };

    if (token && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (options.idempotencyKey) {
      headers['Idempotency-Key'] =
        typeof options.idempotencyKey === 'string'
          ? options.idempotencyKey
          : generateUuid();
    }

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    return headers;
  };

  const execute = async (token: string | null): Promise<Response> => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const init: RequestInit = {
      method,
      headers: buildHeaders(token),
      signal: options.signal,
    };
    if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      init.body = isFormData ? (body as FormData) : JSON.stringify(body);
    }
    return fetch(url, init);
  };

  const token = options.skipAuth ? null : await getAccessToken();
  let response = await execute(token);

  // En 401 intenta refrescar el token de Supabase una vez y reintentar la petición.
  if (response.status === 401 && !options.skipAuth && !options.skipAuthRetry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await execute(refreshed);
    }
  }

  const responseCorrelationId = response.headers.get('X-Correlation-Id') || correlationId;

  if (!response.ok) {
    let errorBody: unknown = null;
    try {
      const contentType = response.headers.get('Content-Type') || '';
      if (contentType.includes('application/json')) {
        errorBody = await response.json();
      } else {
        const text = await response.text();
        errorBody = text ? { error: { mensaje: text } } : null;
      }
    } catch {
      errorBody = null;
    }

    const apiError = parseApiError(response.status, errorBody, responseCorrelationId);
    if (apiError.status === 401 && !options.skipAuth) {
      notifySessionExpired(apiError);
    }
    throw apiError;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (responseType === 'text') {
    return (await response.text()) as T;
  }

  const contentType = response.headers.get('Content-Type') || '';
  if (!contentType.includes('application/json')) {
    return (await response.text()) as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    performRequest<T>('GET', path, undefined, options, 'json'),
  getText: (path: string, options?: RequestOptions) =>
    performRequest<string>('GET', path, undefined, options, 'text'),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    performRequest<T>('POST', path, body, options, 'json'),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    performRequest<T>('PATCH', path, body, options, 'json'),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    performRequest<T>('PUT', path, body, options, 'json'),
  delete: <T>(path: string, options?: RequestOptions) =>
    performRequest<T>('DELETE', path, undefined, options, 'json'),
};
