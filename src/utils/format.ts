/**
 * Utilidades de formateo para República Dominicana (Moneda RD$ y fechas en español)
 */

export function formatCurrencyRD(amount: number): string {
  if (isNaN(amount)) return 'RD$ 0';
  return `RD$ ${amount.toLocaleString('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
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
