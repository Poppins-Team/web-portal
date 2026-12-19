/**
 * Mappers de dinero (centavos enteros ↔ RD$) y paginación según OpenAPI.
 * Regla del contrato: todos los montos de la API vienen en centavos enteros.
 * La UI nunca calcula comisiones ni ITBIS; solo convierte y formatea.
 */

export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 50;

export interface PaginatedResponse<T> {
  elementos: T[];
  pagina: number;
  limite: number;
  total: number;
}

/** Convierte centavos enteros (ej. 185000) a pesos dominicanos (1850). Solo conversión: no calcula. */
export function centavosToRD(centavos: number): number {
  return centavos / 100;
}

/** Convierte pesos dominicanos (ej. 1850.5) a centavos enteros (185050). */
export function rdToCentavos(rd: number): number {
  return Math.round(rd * 100);
}

/** Formatea centavos enteros directamente como "RD$ 1,850.00"; "—" si no hay valor. */
export function formatCentavosRD(centavos: number | null | undefined): string {
  if (typeof centavos !== 'number' || !Number.isFinite(centavos)) return '—';
  return `RD$ ${centavosToRD(centavos).toLocaleString('es-DO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Limita el tamaño de página entre 1 y 50 (20 por defecto). */
export function clampPageLimit(limite?: number): number {
  if (!limite || !Number.isFinite(limite) || limite < 1) return DEFAULT_PAGE_LIMIT;
  return Math.min(Math.floor(limite), MAX_PAGE_LIMIT);
}

/** Construye query string omitiendo valores vacíos o indefinidos. Un arreglo repite el parámetro (`calificacion=1&calificacion=2`). */
export function buildQueryString(
  params?: Record<string, string | number | boolean | readonly number[] | undefined | null>
): string {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) value.forEach((v) => search.append(key, String(v)));
    else search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
