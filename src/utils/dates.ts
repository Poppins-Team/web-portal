/**
 * Utilidades de fecha del portal (ORDEN-ALAN-WEB-3, D-3).
 * Las fechas "YYYY-MM-DD" se interpretan en hora local para evitar desfases de un día; los
 * instantes de la API (ISO 8601) se llevan a la zona horaria `America/Santo_Domingo` (UTC-4,
 * sin horario de verano) con `fechaSD`, `horaSD` y `isoSD`.
 */

export const ZONA_HORARIA = 'America/Santo_Domingo';
const DESPLAZAMIENTO_SD = '-04:00';

function partesSD(instante: Date): Record<string, string> {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instante);
  return Object.fromEntries(partes.map((p) => [p.type, p.value]));
}

/** Fecha de hoy (YYYY-MM-DD) en `America/Santo_Domingo`. Usa el reloj del sistema. */
export function hoyEnSantoDomingo(): string {
  return fechaSD(new Date());
}

/** Fecha (YYYY-MM-DD) en Santo Domingo de un instante ISO 8601 o `Date`; '' si no es válido. */
export function fechaSD(instante: string | Date | null | undefined): string {
  if (!instante) return '';
  const d = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(d.getTime())) return '';
  const p = partesSD(d);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Hora (HH:mm, 24 h) en Santo Domingo de un instante ISO 8601; '' si no es válido. */
export function horaSD(instante: string | Date | null | undefined): string {
  if (!instante) return '';
  const d = instante instanceof Date ? instante : new Date(instante);
  if (Number.isNaN(d.getTime())) return '';
  const p = partesSD(d);
  return `${p.hour}:${p.minute}`;
}

/** Arma un instante ISO 8601 con el desplazamiento de Santo Domingo (el contrato exige zona horaria). */
export function isoSD(fecha: string, hora: string): string {
  return `${fecha.slice(0, 10)}T${hora.slice(0, 5)}:00${DESPLAZAMIENTO_SD}`;
}

export const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MONTH_LABELS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function parseLocalDate(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Lunes de la semana a la que pertenece la fecha. */
export function startOfWeek(date: Date): Date {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), diff);
}

/** Convierte "10:00 AM" / "02:00 PM" / "14:00" en hora 0–23. */
export function parseHour(time: string): number {
  const match = time.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
  if (!match) return 0;
  let hour = Number(match[1]);
  const period = match[3]?.toUpperCase();
  if (period === 'PM' && hour < 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  return hour;
}

export function formatHourLabel(hour: number): string {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${suffix}`;
}

export function isDateOnly(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export type Periodo = 'semana' | 'mes' | 'trimestre' | 'todo';

/** Rango (YYYY-MM-DD, Santo Domingo) de un periodo que termina hoy o al final de la semana. */
export function rangoPeriodo(periodo: Periodo, hoy: string = hoyEnSantoDomingo()): { from: string; to: string } {
  const ref = parseLocalDate(hoy);
  if (periodo === 'semana') {
    const lunes = startOfWeek(ref);
    return { from: toISODate(lunes), to: toISODate(addDays(lunes, 6)) };
  }
  if (periodo === 'mes') return { from: `${hoy.slice(0, 8)}01`, to: hoy };
  if (periodo === 'trimestre') return { from: toISODate(addDays(ref, -90)), to: hoy };
  return { from: '2020-01-01', to: hoy };
}
