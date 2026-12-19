import { entorno } from '@/config/entorno';
import { getAccessToken, refreshAccessToken, signOutSupabase } from '@/lib/supabase';
import { ApiError, parseApiError } from './errors';
import { buildQueryString } from './mappers';

export const TIEMPO_MAXIMO_MS = 20_000;

export interface RequestOptions {
  query?: Record<string, string | number | boolean | readonly number[] | undefined | null>;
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

function createTimeoutSignal(externalSignal?: AbortSignal): {
  signal: AbortSignal | undefined;
  cleanup: () => void;
} {
  if (typeof AbortController === 'undefined') {
    return { signal: undefined, cleanup: () => {} };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIEMPO_MAXIMO_MS);
  // La cancelación de quien llama se suma al tiempo máximo.
  const cancelar = () => controller.abort();
  if (externalSignal?.aborted) cancelar();
  externalSignal?.addEventListener('abort', cancelar);
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', cancelar);
    },
  };
}

async function performRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
  responseType: 'json' | 'text' = 'json'
): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${entorno.apiBaseUrl}${normalizedPath}${buildQueryString(options.query)}`;
  const correlationId = `web-${generateUuid().slice(0, 18)}`;
  const idempotencyValue = options.idempotencyKey
    ? typeof options.idempotencyKey === 'string'
      ? options.idempotencyKey
      : generateUuid()
    : undefined;

  const buildHeaders = (token: string | null): Record<string, string> => {
    const headers: Record<string, string> = {
      Accept: responseType === 'text' ? 'text/csv, text/plain, */*' : 'application/json',
      'X-Correlation-Id': correlationId,
      ...(options.headers || {}),
    };

    if (token && !options.skipAuth) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    if (idempotencyValue) {
      headers['Idempotency-Key'] = idempotencyValue;
    }

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !isFormData && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    return headers;
  };

  const execute = async (token: string | null): Promise<Response> => {
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const { signal, cleanup } = createTimeoutSignal(options.signal);
    try {
      const init: RequestInit = {
        method,
        headers: buildHeaders(token),
        signal,
      };
      if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
        init.body = isFormData ? (body as FormData) : JSON.stringify(body);
      }
      return await fetch(url, init);
    } finally {
      cleanup();
    }
  };

  // D-5: solo los GET se reintentan una vez ante red, tiempo agotado o 503 (arranque en frío Vercel)
  const maxAttempts = method === 'GET' ? 2 : 1;

  for (let attempt = 1; ; attempt++) {
    try {
      const token = options.skipAuth ? null : await getAccessToken();
      let response = await execute(token);

      if (response.status === 401 && !options.skipAuth && !options.skipAuthRetry) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          response = await execute(refreshed);
        }
      }

      if (response.status === 503 && attempt < maxAttempts) {
        continue;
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
          await signOutSupabase().catch(() => {});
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
    } catch (err) {
      if (err instanceof ApiError) throw err;
      // Cancelada por quien llama: no se reintenta.
      if (options.signal?.aborted) throw err;
      if (attempt < maxAttempts) continue;
      throw new ApiError({
        status: 0,
        codigo: 'sin_conexion',
        mensaje: 'El servicio no responde. Intenta de nuevo en unos segundos.',
        referencia: correlationId,
      });
    }
  }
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
  /** `body`: las escrituras del administrador llevan `motivo` también al borrar (BACKEND-3, G1). */
  delete: <T>(path: string, options?: RequestOptions, body?: unknown) =>
    performRequest<T>('DELETE', path, body, options, 'json'),
};
