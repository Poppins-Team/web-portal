import { BadgeCheck, CircleX, CirclePlus, MessageSquare, Pencil, Percent } from 'lucide-react';

/** Único diccionario de las acciones de la bitácora (`accion` del backend): lo usan la tabla, el filtro y los historiales. */
const ACCION: Record<string, string> = {
  // Empresas y responsables desde el backoffice (BACKEND-3 G4)
  crear_empresa: 'Creó la empresa (alta asistida)',
  editar_empresa: 'Editó los datos de la empresa',
  editar_datos_legales_empresa: 'Cambió datos legales (razón social o RNC)',
  cambiar_logo_empresa: 'Cambió el logo',
  subir_documentos_empresa: 'Subió documentos a nombre de la empresa',
  crear_zona_empresa: 'Agregó una zona',
  editar_zona_empresa: 'Cambió el sector de una zona',
  eliminar_zona_empresa: 'Borró una zona',
  editar_servicio_empresa: 'Editó un servicio de la empresa',
  eliminar_servicio_empresa: 'Quitó un servicio de la empresa',
  editar_adicional_empresa: 'Editó un adicional de la empresa',
  eliminar_adicional_empresa: 'Quitó un adicional de la empresa',
  crear_cupo: 'Abrió un cupo',
  editar_cupo: 'Editó un cupo',
  eliminar_cupo: 'Borró un cupo',
  certificar_empresa: 'Certificó la empresa',
  rechazar_empresa: 'Rechazó la certificación',
  suspender_empresa: 'Suspendió la empresa',
  reactivar_empresa: 'Reactivó la empresa',
  cambiar_comision: 'Cambió la comisión',
  aprobar_personal: 'Aprobó la verificación',
  rechazar_personal: 'Rechazó la verificación',
  cancelar_reserva: 'Canceló la reserva',
  reembolsar_pago: 'Reembolsó el pago',
  suspender_cuenta: 'Suspendió la cuenta',
  reactivar_cuenta: 'Reactivó la cuenta',
  editar_credenciales: 'Cambió las credenciales',
  eliminar_cuenta: 'Eliminó la cuenta',
  moderar_resena: 'Moderó la reseña',
  resolver_ticket: 'Resolvió el ticket',
  asignar_ticket: 'Asignó el ticket',
  crear_cuenta: 'Creó la cuenta',
  editar_perfil: 'Editó los datos',
  crear_direccion: 'Agregó una dirección',
  editar_direccion: 'Editó una dirección',
  eliminar_direccion: 'Borró una dirección',
  crear_telefono: 'Agregó un teléfono',
  editar_telefono: 'Editó un teléfono',
  eliminar_telefono: 'Borró un teléfono',
  eliminar_metodo_pago: 'Borró un método de pago',
  crear_sector: 'Creó el sector',
  editar_sector: 'Editó el sector',
  activar_sector: 'Reactivó el sector',
  desactivar_sector: 'Desactivó el sector',
  eliminar_sector: 'Eliminó el sector',
  // Personal desde el backoffice (BACKEND-3 G5)
  editar_personal: 'Editó los datos del personal',
  subir_documentos_personal: 'Subió documentos a nombre del personal',
  cambiar_foto_personal: 'Cambió la foto del personal',
  // Reservas desde el backoffice (BACKEND-3 G6)
  crear_reserva: 'Creó la reserva a nombre del hogar',
  editar_reserva: 'Editó las instrucciones de la reserva',
  asignar_personal: 'Asignó el personal',
  reasignar_personal: 'Reasignó el personal',
  reprogramar_reserva: 'Reprogramó la reserva',
  resolver_revision_reserva: 'Resolvió la revisión de la reserva',
  // Tickets, incidencias y avisos desde el backoffice (BACKEND-3 G7)
  crear_ticket: 'Abrió el ticket a nombre de otro',
  reabrir_ticket: 'Reabrió el ticket',
  editar_ticket: 'Cambió el tipo o la prioridad del ticket',
  crear_incidencia: 'Registró la incidencia a nombre del personal',
  enviar_aviso: 'Envió un aviso',
  // Ajustes de dinero y liquidación (BACKEND-3 G8)
  crear_ajuste: 'Creó un ajuste de dinero',
  anular_ajuste: 'Anuló el ajuste de dinero',
  liquidar_ajuste: 'Liquidó el ajuste de dinero',
  liquidar_pago: 'Liquidó el pago',
  // Catálogo, configuración, seguridad y cuenta propia
  crear_categoria: 'Creó la categoría',
  editar_categoria: 'Editó la categoría',
  activar_categoria: 'Reactivó la categoría',
  desactivar_categoria: 'Desactivó la categoría',
  eliminar_categoria: 'Eliminó la categoría',
  crear_servicio_adicional: 'Creó el servicio adicional',
  editar_servicio_adicional: 'Editó el servicio adicional',
  eliminar_servicio_adicional: 'Eliminó el servicio adicional',
  cambiar_parametro: 'Cambió un parámetro general',
  cambiar_nivel_administrador: 'Cambió el nivel del administrador',
  actualizar_credenciales_propias: 'Cambió sus credenciales',
  actualizar_perfil_propio: 'Editó su perfil',
  cerrar_otras_sesiones: 'Cerró sus otras sesiones',
  cerrar_todas_las_sesiones: 'Cerró todas sus sesiones',
  solicitar_supresion: 'Solicitó la supresión de la cuenta',
  anonimizar_cuenta: 'Anonimizó la cuenta',
  // Pagos, soporte, reseñas y consultas sensibles
  conciliar_pagos: 'Concilió los pagos',
  reintentar_reembolso: 'Reintentó el reembolso',
  cambiar_estado_incidencia: 'Cambió el estado de la incidencia',
  responder_ticket: 'Respondió el ticket',
  reportar_resena: 'Reportó la reseña',
  ver_documento: 'Consultó un documento',
  ver_reserva: 'Consultó la reserva',
};

/** Etiqueta en palabras de una acción de la bitácora; una acción que no conoce se muestra tal cual. */
export const etiquetaAccion = (accion: string): string => ACCION[accion] ?? accion;

/** Acciones que el backend escribe en la bitácora (backend 0e25bcb): las opciones del filtro «Acción». */
export const ACCIONES_BITACORA: readonly string[] = (
  'activar_categoria activar_sector actualizar_credenciales_propias actualizar_perfil_propio anonimizar_cuenta anular_ajuste ' +
  'aprobar_personal asignar_personal asignar_ticket cambiar_comision cambiar_estado_incidencia cambiar_foto_personal ' +
  'cambiar_logo_empresa cambiar_nivel_administrador cambiar_parametro cancelar_reserva cerrar_otras_sesiones ' +
  'cerrar_todas_las_sesiones certificar_empresa conciliar_pagos crear_ajuste crear_categoria crear_cuenta crear_cupo ' +
  'crear_direccion crear_empresa crear_incidencia crear_reserva crear_sector crear_servicio_adicional crear_telefono ' +
  'crear_ticket crear_zona_empresa desactivar_categoria desactivar_sector editar_adicional_empresa editar_categoria ' +
  'editar_credenciales editar_cupo editar_datos_legales_empresa editar_direccion editar_empresa editar_perfil editar_personal ' +
  'editar_reserva editar_sector editar_servicio_adicional editar_servicio_empresa editar_telefono editar_ticket ' +
  'editar_zona_empresa eliminar_adicional_empresa eliminar_categoria eliminar_cuenta eliminar_cupo eliminar_direccion ' +
  'eliminar_metodo_pago eliminar_sector eliminar_servicio_adicional eliminar_servicio_empresa eliminar_telefono ' +
  'eliminar_zona_empresa enviar_aviso liquidar_ajuste liquidar_pago moderar_resena reabrir_ticket reactivar_cuenta ' +
  'reactivar_empresa reasignar_personal rechazar_empresa rechazar_personal reembolsar_pago reintentar_reembolso ' +
  'reportar_resena reprogramar_reserva resolver_revision_reserva resolver_ticket responder_ticket solicitar_supresion ' +
  'subir_documentos_empresa subir_documentos_personal suspender_cuenta suspender_empresa ver_documento ver_reserva'
).split(' ');

/** Ícono de una acción de la bitácora, para las líneas del historial. */
export const iconoAccion = (accion: string) =>
  /certificar|aprobar/.test(accion) ? BadgeCheck : /suspender|rechazar/.test(accion) ? CircleX : /comision/.test(accion) ? Percent : /crear/.test(accion) ? CirclePlus : /responder/.test(accion) ? MessageSquare : Pencil;

/** Acciones que la bitácora resalta en su propia fila (G4: razón social y RNC). */
export const ACCIONES_RESALTADAS: ReadonlySet<string> = new Set(['editar_datos_legales_empresa']);

