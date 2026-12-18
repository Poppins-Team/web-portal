/**
 * M04 · Cálculos de la agenda y del calendario de «Abrir cupos». Sin React ni red: así se prueban aparte.
 * Las fechas son «YYYY-MM-DD» en Santo Domingo y se leen en hora local (sin desfases de un día).
 */
import { addDays, parseLocalDate, startOfWeek, toISODate } from '@/utils/dates';

export type VistaAgenda = 'dia' | 'semana' | 'mes';

export const VISTAS_AGENDA: VistaAgenda[] = ['dia', 'semana', 'mes'];

/** Lunes primero, como el calendario del diseño. */
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
export const MESL = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/** Posición del día en la semana con el lunes en 0 (domingo = 6). */
export const indiceSemana = (iso: string): number => (parseLocalDate(iso).getDay() + 6) % 7;

const pad = (n: number) => String(n).padStart(2, '0');

export const isoDe = (y: number, m: number, d: number): string => `${y}-${pad(m + 1)}-${pad(d)}`;

/** «Lun 14 dic». */
export const etiquetaDia = (iso: string): string => {
  const f = parseLocalDate(iso);
  return `${DIAS[indiceSemana(iso)].slice(0, 3)} ${f.getDate()} ${MES[f.getMonth()]}`;
};

const mayuscula = (t: string) => t[0].toUpperCase() + t.slice(1);

/** «Diciembre 2026» (el encabezado del calendario de «Abrir cupos»). */
export const tituloMes = (y: number, m: number): string => `${mayuscula(MESL[m])} ${y}`;

export const esFechaValida = (iso: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toISODate(parseLocalDate(iso)) === iso;
};

/* ---------------------------------- agenda ---------------------------------- */

/** Fecha de referencia de la agenda: la de la URL si es válida y, si no, hoy. */
export const anclaDeAgenda = (fecha: string, hoy: string): string => (esFechaValida(fecha) ? fecha : hoy);

export const vistaDeAgenda = (vista: string): VistaAgenda => (VISTAS_AGENDA.includes(vista as VistaAgenda) ? (vista as VistaAgenda) : 'semana');

const lunesDe = (iso: string): string => toISODate(startOfWeek(parseLocalDate(iso)));

/** Las celdas de la vista Mes: semanas completas (de lunes a domingo) que cubren el mes. */
export function celdasDelMes(ancla: string): string[] {
  const f = parseLocalDate(ancla);
  const primero = new Date(f.getFullYear(), f.getMonth(), 1);
  const dias = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
  const desfase = (primero.getDay() + 6) % 7;
  const total = Math.ceil((desfase + dias) / 7) * 7;
  return Array.from({ length: total }, (_, i) => toISODate(addDays(primero, i - desfase)));
}

export interface PeriodoAgenda {
  /** Los días que cuentan para los mosaicos («En este periodo»). */
  dias: string[];
  /** El rango que se pide a la API (en el mes, la cuadrícula entera para pintar también los días de los meses vecinos). */
  desde: string;
  hasta: string;
  titulo: string;
}

export function periodoDeAgenda(vista: VistaAgenda, ancla: string): PeriodoAgenda {
  const f = parseLocalDate(ancla);
  if (vista === 'dia') {
    return {
      dias: [ancla],
      desde: ancla,
      hasta: ancla,
      titulo: `${DIAS[indiceSemana(ancla)]}, ${f.getDate()} de ${MESL[f.getMonth()]} de ${f.getFullYear()}`,
    };
  }
  if (vista === 'mes') {
    const celdas = celdasDelMes(ancla);
    const dias = celdas.filter((d) => parseLocalDate(d).getMonth() === f.getMonth());
    return {
      dias,
      desde: celdas[0],
      hasta: celdas[celdas.length - 1],
      titulo: `${mayuscula(MESL[f.getMonth()])} de ${f.getFullYear()}`,
    };
  }
  const lunes = lunesDe(ancla);
  const dias = Array.from({ length: 7 }, (_, i) => toISODate(addDays(parseLocalDate(lunes), i)));
  const a = parseLocalDate(dias[0]);
  const z = parseLocalDate(dias[6]);
  return {
    dias,
    desde: dias[0],
    hasta: dias[6],
    titulo: `${a.getDate()} ${MES[a.getMonth()]} – ${z.getDate()} de ${MESL[z.getMonth()]} de ${z.getFullYear()}`,
  };
}

/** Anterior (-1) o siguiente (1): un día, una semana o un mes. En el mes la referencia pasa al día 1. */
export function moverAncla(vista: VistaAgenda, ancla: string, dir: -1 | 1): string {
  const f = parseLocalDate(ancla);
  if (vista === 'dia') return toISODate(addDays(f, dir));
  if (vista === 'semana') return toISODate(addDays(f, dir * 7));
  return toISODate(new Date(f.getFullYear(), f.getMonth() + dir, 1));
}

/** «Hoy» está deshabilitado cuando el periodo que se ve ya incluye el día de hoy. */
export function incluyeHoy(vista: VistaAgenda, ancla: string, hoy: string): boolean {
  if (vista === 'dia') return ancla === hoy;
  if (vista === 'semana') return lunesDe(ancla) === lunesDe(hoy);
  return ancla.slice(0, 7) === hoy.slice(0, 7);
}

/* ------------------------- calendario de «Abrir cupos» ------------------------- */

/** Cuántos meses hacia adelante se puede navegar (el mes de hoy es el 0). */
export const MESES_ADELANTE = 12;

/** Cuántos días elegidos se listan antes de «+N más». */
export const DIAS_VISIBLES = 8;

export interface MesVisible {
  y: number;
  m: number;
}

export const claveMes = (y: number, m: number): string => `${y}-${pad(m + 1)}`;

/** Meses de distancia entre el mes visible y el de hoy. */
export const distanciaEnMeses = (visible: MesVisible, hoy: string): number => {
  const h = parseLocalDate(hoy);
  return (visible.y - h.getFullYear()) * 12 + visible.m - h.getMonth();
};

export function moverMes(visible: MesVisible, dir: -1 | 1): MesVisible {
  const f = new Date(visible.y, visible.m + dir, 1);
  return { y: f.getFullYear(), m: f.getMonth() };
}

/** Los días en blanco antes del día 1 y la cantidad de días del mes. */
export function formaDelMes({ y, m }: MesVisible): { dias: number; desfase: number } {
  return { dias: new Date(y, m + 1, 0).getDate(), desfase: (new Date(y, m, 1).getDay() + 6) % 7 };
}

/** Primer y último día (YYYY-MM-DD) de un mes. */
export function limitesDelMes({ y, m }: MesVisible): { desde: string; hasta: string } {
  return { desde: isoDe(y, m, 1), hasta: isoDe(y, m, formaDelMes({ y, m }).dias) };
}

/** Los días del mes que todavía se pueden marcar (hoy o después) y cumplen el filtro de día de la semana. */
export function diasMarcablesDelMes(visible: MesVisible, hoy: string, filtro: (indiceSemana: number) => boolean = () => true): string[] {
  const { dias } = formaDelMes(visible);
  const res: string[] = [];
  for (let d = 1; d <= dias; d++) {
    const iso = isoDe(visible.y, visible.m, d);
    if (iso >= hoy && filtro(indiceSemana(iso))) res.push(iso);
  }
  return res;
}

export interface FranjaExistente {
  date: string;
  startTime: string;
  endTime: string;
}

/**
 * Qué días elegidos ya tienen un cupo con esa misma franja (no se repiten) y cuáles abren un cupo nuevo.
 * `existentes` son los cupos conocidos de los meses que se han mirado.
 */
export function repartirDias(
  elegidos: Iterable<string>,
  existentes: FranjaExistente[],
  inicio: string,
  fin: string
): { nuevos: string[]; repetidos: string[] } {
  const ocupados = new Set(existentes.filter((c) => c.startTime === inicio && c.endTime === fin).map((c) => c.date));
  const ordenados = [...elegidos].sort();
  return { nuevos: ordenados.filter((d) => !ocupados.has(d)), repetidos: ordenados.filter((d) => ocupados.has(d)) };
}
