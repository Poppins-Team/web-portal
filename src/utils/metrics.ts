/**
 * Helpers de agregación y etiquetas de estado alineados con docs/openapi.yaml.
 * Regla del contrato: NUNCA calcular comisión ni ITBIS en el frontend;
 * todos los montos provienen de la API (subtotalAmount, itbisAmount, totalAmount, commissionAmount, netAmount).
 */
import {
  Booking,
  BookingStatus,
  FinanceTransaction,
  ServiceCategory,
  ServiceItem,
  StaffVerificationStatus,
  TicketPriority,
  TicketStatus,
  TicketType,
} from '@/types';

/** Una reserva genera ingreso si el pago fue aprobado y no fue cancelada. */
export function isRevenueBooking(b: Booking): boolean {
  return b.paymentApproved && b.status !== 'cancelada';
}

/** Mapea reservas a filas financieras usando exclusivamente los montos entregados por la API. */
export function buildTransactions(bookings: Booking[]): FinanceTransaction[] {
  return bookings
    .filter(isRevenueBooking)
    .map((b) => ({
      id: `tx-${b.id}`,
      bookingId: b.id,
      date: b.date,
      serviceName: b.serviceName,
      subtotalAmount: b.subtotalAmount,
      itbisAmount: b.itbisAmount,
      grossAmount: b.totalAmount,
      commissionAmount: b.commissionAmount,
      netAmount: b.netAmount,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function summarizeTransactions(txs: FinanceTransaction[]) {
  const subtotal = txs.reduce((s, t) => s + t.subtotalAmount, 0);
  const itbis = txs.reduce((s, t) => s + t.itbisAmount, 0);
  const gross = txs.reduce((s, t) => s + t.grossAmount, 0);
  const commission = txs.reduce((s, t) => s + t.commissionAmount, 0);
  const net = txs.reduce((s, t) => s + t.netAmount, 0);
  return { subtotal, itbis, gross, commission, net, count: txs.length };
}

export function countByStatus(bookings: Booking[]): Record<BookingStatus, number> {
  const base: Record<BookingStatus, number> = {
    agendada: 0,
    confirmada: 0,
    en_camino: 0,
    en_ejecucion: 0,
    completada: 0,
    cancelada: 0,
  };
  bookings.forEach((b) => {
    base[b.status] = (base[b.status] ?? 0) + 1;
  });
  return base;
}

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
};

export const CATEGORY_LABELS: Record<ServiceCategory, string> = {
  profunda: 'Profunda',
  express: 'Express',
  mudanza: 'Mudanza',
};

export const CATEGORY_COLORS: Record<ServiceCategory, string> = {
  profunda: '#4F000B',
  express: '#CE4257',
  mudanza: '#FF7F51',
};

/** Mezcla de reservas (no canceladas) por categoría del catálogo oficial (express, profunda, mudanza). */
export function categoryMix(bookings: Booking[], services: ServiceItem[]) {
  const active = bookings.filter((b) => b.status !== 'cancelada');
  const total = active.length || 1;
  const counts = new Map<ServiceCategory, number>();
  active.forEach((b) => {
    const cat = services.find((s) => s.id === b.serviceId)?.category ?? 'profunda';
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  });
  return Array.from(counts.entries())
    .map(([category, count]) => ({
      category,
      label: CATEGORY_LABELS[category],
      color: CATEGORY_COLORS[category],
      count,
      percent: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}
