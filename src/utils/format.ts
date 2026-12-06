/**
 * Utilidades de formateo para República Dominicana (Moneda RD$ y fechas en español)
 */

/** Monto en RD$ ya convertido de centavos. Un valor ausente se muestra como "—", nunca como 0. */
export function formatCurrencyRD(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return `RD$ ${amount.toLocaleString('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

import { isDateOnly, parseLocalDate } from './dates';

function toDate(value: string): Date {
  return isDateOnly(value) ? parseLocalDate(value) : new Date(value);
}

export function formatDateDO(dateString: string): string {
  if (!dateString) return '';
  const date = toDate(dateString);
  if (isNaN(date.getTime())) return dateString;
  
  return date.toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).replace('.', '');
}

export function formatDateShort(dateString: string): string {
  if (!dateString) return '';
  const date = toDate(dateString);
  if (isNaN(date.getTime())) return dateString;
  
  return date.toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'short',
  }).replace('.', '');
}

export function formatDateTime(isoString: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return isoString;

  return date.toLocaleDateString('es-DO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
