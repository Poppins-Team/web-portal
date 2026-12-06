/**
 * Etiquetas y colores de estado (ORDEN-ALAN-WEB-3, regla 5): este archivo solo da formato.
 * Los totales, comisiones y métricas vienen siempre de la API; el navegador no calcula negocio.
 */
import type {
  BookingStatus,
  StaffVerificationStatus,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '@/types';

export const STATUS_LABELS: Record<BookingStatus, string> = {
  agendada: 'Agendada',
  confirmada: 'Confirmada',
  en_camino: 'En camino',
  en_ejecucion: 'En ejecución',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

export const STATUS_BADGE: Record<BookingStatus, string> = {
  agendada: 'b-gray',
  confirmada: 'b-ok',
  en_camino: 'b-tang',
  en_ejecucion: 'b-warn',
  completada: 'b-gray',
  cancelada: 'b-wine',
};

export const STAFF_STATUS_LABELS: Record<StaffVerificationStatus, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
};

export const STAFF_STATUS_BADGE: Record<StaffVerificationStatus, string> = {
  pendiente: 'b-warn',
  aprobada: 'b-ok',
  rechazada: 'b-wine',
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  abierto: 'Abierto',
  en_proceso: 'En proceso',
  respondido: 'Respondido',
  resuelto: 'Resuelto',
};

export const TICKET_STATUS_BADGE: Record<TicketStatus, string> = {
  abierto: 'b-warn',
  en_proceso: 'b-tang',
  respondido: 'b-wine',
  resuelto: 'b-ok',
};

export const TICKET_PRIORITY_LABELS: Record<TicketPriority, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
};

export const TICKET_TYPE_LABELS: Record<TicketType, string> = {
  problema_servicio: 'Problema con el servicio',
  cobro_incorrecto: 'Cobro incorrecto',
  cancelacion: 'Cancelación',
  calidad: 'Calidad',
  otro: 'Otro',
  solicitud_categoria: 'Solicitud de categoría',
};
