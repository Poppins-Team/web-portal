import { ApiError } from '@/lib/api';

/** Una reserva viva del personal, tal como la manda el 409 `staff_has_assignments` en `detalles.reservas`. */
export interface ReservaAsignada {
  codigo: string;
  estado: string;
  fecha: string;
}

/**
 * DEC-05: si la API rechazó suspender o eliminar al personal porque tiene reservas vivas, devuelve la
 * lista; si el error es otro, `null`.
 */
export function reservasDelConflicto(err: unknown): ReservaAsignada[] | null {
  if (!(err instanceof ApiError) || err.status !== 409 || err.codigo !== 'staff_has_assignments') return null;
  const detalles = err.detalles as { reservas?: unknown } | undefined;
  if (!Array.isArray(detalles?.reservas)) return [];
  return detalles.reservas.filter(
    (r): r is ReservaAsignada =>
      typeof r === 'object' && r !== null && typeof (r as ReservaAsignada).codigo === 'string'
  );
}
