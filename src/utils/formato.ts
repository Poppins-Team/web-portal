import { fechaSD, horaSD } from './dates';
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

export const dineroRD = (n: number): string =>
  (Number(n) < 0 ? '\u2212' : '') + 'RD$' + Math.abs(Number(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fechaLarga = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «Lunes, 14 de diciembre de 2026» (el saludo del dashboard). */
export const fechaConDia = (iso: string): string => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dia = DIAS_SEMANA[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${dia[0].toUpperCase()}${dia.slice(1)}, ${d} de ${MESES_LARGOS[m - 1]} de ${y}`;
};

/** «2026-07» → «jul» (etiqueta corta de un mes en los gráficos). */
export const mesCorto = (mes: string): string => MESES[Number(mes.slice(5, 7)) - 1] ?? mes;

/** «2026-07» → «julio 2026» (mes en texto largo en las tablas). */
export const mesLargo = (mes: string): string => {
  const nombre = MESES_LARGOS[Number(mes.slice(5, 7)) - 1];
  return nombre ? `${nombre} ${mes.slice(0, 4)}` : mes;
};

/** Primer nombre de «Randy Alan Pérez» → «Randy». */
export const primerNombre = (nombres: string | null | undefined): string => (nombres ?? '').trim().split(/\s+/)[0] ?? '';

export const fechaCorta = (iso: string): string => {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1]}`;
};

export const hora12 = (t: string): string => {
  const [hRaw, m] = t.split(':').map(Number);
  const h = hRaw % 12 || 12;
  const ap = hRaw >= 12 ? 'p. m.' : 'a. m.';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
};

export const fechaHora = (iso: string): string => {
  return `${fechaLarga(iso)}, ${hora12(iso.slice(11, 16))}`;
};

export const iniciales = (s: string): string => {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
};

export const kRD = (v: number): string => {
  return 'RD$' + (v >= 1000 ? +(v / 1000).toFixed(1) + 'k' : v);
};

export const escalaRedonda = (maxV: number, entero = true): number => {
  const raw = Math.max(1, maxV) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 1.5, 2, 2.5, 3, 5, 10]) {
    const st = m * mag;
    if (entero && !Number.isInteger(st)) continue;
    if (st * 4 >= maxV) return st;
  }
  return Math.ceil(raw);
};

export const normalizar = (s: unknown): string =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** Un instante con su hora de Santo Domingo: «14 dic 2026, 10:12 a. m.». */
export const fechaHoraSD = (instante: string): string => fechaHora(`${fechaSD(instante)}T${horaSD(instante)}`);
