/**
 * X3 (ORDEN-ALAN-WEB-4): avisos y "Mi cuenta", comunes al portal de empresa y al backoffice.
 * Tipos de petición y respuesta tomados del contrato (`esquema.d.ts`).
 */
import { apiClient, construirRuta, RUTAS, type YoResponse } from '@/lib/api';
import type { Peticion, Respuesta } from '@/lib/api/tipos';

/* ============================== Avisos ============================== */
type ApiAviso = Respuesta<'/notificaciones', 'get'>['elementos'][number];
export type TipoAviso = ApiAviso['tipo'];

/** Nombre de cada tipo de aviso para la bandeja. */
export const ETIQUETA_AVISO: Record<TipoAviso, string> = {
  reserva_confirmada: 'Reserva confirmada',
  reserva_reprogramada: 'Reserva reprogramada',
  personal_asignado: 'Personal asignado',
  personal_en_camino: 'Personal en camino',
  servicio_iniciado: 'Servicio iniciado',
  servicio_completado: 'Servicio completado',
  pago_procesado: 'Pago procesado',
  resena_recibida: 'Reseña recibida',
  ticket_respondido: 'Ticket respondido',
  incidencia_reportada: 'Incidencia reportada',
  reserva_cancelada: 'Reserva cancelada',
  reembolso_procesado: 'Reembolso procesado',
  ticket_abierto: 'Ticket abierto',
  verificacion_pendiente: 'Verificación pendiente',
  reserva_requiere_revision: 'Reserva por revisar',
  ticket_sla_por_vencer: 'Ticket con SLA por vencer',
  aviso_administrador: 'Aviso de Poppins',
};

export interface Aviso {
  id: string;
  tipo: TipoAviso;
  mensaje: string;
  leido: boolean;
  fecha: string;
}

export interface PaginaAvisos {
  items: Aviso[];
  sinLeer: number;
  pagina: number;
  limite: number;
  total: number;
}

export const TAMANO_PAGINA_AVISOS = 20;

export const avisosRepo = {
  /**
   * La API devuelve primero las no leídas y trae el contador `sinLeer` real de la cuenta (de toda la cuenta, también con filtro).
   * `leida` (BE-011) filtra: `true` solo los leídos, `false` solo los que no se han leído; sin él, todos.
   */
  async listar(pagina = 1, limite = TAMANO_PAGINA_AVISOS, leida?: boolean): Promise<PaginaAvisos> {
    const res = await apiClient.get<Respuesta<'/notificaciones', 'get'>>(construirRuta(RUTAS.notificaciones), {
      query: leida === undefined ? { pagina, limite } : { pagina, limite, leida },
    });
    return {
      items: res.elementos.map((n) => ({ id: n.idNotificacion, tipo: n.tipo, mensaje: n.mensaje, leido: n.leida, fecha: n.fecha })),
      sinLeer: res.sinLeer,
      pagina: res.pagina,
      limite: res.limite,
      total: res.total,
    };
  },

  async marcarLeido(id: string): Promise<void> {
    await apiClient.patch<void>(construirRuta(RUTAS.notificacionLeida, { id }));
  },

  async marcarTodos(): Promise<number> {
    const res = await apiClient.post<Respuesta<'/notificaciones/leer-todas', 'post'>>(
      construirRuta(RUTAS.notificacionesLeerTodas)
    );
    return res.actualizadas;
  },
};

/* ============================== Mi cuenta ============================== */
export type CambiosPerfil = Peticion<'/yo', 'patch'>;
export type CambiosCredenciales = Peticion<'/yo/credenciales', 'patch'>;

export const cuentaRepo = {
  leer(): Promise<YoResponse> {
    return apiClient.get<YoResponse>(construirRuta(RUTAS.yo));
  },

  actualizarPerfil(cambios: CambiosPerfil): Promise<YoResponse> {
    return apiClient.patch<YoResponse>(construirRuta(RUTAS.yoActualizar), cambios);
  },

  async cambiarCredenciales(cambios: CambiosCredenciales): Promise<void> {
    await apiClient.patch<void>(construirRuta(RUTAS.yoCredenciales), cambios);
  },

  /** Cierra todas las sesiones menos la de este navegador (RS-03). */
  async cerrarOtrasSesiones(): Promise<void> {
    const cuerpo: Peticion<'/yo/cerrar-sesiones', 'post'> = { alcance: 'otras' };
    await apiClient.post<void>(construirRuta(RUTAS.yoCerrarSesiones), cuerpo);
  },

  async aceptarPolitica(versionPolitica: string): Promise<void> {
    const cuerpo: Peticion<'/yo/consentimiento', 'post'> = { versionPolitica };
    await apiClient.post<void>(construirRuta(RUTAS.yoConsentimiento), cuerpo);
  },
};

/* ============================== Política ============================== */

/**
 * Compara versiones de la política como el backend (`1.0`, `1.2`, `2`): por números y, si una parte no
 * es numérica, por texto. Negativo si `a` es anterior a `b`.
 */
export function compararVersiones(a: string, b: string): number {
  const pa = a.split('.');
  const pb = b.split('.');
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const x = pa[i] ?? '0';
    const y = pb[i] ?? '0';
    const nx = Number(x);
    const ny = Number(y);
    const d = Number.isInteger(nx) && Number.isInteger(ny) ? nx - ny : x.localeCompare(y);
    if (d !== 0) return d;
  }
  return 0;
}

export interface VersionesPolitica {
  versionPoliticaVigente?: string;
  versionPoliticaAceptada?: string;
}

/**
 * TRANS-011: hay que aceptar la política antes de seguir si `GET /yo` trae una versión aceptada anterior
 * a la vigente. Sin versión aceptada (cuentas anteriores a la política versionada) el backend no bloquea,
 * y el portal tampoco.
 */
export function debeAceptarPolitica(v: VersionesPolitica | null | undefined): boolean {
  if (!v?.versionPoliticaVigente || !v.versionPoliticaAceptada) return false;
  return compararVersiones(v.versionPoliticaAceptada, v.versionPoliticaVigente) < 0;
}
