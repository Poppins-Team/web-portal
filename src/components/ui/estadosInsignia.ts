export type TonoInsignia = 'neu' | 'info' | 'tang' | 'warn' | 'ok' | 'bad' | 'wine';

/** Clave de estado → [etiqueta, tono]. Los textos y colores son los del prototipo (EST_RES, EST_EMP, TICKET_EST, VER, LIQ, MOD). */
type MapaEstados = Record<string, readonly [string, TonoInsignia]>;

export const ESTADO_RESERVA = {
  agendada: ['Agendada', 'neu'],
  confirmada: ['Confirmada', 'info'],
  en_camino: ['En camino', 'tang'],
  en_ejecucion: ['En ejecución', 'warn'],
  completada: ['Completada', 'ok'],
  cancelada: ['Cancelada', 'bad'],
} as const satisfies MapaEstados;

export const ESTADO_EMPRESA = {
  pendiente: ['Pendiente', 'warn'],
  certificada: ['Certificada', 'ok'],
  suspendida: ['Suspendida', 'bad'],
} as const satisfies MapaEstados;

export const ESTADO_TICKET = {
  abierto: ['Abierto', 'warn'],
  en_proceso: ['En proceso', 'tang'],
  respondido: ['Respondido', 'info'],
  resuelto: ['Resuelto', 'ok'],
} as const satisfies MapaEstados;

export const PRIORIDAD_TICKET = {
  alta: ['Alta', 'bad'],
  media: ['Media', 'warn'],
  baja: ['Baja', 'neu'],
} as const satisfies MapaEstados;

export const VERIFICACION = {
  aprobada: ['Aprobada', 'ok'],
  pendiente: ['Pendiente', 'warn'],
  rechazada: ['Rechazada', 'bad'],
} as const satisfies MapaEstados;

export const LIQUIDACION = {
  por_liquidar: ['Por liquidar', 'warn'],
  liquidada: ['Liquidada', 'ok'],
} as const satisfies MapaEstados;

export const MODERACION = {
  visible: ['Visible', 'ok'],
  reportada: ['Reportada', 'warn'],
  oculta: ['Oculta', 'neu'],
} as const satisfies MapaEstados;
