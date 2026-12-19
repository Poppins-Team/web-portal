import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  apiClient,
  ApiError,
  centavosToRD,
  rdToCentavos,
  formatCentavosRD,
  clampPageLimit,
  parseApiError,
  onApiSessionExpired,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
} from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useAdminAuthStore } from '@/features/admin/store';

describe('API Mappers (centavos & paginación)', () => {
  it('convierte centavos enteros a RD$ y viceversa sin pérdida de precisión', () => {
    expect(centavosToRD(185000)).toBe(1850);
    expect(centavosToRD(185050)).toBe(1850.5);
    expect(centavosToRD(0)).toBe(0);
    expect(rdToCentavos(1850)).toBe(185000);
    expect(rdToCentavos(1850.5)).toBe(185050);
    expect(formatCentavosRD(185000)).toContain('1,850');
  });

  it('limita la paginación a 20 por defecto y 50 como máximo', () => {
    expect(clampPageLimit(undefined)).toBe(DEFAULT_PAGE_LIMIT);
    expect(clampPageLimit(0)).toBe(DEFAULT_PAGE_LIMIT);
    expect(clampPageLimit(15)).toBe(15);
    expect(clampPageLimit(120)).toBe(MAX_PAGE_LIMIT);
  });
});

describe('API Errors (contrato { error: { codigo, mensaje, referencia } })', () => {
  it('entrega mensaje dedicado para 401 (sesión vencida)', () => {
    const err = parseApiError(401, {
      error: { codigo: 'unauthenticated', mensaje: 'Token expired', referencia: 'corr-401' },
    });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(401);
    expect(err.codigo).toBe('unauthenticated');
    expect(err.userMessage).toBe('Tu sesión terminó. Vuelve a entrar.');
  });

  it('entrega mensaje dedicado para 429 (límite de intentos)', () => {
    const err = parseApiError(429, {
      error: { codigo: 'rate_limit_exceeded', mensaje: 'Too many requests', referencia: 'corr-429' },
    });
    expect(err.status).toBe(429);
    expect(err.userMessage).toBe(
      'Demasiadas solicitudes seguidas. Espera un momento e inténtalo de nuevo.'
    );
  });

  it('incluye la referencia en errores inesperados 5xx', () => {
    const err = parseApiError(500, {
      error: { codigo: 'internal_error', mensaje: 'Error interno', referencia: 'ref-xyz-99' },
    });
    expect(err.referencia).toBe('ref-xyz-99');
    expect(err.userMessage).toContain('ref-xyz-99');
  });
});

describe('HTTP Client (headers, Idempotency-Key y 401)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('envía X-Correlation-Id e Idempotency-Key cuando se solicita', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiClient.post<{ ok: boolean }>(
      '/empresa/reservas/res-1/cancelar',
      { motivo: 'Sin personal' },
      { idempotencyKey: true, skipAuth: true }
    );

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['X-Correlation-Id']).toBeTruthy();
    expect(headers['Idempotency-Key']).toBeTruthy();
    expect(headers['Content-Type']).toBe('application/json');
  });

  /** `fetch` que no responde hasta que se cancela su `signal`. */
  const colgado = () =>
    vi.fn(
      (_url: unknown, init?: RequestInit) =>
        new Promise<Response>((_, rechazar) => init!.signal!.addEventListener('abort', () => rechazar(new DOMException('cancelada', 'AbortError'))))
    );

  it('un GET cancelado por quien llama no se reintenta', async () => {
    const fetchMock = colgado();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const control = new AbortController();
    const pedido = apiClient.get('/admin/empresas', { skipAuth: true, signal: control.signal });
    const rechazo = expect(pedido).rejects.toMatchObject({ name: 'AbortError' });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    control.abort();
    await rechazo;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('con un signal externo se mantiene el límite de 20 s (y el reintento del GET)', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = colgado();
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      const control = new AbortController();
      const rechazo = expect(apiClient.get('/admin/empresas', { skipAuth: true, signal: control.signal })).rejects.toMatchObject({ codigo: 'sin_conexion' });
      await vi.advanceTimersByTimeAsync(19_999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(20_000);
      await rechazo;
      expect(control.signal.aborted).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('notifica expiración de sesión cuando la API responde 401', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { codigo: 'unauthenticated', mensaje: 'Expired', referencia: 'ref-1' },
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const expiredSpy = vi.fn();
    const unsubscribe = onApiSessionExpired(expiredSpy);

    await expect(apiClient.get('/yo')).rejects.toThrow(ApiError);
    expect(expiredSpy).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});

describe('Auth Stores (sin sesión demo automática)', () => {
  it('inician sin sesión autenticada por defecto', () => {
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAdminAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAdminAuthStore.getState().user).toBeNull();
  });
});
