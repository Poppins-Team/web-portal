/**
 * Catálogo único de rutas de la API consumidas por el portal (ORDEN-ALAN-WEB-2, W2 & PW-18).
 * Todas las entradas deben existir en `contrato/openapi.yaml` con su método HTTP.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RutaApi {
  readonly metodo: HttpMethod;
  readonly plantilla: string;
}

export const RUTAS = {
  // Comunes y registro
  yo: { metodo: 'GET', plantilla: '/yo' },
  yoActualizar: { metodo: 'PATCH', plantilla: '/yo' },
  yoCredenciales: { metodo: 'PATCH', plantilla: '/yo/credenciales' },
  yoCerrarSesiones: { metodo: 'POST', plantilla: '/yo/cerrar-sesiones' },
  yoConsentimiento: { metodo: 'POST', plantilla: '/yo/consentimiento' },
  notificaciones: { metodo: 'GET', plantilla: '/notificaciones' },
  notificacionLeida: { metodo: 'PATCH', plantilla: '/notificaciones/{id}/leida' },
  notificacionesLeerTodas: { metodo: 'POST', plantilla: '/notificaciones/leer-todas' },
  registroEmpresa: { metodo: 'POST', plantilla: '/registro/empresa' },
  catalogoCategorias: { metodo: 'GET', plantilla: '/catalogo/categorias' },
  catalogoAdicionales: { metodo: 'GET', plantilla: '/catalogo/servicios-adicionales' },
  catalogoSectores: { metodo: 'GET', plantilla: '/catalogo/sectores' },

  // Portal de empresa
  empresaPerfil: { metodo: 'GET', plantilla: '/empresa/perfil' },
  empresaPerfilActualizar: { metodo: 'PATCH', plantilla: '/empresa/perfil' },
  empresaPerfilLogo: { metodo: 'PUT', plantilla: '/empresa/perfil/logo' },
  empresaVerificacion: { metodo: 'GET', plantilla: '/empresa/verificacion' },
  empresaVerificacionDocumentos: { metodo: 'POST', plantilla: '/empresa/verificacion/documentos' },
  empresaReservas: { metodo: 'GET', plantilla: '/empresa/reservas' },
  empresaReservaDetalle: { metodo: 'GET', plantilla: '/empresa/reservas/{id}' },
  empresaReservaAsignar: { metodo: 'POST', plantilla: '/empresa/reservas/{id}/asignar' },
  empresaReservaReasignar: { metodo: 'POST', plantilla: '/empresa/reservas/{id}/reasignar' },
  empresaReservaCancelar: { metodo: 'POST', plantilla: '/empresa/reservas/{id}/cancelar' },
  empresaAgenda: { metodo: 'GET', plantilla: '/empresa/agenda' },
  empresaCupos: { metodo: 'GET', plantilla: '/empresa/cupos' },
  empresaCupoCrear: { metodo: 'POST', plantilla: '/empresa/cupos' },
  empresaCupoActualizar: { metodo: 'PATCH', plantilla: '/empresa/cupos/{id}' },
  empresaCupoEliminar: { metodo: 'DELETE', plantilla: '/empresa/cupos/{id}' },
  empresaZonas: { metodo: 'GET', plantilla: '/empresa/zonas' },
  empresaZonaCrear: { metodo: 'POST', plantilla: '/empresa/zonas' },
  empresaZonaActualizar: { metodo: 'PATCH', plantilla: '/empresa/zonas/{id}' },
  empresaZonaEliminar: { metodo: 'DELETE', plantilla: '/empresa/zonas/{id}' },
  empresaServicios: { metodo: 'GET', plantilla: '/empresa/servicios' },
  empresaServicioGuardar: { metodo: 'PUT', plantilla: '/empresa/servicios/{id}' },
  empresaServicioEliminar: { metodo: 'DELETE', plantilla: '/empresa/servicios/{id}' },
  empresaAdicionales: { metodo: 'GET', plantilla: '/empresa/servicios-adicionales' },
  empresaAdicionalGuardar: { metodo: 'PUT', plantilla: '/empresa/servicios-adicionales/{id}' },
  empresaAdicionalEliminar: { metodo: 'DELETE', plantilla: '/empresa/servicios-adicionales/{id}' },
  empresaPersonal: { metodo: 'GET', plantilla: '/empresa/personal' },
  empresaPersonalCrear: { metodo: 'POST', plantilla: '/empresa/personal' },
  empresaPersonalDetalle: { metodo: 'GET', plantilla: '/empresa/personal/{id}' },
  empresaPersonalSuspender: { metodo: 'POST', plantilla: '/empresa/personal/{id}/suspender' },
  empresaPersonalReactivar: { metodo: 'POST', plantilla: '/empresa/personal/{id}/reactivar' },
  empresaPersonalActualizar: { metodo: 'PATCH', plantilla: '/empresa/personal/{id}' },
  empresaPersonalEliminar: { metodo: 'DELETE', plantilla: '/empresa/personal/{id}' },
  empresaPersonalCredenciales: { metodo: 'PATCH', plantilla: '/empresa/personal/{id}/credenciales' },
  empresaPersonalFoto: { metodo: 'PUT', plantilla: '/empresa/personal/{id}/foto' },
  empresaPersonalDocumentos: { metodo: 'POST', plantilla: '/empresa/personal/{id}/documentos' },
  empresaResponsables: { metodo: 'GET', plantilla: '/empresa/responsables' },
  empresaResponsableInvitar: { metodo: 'POST', plantilla: '/empresa/responsables' },
  empresaPagos: { metodo: 'GET', plantilla: '/empresa/pagos' },
  empresaMetricas: { metodo: 'GET', plantilla: '/empresa/metricas' },
  empresaResenas: { metodo: 'GET', plantilla: '/empresa/resenas' },
  empresaResenaReportar: { metodo: 'POST', plantilla: '/empresa/resenas/{id}/reportar' },
  empresaTickets: { metodo: 'GET', plantilla: '/empresa/tickets' },
  empresaTicketCrear: { metodo: 'POST', plantilla: '/empresa/tickets' },
  empresaTicketDetalle: { metodo: 'GET', plantilla: '/empresa/tickets/{id}' },
  empresaTicketMensaje: { metodo: 'POST', plantilla: '/empresa/tickets/{id}/mensajes' },

  // Backoffice administrativo
  adminCuentas: { metodo: 'GET', plantilla: '/admin/cuentas' },
  adminCuentaDetalle: { metodo: 'GET', plantilla: '/admin/cuentas/{rol}/{id}' },
  adminCuentaEliminar: { metodo: 'DELETE', plantilla: '/admin/cuentas/{rol}/{id}' },
  adminCuentaCredenciales: { metodo: 'PATCH', plantilla: '/admin/cuentas/{rol}/{id}/credenciales' },
  adminCuentaSuspender: { metodo: 'POST', plantilla: '/admin/cuentas/{rol}/{id}/suspender' },
  adminCuentaReactivar: { metodo: 'POST', plantilla: '/admin/cuentas/{rol}/{id}/reactivar' },
  adminAdministradoresCrear: { metodo: 'POST', plantilla: '/admin/administradores' },
  adminAdministradorNivel: { metodo: 'PATCH', plantilla: '/admin/administradores/{id}/nivel' },
  adminEmpresas: { metodo: 'GET', plantilla: '/admin/empresas' },
  adminEmpresaDetalle: { metodo: 'GET', plantilla: '/admin/empresas/{id}' },
  adminEmpresaCertificar: { metodo: 'POST', plantilla: '/admin/empresas/{id}/certificar' },
  adminEmpresaRechazar: { metodo: 'POST', plantilla: '/admin/empresas/{id}/rechazar' },
  adminEmpresaSuspender: { metodo: 'POST', plantilla: '/admin/empresas/{id}/suspender' },
  adminEmpresaReactivar: { metodo: 'POST', plantilla: '/admin/empresas/{id}/reactivar' },
  adminEmpresaComision: { metodo: 'PATCH', plantilla: '/admin/empresas/{id}/comision' },
  adminVerificaciones: { metodo: 'GET', plantilla: '/admin/verificaciones' },
  adminVerificacionDetalle: { metodo: 'GET', plantilla: '/admin/verificaciones/personal/{id}' },
  adminVerificacionAprobar: { metodo: 'POST', plantilla: '/admin/verificaciones/personal/{id}/aprobar' },
  adminVerificacionRechazar: { metodo: 'POST', plantilla: '/admin/verificaciones/personal/{id}/rechazar' },
  adminDocumentoUrl: { metodo: 'GET', plantilla: '/admin/documentos/{tipo}/{id}/url' },
  adminReservas: { metodo: 'GET', plantilla: '/admin/reservas' },
  adminReservaDetalle: { metodo: 'GET', plantilla: '/admin/reservas/{id}' },
  adminReservaCancelar: { metodo: 'POST', plantilla: '/admin/reservas/{id}/cancelar' },
  adminSectores: { metodo: 'GET', plantilla: '/admin/sectores' },
  adminSectorCrear: { metodo: 'POST', plantilla: '/admin/sectores' },
  adminSector: { metodo: 'GET', plantilla: '/admin/sectores/{id}' },
  adminSectorActualizar: { metodo: 'PATCH', plantilla: '/admin/sectores/{id}' },
  adminSectorEliminar: { metodo: 'DELETE', plantilla: '/admin/sectores/{id}' },
  adminCategorias: { metodo: 'GET', plantilla: '/admin/categorias' },
  adminCategoriaCrear: { metodo: 'POST', plantilla: '/admin/categorias' },
  adminCategoriaActualizar: { metodo: 'PATCH', plantilla: '/admin/categorias/{id}' },
  adminCategoriaEliminar: { metodo: 'DELETE', plantilla: '/admin/categorias/{id}' },
  adminAdicionales: { metodo: 'GET', plantilla: '/admin/servicios-adicionales' },
  adminAdicionalCrear: { metodo: 'POST', plantilla: '/admin/servicios-adicionales' },
  adminAdicionalActualizar: { metodo: 'PATCH', plantilla: '/admin/servicios-adicionales/{id}' },
  adminAdicionalEliminar: { metodo: 'DELETE', plantilla: '/admin/servicios-adicionales/{id}' },
  adminTickets: { metodo: 'GET', plantilla: '/admin/tickets' },
  adminTicketDetalle: { metodo: 'GET', plantilla: '/admin/tickets/{id}' },
  adminTicketAsignar: { metodo: 'POST', plantilla: '/admin/tickets/{id}/asignar' },
  adminTicketMensaje: { metodo: 'POST', plantilla: '/admin/tickets/{id}/mensajes' },
  adminTicketResolver: { metodo: 'POST', plantilla: '/admin/tickets/{id}/resolver' },
  adminIncidencias: { metodo: 'GET', plantilla: '/admin/incidencias' },
  adminIncidenciaEstado: { metodo: 'PATCH', plantilla: '/admin/incidencias/{id}' },
  adminResenas: { metodo: 'GET', plantilla: '/admin/resenas' },
  adminResenaModerar: { metodo: 'POST', plantilla: '/admin/resenas/{id}/moderar' },
  adminPagos: { metodo: 'GET', plantilla: '/admin/pagos' },
  adminPagoDetalle: { metodo: 'GET', plantilla: '/admin/pagos/{id}' },
  adminPagoReembolsar: { metodo: 'POST', plantilla: '/admin/pagos/{id}/reembolsar' },
  adminLiquidaciones: { metodo: 'POST', plantilla: '/admin/liquidaciones' },
  adminPagosConciliacion: { metodo: 'GET', plantilla: '/admin/pagos/conciliacion' },
  adminReembolsosPendientes: { metodo: 'GET', plantilla: '/admin/reembolsos/pendientes' },
  adminBitacora: { metodo: 'GET', plantilla: '/admin/bitacora' },
  adminReportes: { metodo: 'GET', plantilla: '/admin/reportes/{tipo}' },
  adminConfiguracion: { metodo: 'GET', plantilla: '/admin/configuracion' },
  adminConfiguracionActualizar: { metodo: 'PATCH', plantilla: '/admin/configuracion' },
} as const satisfies Record<string, RutaApi>;

export function construirRuta(
  ruta: RutaApi,
  params?: Record<string, string>
): string {
  if (!params) return ruta.plantilla;
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replace(`{${key}}`, encodeURIComponent(value)),
    ruta.plantilla
  );
}
