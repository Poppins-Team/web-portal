/**
 * Cálculos derivados de los registros locales (KPIs, finanzas y métricas).
 * Todas las cifras son simuladas y se recalculan desde las reservas mock.
 */
import { Booking, BookingStatus, FinanceTransaction, ServiceItem } from '@/types';

export const COMMISSION_RATE = 0.15;

/** Una reserva genera ingreso si el pago fue aprobado y no fue cancelada. */
export function isRevenueBooking(b: Booking): boolean {
  return b.paymentApproved && b.status !== 'CANCELADA';
}

export function buildTransactions(bookings: Booking[]): FinanceTransaction[] {
  return bookings
    .filter(isRevenueBooking)
    .map((b) => {
      const commissionAmount = Math.round(b.totalAmount * COMMISSION_RATE * 100) / 100;
      return {
        id: `tx-${b.id}`,
        bookingId: b.id,
        date: b.date,
        serviceName: b.serviceName,
        grossAmount: b.totalAmount,
        commissionAmount,
        netAmount: b.totalAmount - commissionAmount,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function summarizeTransactions(txs: FinanceTransaction[]) {
  const gross = txs.reduce((s, t) => s + t.grossAmount, 0);
  const commission = txs.reduce((s, t) => s + t.commissionAmount, 0);
  return { gross, commission, net: gross - commission, count: txs.length };
}

export function countByStatus(bookings: Booking[]): Record<BookingStatus, number> {
  const base: Record<BookingStatus, number> = {
    CONFIRMADA: 0,
    EN_CAMINO: 0,
    EN_EJECUCION: 0,
    COMPLETADA: 0,
    CANCELADA: 0,
  };
  bookings.forEach((b) => {
    base[b.status] += 1;
  });
  return base;
}

export const STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMADA: 'Confirmada',
  EN_CAMINO: 'En camino',
  EN_EJECUCION: 'En ejecución',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
};

export const STATUS_BADGE: Record<BookingStatus, string> = {
  CONFIRMADA: 'b-ok',
  EN_CAMINO: 'b-tang',
  EN_EJECUCION: 'b-warn',
  COMPLETADA: 'b-gray',
  CANCELADA: 'b-wine',
};

export const CATEGORY_LABELS: Record<ServiceItem['category'], string> = {
  profunda: 'Profunda',
  express: 'Express',
  mudanza: 'Mudanza',
  oficina: 'Oficinas',
  especial: 'Especial',
};

export const CATEGORY_COLORS: Record<ServiceItem['category'], string> = {
  profunda: '#4F000B',
  express: '#CE4257',
  mudanza: '#FF7F51',
  oficina: '#720026',
  especial: '#FF9B54',
};

/** Mezcla de reservas (no canceladas) por categoría del catálogo. */
export function categoryMix(bookings: Booking[], services: ServiceItem[]) {
  const active = bookings.filter((b) => b.status !== 'CANCELADA');
  const total = active.length || 1;
  const counts = new Map<ServiceItem['category'], number>();
  active.forEach((b) => {
    const cat = services.find((s) => s.id === b.serviceId)?.category ?? 'especial';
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
