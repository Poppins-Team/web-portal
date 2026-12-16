const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];

export const dineroRD = (n: number): string => 'RD$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fechaLarga = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
};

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
