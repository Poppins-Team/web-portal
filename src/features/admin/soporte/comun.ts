/**
 * Piezas comunes de tickets, incidencias y avisos desde el backoffice (ORDEN-ALAN-WEB-5 Y7, BACKEND-3 G7).
 */
import { useEffect, useState } from 'react';
import { adminConfigRepo } from '../services';
import type { AdminBookingDetail, AdminConfigParams, IncidentType, TicketKind, TicketPriority } from '../types';
import { TICKET_PRIORITY_LABELS, TICKET_TYPE_LABELS } from '@/utils/metrics';

export const TIPO_INCIDENCIA: Record<IncidentType, string> = {
  acceso_denegado: 'Acceso denegado',
  cliente_ausente: 'Cliente ausente',
  condiciones_inseguras: 'Condiciones inseguras',
  dano_material: 'Daño material',
  otro: 'Otro',
};

/** G7: la incidencia es del personal asignado y solo en camino o durante el servicio (las reglas del personal). */
export function admiteIncidencia(reserva: Pick<AdminBookingDetail, 'status' | 'staff'>): boolean {
  return reserva.staff !== null && (reserva.status === 'en_camino' || reserva.status === 'en_ejecucion');
}

export const PRIORIDADES: TicketPriority[] = ['alta', 'media', 'baja'];

/** Tipos de ticket que puede tener quien lo abre: un hogar no abre `solicitud_categoria` (400 en la API). */
export function tiposDeTicket(abiertoPor: 'hogar' | 'empresa'): { valor: TicketKind; etiqueta: string }[] {
  return (Object.keys(TICKET_TYPE_LABELS) as TicketKind[])
    .filter((t) => abiertoPor === 'empresa' || t !== 'solicitud_categoria')
    .map((t) => ({ valor: t, etiqueta: TICKET_TYPE_LABELS[t] }));
}

type HorasSla = AdminConfigParams['slaHoras'];

/** Horas de SLA por prioridad (`GET /admin/configuracion`); `null` mientras carga o si no se pudo leer. */
export function useHorasSla(): HorasSla | null {
  const [horas, setHoras] = useState<HorasSla | null>(null);
  useEffect(() => {
    let vigente = true;
    adminConfigRepo
      .get()
      .then((c) => vigente && setHoras(c.slaHoras))
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);
  return horas;
}

/** Qué pasa con el SLA con esa prioridad, en palabras simples. */
export function textoSla(horas: HorasSla | null, prioridad: TicketPriority, desde: string): string {
  const etiqueta = TICKET_PRIORITY_LABELS[prioridad].toLowerCase();
  if (!horas) return `El vencimiento del SLA sale de las horas de la prioridad ${etiqueta}, contadas ${desde}.`;
  const h = horas[prioridad];
  return h === null
    ? `La prioridad ${etiqueta} no tiene SLA: el ticket queda sin vencimiento.`
    : `El SLA vence ${h} ${h === 1 ? 'hora' : 'horas'} ${desde} (prioridad ${etiqueta}).`;
}
