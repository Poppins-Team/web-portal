/**
 * Pantalla que abre cada tipo de aviso en cada portal (X3). `GET /notificaciones` no trae el id de la
 * reserva o del ticket (falta en el contrato), así que el aviso lleva a la sección de su tipo. Un aviso del
 * administrador (`aviso_administrador`, G7) no abre ninguna pantalla: todo está en su mensaje.
 */
import type { TipoAviso } from './servicios';

export const DESTINO_EMPRESA: Record<TipoAviso, string | null> = {
  reserva_confirmada: '/empresa/reservas',
  reserva_reprogramada: '/empresa/reservas',
  personal_asignado: '/empresa/reservas',
  personal_en_camino: '/empresa/reservas',
  servicio_iniciado: '/empresa/reservas',
  servicio_completado: '/empresa/reservas',
  reserva_cancelada: '/empresa/reservas',
  reserva_requiere_revision: '/empresa/reservas',
  incidencia_reportada: '/empresa/reservas',
  pago_procesado: '/empresa/ingresos',
  reembolso_procesado: '/empresa/ingresos',
  resena_recibida: '/empresa/resenas',
  ticket_abierto: '/empresa/tickets',
  ticket_respondido: '/empresa/tickets',
  ticket_sla_por_vencer: '/empresa/tickets',
  verificacion_pendiente: '/empresa/personal',
  aviso_administrador: null,
};

export const DESTINO_ADMIN: Record<TipoAviso, string | null> = {
  reserva_confirmada: '/admin/reservas',
  reserva_reprogramada: '/admin/reservas',
  personal_asignado: '/admin/reservas',
  personal_en_camino: '/admin/reservas',
  servicio_iniciado: '/admin/reservas',
  servicio_completado: '/admin/reservas',
  reserva_cancelada: '/admin/reservas',
  reserva_requiere_revision: '/admin/reservas',
  incidencia_reportada: '/admin/soporte?vista=incidencias',
  pago_procesado: '/admin/pagos',
  reembolso_procesado: '/admin/pagos',
  resena_recibida: '/admin/resenas',
  ticket_abierto: '/admin/soporte',
  ticket_respondido: '/admin/soporte',
  ticket_sla_por_vencer: '/admin/soporte',
  verificacion_pendiente: '/admin/verificaciones',
  aviso_administrador: null,
};
