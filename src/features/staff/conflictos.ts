import { ApiError, getErrorMessage } from '@/lib/api';

/**
 * Una reserva viva, tal como la mandan los 409 `staff_has_assignments` (DEC-05) y
 * `company_has_active_bookings` (DEC-04) en `detalles.reservas`.
 */
export interface ReservaAsignada {
  codigo: string;
  estado: string;
  fecha: string;
}

/**
 * Si la API rechazó la acción con el 409 `codigo` porque hay reservas vivas, devuelve la lista; si el
 * error es otro, `null`. Por defecto, DEC-05: suspender o eliminar personal con reservas asignadas.
 */
export function reservasDelConflicto(
  err: unknown,
  codigo: 'staff_has_assignments' | 'company_has_active_bookings' = 'staff_has_assignments'
): ReservaAsignada[] | null {
  if (!(err instanceof ApiError) || err.status !== 409 || err.codigo !== codigo) return null;
  const detalles = err.detalles as { reservas?: unknown } | undefined;
  if (!Array.isArray(detalles?.reservas)) return [];
  return detalles.reservas.filter(
    (r): r is ReservaAsignada =>
      typeof r === 'object' && r !== null && typeof (r as ReservaAsignada).codigo === 'string'
  );
}

/** G5: la zona escogida es de otra empresa (409 `staff_company_change`). */
export const PERSONAL_OTRA_EMPRESA =
  'Esa zona es de otra empresa y una trabajadora no cambia de empresa. Dale de baja en esta y de alta en la otra.';

/** G5: la zona no existe (400 `invalid_zone`). */
export const ZONA_INVALIDA = 'Esa zona ya no existe. Elige otra de la lista.';

/** Mensaje en palabras simples de un error al guardar personal; los demás, con el mensaje de la API. */
export function mensajePersonal(err: unknown, porDefecto: string): string {
  if (err instanceof ApiError && err.codigo === 'staff_company_change') return PERSONAL_OTRA_EMPRESA;
  if (err instanceof ApiError && err.codigo === 'invalid_zone') return ZONA_INVALIDA;
  return getErrorMessage(err, porDefecto);
}
