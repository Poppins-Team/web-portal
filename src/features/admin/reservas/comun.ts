import { AvailabilityRepository, CatalogRepository, MotivoCancelado, type CupoLista, type DestinoEmpresa } from '@/repositories';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { formatDateShort } from '@/utils/format';

/** Días de cupos que se ofrecen al agendar o reprogramar (el servidor acepta hasta 31). */
export const DIAS_CUPOS = 30;
/** Máximo de la API para una página de cupos. */
const LIMITE_CUPOS = 50;

/**
 * Lecturas de una empresa desde el backoffice (Y6): los mismos repositorios de Y4, sin escrituras. Si alguna pidiera
 * motivo, se cancela sin enviar nada.
 */
function lecturaEmpresa(idEmpresa: string): DestinoEmpresa {
  return { tipo: 'admin', idEmpresa, pedirMotivo: () => Promise.reject(new MotivoCancelado()) };
}

export const catalogoDeEmpresa = (idEmpresa: string) => new CatalogRepository(lecturaEmpresa(idEmpresa));

/** Cupos de la empresa en los próximos 30 días (primera página de 50, ordenada por el servidor). */
export async function cuposDeEmpresa(idEmpresa: string): Promise<CupoLista[]> {
  const hoy = hoyEnSantoDomingo();
  const hasta = toISODate(addDays(parseLocalDate(hoy), DIAS_CUPOS));
  const res = await new AvailabilityRepository(lecturaEmpresa(idEmpresa)).listSlots({ from: hoy, to: hasta, page: 1, limit: LIMITE_CUPOS });
  return res.items;
}

export const etiquetaCupo = (c: CupoLista) =>
  `${formatDateShort(c.date)} · ${c.startTime}–${c.endTime} · ${c.free > 0 ? `${c.free} libre${c.free === 1 ? '' : 's'}` : 'lleno'}`;

/** ITBIS como lo calcula el servidor al agendar: porcentaje del subtotal, redondeado hacia arriba al centavo. */
export function itbisRD(subtotalRD: number, porcentaje: number): number {
  const centavos = Math.round(subtotalRD * 100);
  return Math.ceil((centavos * porcentaje) / 100) / 100;
}

/** Mensaje que queda en el ticket cuando la persona asignada perdió la asignación (`personalRetirado: true`). */
export const AVISO_PERSONAL_RETIRADO = (nombre: string) =>
  `${nombre} no puede en el horario nuevo y perdió la asignación. La reserva sigue confirmada sin personal: asigna a otra persona desde la reserva.`;
