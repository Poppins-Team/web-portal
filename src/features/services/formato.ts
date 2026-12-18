import { dineroRD } from '@/utils/formato';

/** Duración como la muestra el prototipo en las tarjetas: horas («4 h», «1.5 h»). */
export function horas(minutos: number): string {
  return `${Number((minutos / 60).toFixed(2))} h`;
}

/**
 * «RD$4,200.00 · 4 h» de la referencia de Poppins (BE-005). Cada parte que el catálogo no define
 * se muestra como «—», nunca como cero.
 */
export function precioReferencia(precio: number | null, minutos: number | null): { precio: string; duracion: string } {
  return {
    precio: precio === null ? '—' : dineroRD(precio),
    duracion: minutos === null ? '—' : horas(minutos),
  };
}
