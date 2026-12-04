/**
 * Manejo de errores según el contrato de la API Poppins:
 * { error: { codigo, mensaje, referencia, detalles? } }
 * Todos los `codigo` del backend están en inglés (ver docs/error-code-renames.md).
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

  /** Mensaje seguro y útil para mostrar al usuario en la UI. */
  get userMessage(): string {
    if (this.status === 401 || this.codigo === 'unauthenticated' || this.codigo === 'session_revoked') {
      return 'Tu sesión ha vencido. Inicia sesión nuevamente.';
    }
    if (this.status === 429 || this.codigo === 'rate_limit_exceeded') {
      return 'Has superado el límite de intentos permitidos. Espera unos minutos e intenta de nuevo.';
    }
    if (this.codigo === 'aal2_required') {
      return 'Se requiere completar la verificación en dos pasos (TOTP) para continuar.';
    }
    if (this.codigo === 'account_suspended') {
      return 'Tu cuenta se encuentra suspendida. Contacta al equipo de Poppins.';
    }
    if (this.status >= 500 || this.codigo === 'internal_error') {
      const base = this.message || 'Ocurrió un error inesperado en el servidor.';
      return this.referencia ? `${base} (Ref: ${this.referencia})` : base;
    }
    if (this.message) {
      return this.referencia && this.status >= 500
        ? `${this.message} (Ref: ${this.referencia})`
        : this.message;
    }
    return this.referencia
      ? `No se pudo completar la operación. (Ref: ${this.referencia})`
      : 'No se pudo completar la operación.';
  }
}

export function parseApiError(
  status: number,
  body: unknown,
  fallbackReferencia?: string
): ApiError {
  const payload = (body && typeof body === 'object' ? body : {}) as ApiErrorBody;
  const err = payload.error;
  const codigo = err?.codigo || (status === 401 ? 'unauthenticated' : status === 429 ? 'rate_limit_exceeded' : 'internal_error');
  const referencia = err?.referencia || fallbackReferencia;
  const rawMensaje = err?.mensaje;

  let mensaje: string;
  if (status === 401 || codigo === 'unauthenticated' || codigo === 'session_revoked') {
    mensaje = 'Tu sesión ha vencido. Inicia sesión nuevamente.';
  } else if (status === 429 || codigo === 'rate_limit_exceeded') {
    mensaje = 'Has superado el límite de intentos permitidos. Espera unos minutos e intenta de nuevo.';
  } else if (rawMensaje) {
    mensaje = status >= 500 && referencia ? `${rawMensaje} (Ref: ${referencia})` : rawMensaje;
  } else if (status >= 500) {
    mensaje = referencia
      ? `Error inesperado del servidor. (Ref: ${referencia})`
      : 'Error inesperado del servidor.';
  } else {
    mensaje = referencia
      ? `Error de comunicación (${status}). (Ref: ${referencia})`
      : `Error de comunicación (${status}).`;
  }

  return new ApiError({
    status,
    codigo,
    mensaje,
    referencia,
    detalles: err?.detalles,
  });
}

export function getErrorMessage(error: unknown, fallback = 'Ocurrió un error inesperado.'): string {
  if (error instanceof ApiError) return error.userMessage;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
