import { MENSAJE_LIMITE_PETICION } from '@/config/limites';

/**
 * Manejo de errores según el contrato de la API Poppins y Anexo D (ORDEN-ALAN-WEB-2):
 * { error: { codigo, mensaje, referencia, detalles? } }
 */

export interface ApiErrorBody {
  error?: {
    codigo?: string;
    mensaje?: string;
    referencia?: string;
    detalles?: unknown;
  };
}

export class ApiError extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly referencia?: string;
  readonly detalles?: unknown;

  constructor(params: {
    status: number;
    codigo: string;
    mensaje: string;
    referencia?: string;
    detalles?: unknown;
  }) {
    super(params.mensaje);
    this.name = 'ApiError';
    this.status = params.status;
    this.codigo = params.codigo;
    this.referencia = params.referencia;
    this.detalles = params.detalles;
  }

  /** Mensaje en español seguro para mostrar en la UI (Anexo D). */
  get userMessage(): string {
    if (this.codigo === 'session_revoked') {
      return 'Por seguridad, vuelve a iniciar sesión.';
    }
    if (this.status === 401 || this.codigo === 'unauthenticated') {
      return 'Tu sesión terminó. Vuelve a entrar.';
    }
    if (this.codigo === 'aal2_required') {
      return 'Se requiere completar la verificación en dos pasos (TOTP) para continuar.';
    }
    if (this.codigo === 'account_suspended') {
      return 'Tu cuenta está suspendida. Escríbenos a soporte.';
    }
    if (this.status === 403 && this.codigo === 'forbidden') {
      return 'Tu nivel de acceso no permite esta acción.';
    }
    if (this.status === 404) {
      return 'No encontramos lo que buscas o ya no está disponible.';
    }
    if (this.status === 413) {
      return MENSAJE_LIMITE_PETICION;
    }
    if (this.status === 429 || this.codigo === 'rate_limit_exceeded') {
      return 'Demasiadas solicitudes seguidas. Espera un momento e inténtalo de nuevo.';
    }
    if (this.status === 0 || this.status === 503 || this.codigo === 'sin_conexion') {
      return 'El servicio no responde. Intenta de nuevo en unos segundos.';
    }
    if (this.status >= 500 || this.codigo === 'internal_error') {
      const base = this.message || 'Ocurrió un error inesperado en el servidor.';
      return this.referencia && !base.includes(this.referencia)
        ? `${base} (Referencia: ${this.referencia})`
        : base;
    }
    return this.message || 'No se pudo completar la operación.';
  }
}

export function parseApiError(
  status: number,
  body: unknown,
  fallbackReferencia?: string
): ApiError {
  const payload = (body && typeof body === 'object' ? body : {}) as ApiErrorBody;
  const err = payload.error;
  const codigo =
    err?.codigo ||
    (status === 401
      ? 'unauthenticated'
      : status === 403
        ? 'forbidden'
        : status === 404
          ? 'not_found'
          : status === 413
            ? 'payload_too_large'
            : status === 429
              ? 'rate_limit_exceeded'
              : status === 503 || status === 0
                ? 'sin_conexion'
                : 'internal_error');
  const referencia = err?.referencia || fallbackReferencia;
  const rawMensaje = typeof err?.mensaje === 'string' && err.mensaje.trim() ? err.mensaje.trim() : '';

  const instance = new ApiError({
    status,
    codigo,
    mensaje: rawMensaje || 'No se pudo completar la operación.',
    referencia,
    detalles: err?.detalles,
  });

  // Si no hubo mensaje específico del servidor (o es un código de trato especial), usar userMessage
  if (!rawMensaje || status === 401 || status === 429 || status === 413 || status === 503 || status === 0) {
    return new ApiError({
      status,
      codigo,
      mensaje: instance.userMessage,
      referencia,
      detalles: err?.detalles,
    });
  }

  return instance;
}

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (error instanceof ApiError) return error.userMessage;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
