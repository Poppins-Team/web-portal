/**
 * Servicios del backoffice (ORDEN-ALAN-WEB-3, W2/W6). Cada función usa los tipos generados del
 * contrato (`Peticion` / `Respuesta` / `Consulta`), mapea a los modelos de `types.ts` y deja que los
 * errores de la API suban hasta la pantalla (nada se convierte en 0 ni en lista vacía).
 */
import type {
  AdminSector,
  AccountRole,
  HouseholdAddress,
  HouseholdPaymentMethod,
  HouseholdPhone,
  AccountStatus,
  AdminIncident,
  AdminBookingDetail,
  AdminBookingRow,
  AdminCompany,
  AdminCompanyDetail,
  AdminConfigParams,
  AdminPayment,
  AdminPaymentDetail,
  AdminPaymentsSummary,
  AdminReport,
  AdminReview,
  AdminRole,
  AuditEvent,
  CatalogAddon,
  CatalogCategory,
  CertificationStatus,
  Page,
  PendingRefundItem,
  Reconciliation,
  ReportType,
  ReviewModerationStatus,
  IncidentStatus,
  StaffVerificationDetail,
  SupportTicketDetail,
  SupportTicketRow,
  TicketMessage,
  UserAccount,
  UserAccountDetail,
  VerificationRow,
  VerificationStatus,
  AdminPaymentSession,
  NewAdminBookingInput,
  ReviewResolution,
  SuggestedStaff,
  AdminNoticeInput,
  IncidentType,
  NewAdminTicketInput,
  TicketKind,
  TicketPriority,
  AdminAdjustment,
  NewAdjustmentInput,
  SettlementResult,
} from './types';
import { apiClient, centavosToRD, clampPageLimit, construirRuta, rdToCentavos, RUTAS } from '@/lib/api';
import type { Consulta, Pagina, Peticion, Respuesta } from '@/lib/api/tipos';
import { nombreCompleto } from '@/lib/api/mapeo';
import { addDays, isoSD, parseLocalDate, toISODate } from '@/utils/dates';

/** Tamaño de página de todas las listas del backoffice (D-4). */
export const TAMANO_PAGINA_ADMIN = 25;

function pagina<A, B>(res: Pagina<A>, items: B[]): Page<B> {
  return { items, page: res.pagina, limit: res.limite, total: res.total };
}

const rd = (centavos: number): number => centavosToRD(centavos);
const rdOpt = (centavos: number | null): number | null => (centavos === null ? null : centavosToRD(centavos));
const nivel = (n: string | null | undefined): AdminRole | null =>
  n === 'superadmin' || n === 'operaciones' || n === 'soporte' || n === 'finanzas' ? n : null;

interface Paginacion {
  pagina?: number;
  limite?: number;
}
const paginacion = (p?: Paginacion) => ({
  pagina: p?.pagina ?? 1,
  limite: clampPageLimit(p?.limite ?? TAMANO_PAGINA_ADMIN),
});

/** Filtros de una lista tal como los nombra el contrato (sin la paginación, que va aparte). */
type Filtros<Q> = Partial<Omit<Q, 'pagina' | 'limite'>> & Paginacion;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Arma la consulta de una lista del backoffice (X2): quita los vacíos, recorta el texto y convierte
 * las fechas del formulario al día de Santo Domingo. El servidor toma `desde` incluida y `hasta`
 * excluida, así que "hasta el 31" viaja como el inicio del día 1 siguiente.
 */
export function armarConsulta<Q>(filtros: object): Q {
  const salida: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(filtros)) {
    if (clave === 'pagina' || clave === 'limite') continue;
    if (valor === undefined || valor === null) continue;
    const texto = typeof valor === 'string' ? valor.trim() : valor;
    if (texto === '') continue;
    if ((clave === 'desde' || clave === 'hasta') && typeof texto === 'string' && FECHA.test(texto)) {
      salida[clave] = clave === 'desde' ? isoSD(texto, '00:00') : isoSD(toISODate(addDays(parseLocalDate(texto), 1)), '00:00');
    } else {
      salida[clave] = texto;
    }
  }
  return { ...salida, ...paginacion(filtros as Paginacion) } as Q;
}

/* ============================== Cuentas ============================== */
type ApiCuentaFila = Respuesta<'/admin/cuentas', 'get'>['elementos'][number];
type ApiCuentaDetalle = Respuesta<'/admin/cuentas/{rol}/{id}', 'get'>;

function mapCuenta(a: ApiCuentaFila): UserAccount {
  return {
    id: a.id,
    role: a.rol,
    name: nombreCompleto({ nombres: a.nombres, apellidos: a.apellidos }),
    email: a.correo,
    status: a.estado,
    adminLevel: nivel(a.nivel),
    companyId: a.idEmpresa,
    companyName: a.empresa,
    createdAt: a.fechaCreacion,
  };
}

function mapCuentaDetalle(a: ApiCuentaDetalle): UserAccountDetail {
  return {
    ...mapCuenta(a),
    firstNames: a.nombres,
    lastNames: a.apellidos,
    phone: a.telefono,
    totalBookings: a.totalReservas,
    tickets: a.tickets.map((t) => ({
      id: t.idTicket,
      code: t.codigo,
      type: t.tipo,
      priority: t.prioridad,
      status: t.estado,
      bookingId: t.idReserva,
      createdAt: t.fechaCreacion,
    })),
    incidents: a.incidencias.map((i) => ({
      id: i.idIncidencia,
      bookingId: i.idReserva,
      type: i.tipo,
      status: i.estado,
      createdAt: i.fechaCreacion,
    })),
  };
}

export type FiltrosCuentas = Filtros<Consulta<'/admin/cuentas', 'get'>> & {
  rol?: AccountRole;
  estado?: AccountStatus;
};

export const adminUserRepo = {
  async list(filters: FiltrosCuentas = {}, opciones?: { signal?: AbortSignal }): Promise<Page<UserAccount>> {
    const query = armarConsulta<Consulta<'/admin/cuentas', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/cuentas', 'get'>>(construirRuta(RUTAS.adminCuentas), { query, signal: opciones?.signal });
    return pagina(res, res.elementos.map(mapCuenta));
  },

  async getById(rol: AccountRole, id: string): Promise<UserAccountDetail> {
    const res = await apiClient.get<ApiCuentaDetalle>(construirRuta(RUTAS.adminCuentaDetalle, { rol, id }));
    return mapCuentaDetalle(res);
  },

  async createAdmin(payload: {
    nombres: string;
    apellidos: string;
    correo: string;
    contrasena: string;
    nivel: Exclude<AdminRole, 'superadmin'>;
    versionPolitica: string;
  }): Promise<UserAccountDetail> {
    const body: Peticion<'/admin/administradores', 'post'> = {
      nombres: payload.nombres.trim(),
      apellidos: payload.apellidos.trim(),
      correo: payload.correo.trim(),
      contrasena: payload.contrasena,
      nivel: payload.nivel,
      versionPolitica: payload.versionPolitica,
    };
    const res = await apiClient.post<ApiCuentaDetalle>(construirRuta(RUTAS.adminAdministradoresCrear), body, {
      idempotencyKey: true,
    });
    return mapCuentaDetalle(res);
  },

  async changeAdminLevel(id: string, nuevoNivel: Exclude<AdminRole, 'superadmin'>): Promise<UserAccountDetail> {
    const body: Peticion<'/admin/administradores/{id}/nivel', 'patch'> = { nivel: nuevoNivel };
    const res = await apiClient.patch<ApiCuentaDetalle>(construirRuta(RUTAS.adminAdministradorNivel, { id }), body);
    return mapCuentaDetalle(res);
  },

  async updateCredentials(
    rol: AccountRole,
    id: string,
    payload: { correo?: string; contrasena?: string }
  ): Promise<void> {
    const body: Peticion<'/admin/cuentas/{rol}/{id}/credenciales', 'patch'> = {
      ...(payload.correo?.trim() ? { correo: payload.correo.trim() } : {}),
      ...(payload.contrasena ? { contrasena: payload.contrasena } : {}),
    };
    if (Object.keys(body).length === 0) throw new Error('Indica el nuevo correo o la nueva contraseña.');
    await apiClient.patch(construirRuta(RUTAS.adminCuentaCredenciales, { rol, id }), body);
  },

  /** El contrato no define cuerpo para suspender/reactivar; el servidor exige un objeto JSON vacío. */
  /**
   * Con `forzar`, un personal con reservas asignadas se suspende igual: el servidor marca sus reservas
   * confirmadas para revisión (DEC-05). Sin `forzar`, responde 409 `staff_has_assignments` con la lista.
   */
  async suspend(rol: AccountRole, id: string, opciones: { forzar?: boolean } = {}): Promise<UserAccountDetail> {
    const body: Peticion<'/admin/cuentas/{rol}/{id}/suspender', 'post'> = opciones.forzar ? { forzar: true } : {};
    const res = await apiClient.post<ApiCuentaDetalle>(construirRuta(RUTAS.adminCuentaSuspender, { rol, id }), body);
    return mapCuentaDetalle(res);
  },

  async reactivate(rol: AccountRole, id: string): Promise<UserAccountDetail> {
    const res = await apiClient.post<ApiCuentaDetalle>(construirRuta(RUTAS.adminCuentaReactivar, { rol, id }), {});
    return mapCuentaDetalle(res);
  },

  /** `forzar` viaja en la consulta (`?forzar=true`), con el mismo efecto que al suspender. */
  async remove(rol: AccountRole, id: string, opciones: { forzar?: boolean } = {}): Promise<'eliminado' | 'anonimizado'> {
    const res = await apiClient.delete<Respuesta<'/admin/cuentas/{rol}/{id}', 'delete'>>(
      construirRuta(RUTAS.adminCuentaEliminar, { rol, id }),
      opciones.forzar ? { query: { forzar: 'true' } } : undefined
    );
    return res.resultado;
  },
};

/* ============================== Empresas ============================== */
type ApiEmpresaFila = Respuesta<'/admin/empresas', 'get'>['elementos'][number];
type ApiEmpresaDetalle = Respuesta<'/admin/empresas/{id}', 'get'>;

function mapEmpresa(c: ApiEmpresaFila): AdminCompany {
  return {
    id: c.idEmpresa,
    legalName: c.razonSocial,
    name: c.nombreComercial,
    rnc: c.rnc,
    status: c.estado,
    certifiedAt: c.fechaCertificacion,
    createdAt: c.fechaCreacion,
    pendingVerification: c.verificacionPendiente,
    rating: c.calificacionPromedio,
    totalReviews: c.totalResenas,
    staffCount: c.totalPersonal,
    commissionRate: c.tasaComision,
  };
}

function mapEmpresaDetalle(c: ApiEmpresaDetalle): AdminCompanyDetail {
  return {
    ...mapEmpresa(c),
    email: c.correoEmpresarial,
    phone: c.telefono,
    address: c.direccionFiscal,
    description: c.descripcion,
    zones: c.zonas.map((z) => ({ id: z.idZona, zone: z.zona, province: z.provincia })),
    responsibles: c.responsables.map((r) => ({
      id: r.idResponsable,
      name: nombreCompleto({ nombres: r.nombres, apellidos: r.apellidos }),
      email: r.correo,
      status: r.estado,
    })),
    bank: c.banco ?? null,
    maskedAccountNumber: c.numeroCuentaEnmascarado ?? null,
    logoUrl: c.logoUrl ?? null,
    verifications: c.verificaciones.map((v) => ({
      id: v.idVerificacion,
      status: v.estado,
      observations: v.observaciones,
      submittedAt: v.fechaEnvio,
      decidedAt: v.fechaDecision,
      documents: v.documentos.map((d) => ({ id: d.idDocumento, type: d.tipo })),
    })),
  };
}

export const adminCompanyRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/empresas', 'get'>> & { estado?: CertificationStatus } = {},
    opciones?: { signal?: AbortSignal }
  ): Promise<Page<AdminCompany>> {
    const query = armarConsulta<Consulta<'/admin/empresas', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/empresas', 'get'>>(construirRuta(RUTAS.adminEmpresas), { query, signal: opciones?.signal });
    return pagina(res, res.elementos.map(mapEmpresa));
  },

  async getById(id: string): Promise<AdminCompanyDetail> {
    const res = await apiClient.get<ApiEmpresaDetalle>(construirRuta(RUTAS.adminEmpresaDetalle, { id }));
    return mapEmpresaDetalle(res);
  },

  /**
   * Alta asistida (BACKEND-3 G4, D-1): la empresa nace pendiente y el responsable principal sin contraseña; Auth le
   * envía el correo para fijarla. `correoEnviado: false` = el correo no salió y la persona usa «Olvidé mi contraseña».
   */
  async create(cuerpo: Peticion<'/admin/empresas', 'post'>): Promise<{ idEmpresa: string; nombre: string; correoEnviado: boolean }> {
    const res = await apiClient.post<Respuesta<'/admin/empresas', 'post'>>(construirRuta(RUTAS.adminEmpresaCrear), cuerpo);
    return { idEmpresa: res.empresa.idEmpresa, nombre: res.empresa.nombreComercial, correoEnviado: res.correoEnviado };
  },

  async certify(id: string): Promise<AdminCompanyDetail> {
    const res = await apiClient.post<ApiEmpresaDetalle>(construirRuta(RUTAS.adminEmpresaCertificar, { id }), {});
    return mapEmpresaDetalle(res);
  },

  /** Al rechazar, la empresa permanece en `pendiente` y las observaciones llegan a la empresa. */
  async reject(id: string, observaciones: string): Promise<AdminCompanyDetail> {
    const clean = observaciones.trim();
    if (!clean) throw new Error('Debes indicar observaciones para rechazar la certificación.');
    const body: Peticion<'/admin/empresas/{id}/rechazar', 'post'> = { observaciones: clean };
    const res = await apiClient.post<ApiEmpresaDetalle>(construirRuta(RUTAS.adminEmpresaRechazar, { id }), body);
    return mapEmpresaDetalle(res);
  },

  /**
   * DEC-04: si la empresa tiene reservas activas y no se indica `politicaReservas`, el servidor responde
   * 409 `company_has_active_bookings` con la lista y no cambia nada. `mantener` deja operar lo ya
   * reservado; `cancelar` cancela y reembolsa las confirmadas.
   */
  async suspend(id: string, motivo: string, politicaReservas?: 'mantener' | 'cancelar'): Promise<AdminCompanyDetail> {
    const clean = motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo de suspensión.');
    const body: Peticion<'/admin/empresas/{id}/suspender', 'post'> = {
      motivo: clean,
      ...(politicaReservas ? { politicaReservas } : {}),
    };
    const res = await apiClient.post<ApiEmpresaDetalle>(construirRuta(RUTAS.adminEmpresaSuspender, { id }), body);
    return mapEmpresaDetalle(res);
  },

  async reactivate(id: string): Promise<AdminCompanyDetail> {
    const res = await apiClient.post<ApiEmpresaDetalle>(construirRuta(RUTAS.adminEmpresaReactivar, { id }), {});
    return mapEmpresaDetalle(res);
  },

  /** `null` devuelve a la empresa a la comisión general de la configuración. */
  async updateCommission(id: string, tasaComision: number | null): Promise<number | null> {
    const body: Peticion<'/admin/empresas/{id}/comision', 'patch'> = { tasaComision };
    const res = await apiClient.patch<Respuesta<'/admin/empresas/{id}/comision', 'patch'>>(
      construirRuta(RUTAS.adminEmpresaComision, { id }),
      body
    );
    return res.tasaComision;
  },
};

/* ============================== Verificaciones ============================== */
type ApiVerificacionFila = Respuesta<'/admin/verificaciones', 'get'>['elementos'][number];
type ApiVerificacionDetalle = Respuesta<'/admin/verificaciones/personal/{id}', 'get'>;

function mapVerificacion(v: ApiVerificacionFila): VerificationRow {
  return {
    kind: v.tipo,
    id: v.idVerificacion,
    subjectId: v.idSujeto,
    name: v.nombre,
    companyId: v.idEmpresa,
    companyName: v.empresa,
    status: v.estado,
    submittedAt: v.fechaEnvio,
    decidedAt: v.fechaDecision,
    documents: v.documentos.map((d) => ({ type: d.tipo })),
  };
}

function mapVerificacionDetalle(v: ApiVerificacionDetalle): StaffVerificationDetail {
  return {
    id: v.idVerificacion,
    status: v.estado,
    observations: v.observaciones,
    submittedAt: v.fechaEnvio,
    decidedAt: v.fechaDecision,
    current: v.vigente,
    staff: {
      id: v.personal.idPersonal,
      name: nombreCompleto({ nombres: v.personal.nombres, apellidos: v.personal.apellidos }),
      email: v.personal.correo,
      verificationStatus: v.personal.estadoVerificacion,
      accountStatus: v.personal.estadoCuenta,
    },
    company: { id: v.empresa.idEmpresa, name: v.empresa.nombreComercial, status: v.empresa.estado },
    documents: v.documentos.map((d) => ({ id: d.idDocumento, type: d.tipo })),
    history: v.historial.map((h) => ({
      id: h.idVerificacion,
      status: h.estado,
      observations: h.observaciones,
      submittedAt: h.fechaEnvio,
      decidedAt: h.fechaDecision,
    })),
  };
}

export const adminVerificationRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/verificaciones', 'get'>> & {
      tipo?: 'empresa' | 'personal';
      estado?: VerificationStatus;
    } = {}
  ): Promise<Page<VerificationRow>> {
    const query = armarConsulta<Consulta<'/admin/verificaciones', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/verificaciones', 'get'>>(
      construirRuta(RUTAS.adminVerificaciones),
      { query }
    );
    return pagina(res, res.elementos.map(mapVerificacion));
  },

  async getStaff(id: string): Promise<StaffVerificationDetail> {
    const res = await apiClient.get<ApiVerificacionDetalle>(construirRuta(RUTAS.adminVerificacionDetalle, { id }));
    return mapVerificacionDetalle(res);
  },

  /** `id` es el `idDocumento` que trae el detalle (no el de la verificación). */
  async getDocumentUrl(tipo: 'empresa' | 'personal', id: string): Promise<string> {
    const res = await apiClient.get<Respuesta<'/admin/documentos/{tipo}/{id}/url', 'get'>>(
      construirRuta(RUTAS.adminDocumentoUrl, { tipo, id })
    );
    return res.url;
  },

  async approve(id: string): Promise<StaffVerificationDetail> {
    const res = await apiClient.post<ApiVerificacionDetalle>(construirRuta(RUTAS.adminVerificacionAprobar, { id }), {});
    return mapVerificacionDetalle(res);
  },

  async reject(id: string, observaciones: string): Promise<StaffVerificationDetail> {
    const clean = observaciones.trim();
    if (!clean) throw new Error('Debes ingresar una observación para rechazar la verificación.');
    const body: Peticion<'/admin/verificaciones/personal/{id}/rechazar', 'post'> = { observaciones: clean };
    const res = await apiClient.post<ApiVerificacionDetalle>(
      construirRuta(RUTAS.adminVerificacionRechazar, { id }),
      body
    );
    return mapVerificacionDetalle(res);
  },
};

/* ============================== Reservas ============================== */
type ApiReservaFila = Respuesta<'/admin/reservas', 'get'>['elementos'][number];
type ApiReservaDetalle = Respuesta<'/admin/reservas/{id}', 'get'>;

function mapReserva(r: ApiReservaFila): AdminBookingRow {
  return {
    id: r.idReserva,
    code: r.codigo,
    status: r.estado,
    dateTime: r.fechaHora,
    createdAt: r.fechaCreacion,
    companyId: r.idEmpresa,
    companyName: r.empresa,
    category: r.categoria,
    sector: r.sector,
    totalRD: rd(r.totalCentavos),
    requiresReview: r.requiereRevision ?? false,
    reviewReason: r.motivoRevision ?? null,
  };
}

function mapReservaDetalle(r: ApiReservaDetalle): AdminBookingDetail {
  return {
    ...mapReserva(r),
    householdId: r.idHogar,
    address: {
      alias: r.direccion.alias,
      street: r.direccion.calle,
      sector: r.direccion.sector,
      city: r.direccion.ciudad,
    },
    rooms: r.cantidadHabitaciones,
    notes: r.notas,
    cancelReason: r.motivoCancelacion,
    breakdown: {
      categoryRD: rd(r.desglose.precioCategoriaCentavos),
      addons: r.desglose.adicionales.map((a) => ({ name: a.nombre, priceRD: rd(a.precioCentavos) })),
      subtotalRD: rd(r.desglose.subtotalCentavos),
      itbisRD: rd(r.desglose.itbisCentavos),
      totalRD: rd(r.desglose.totalCentavos),
    },
    payment: r.pago
      ? {
          status: r.pago.estado,
          method: r.pago.metodoPago,
          chargedRD: rd(r.pago.montoCobradoCentavos),
          commissionRD: rd(r.pago.comisionCentavos),
          netRD: rd(r.pago.netoCentavos),
          refundedRD: rd(r.pago.montoReembolsadoCentavos),
          settlement: r.pago.estadoLiquidacion,
          reference: r.pago.referencia,
          date: r.pago.fechaTransaccion,
        }
      : null,
    staff: r.personal
      ? {
          id: r.personal.idPersonal,
          name: nombreCompleto({ nombres: r.personal.nombres, apellidos: r.personal.apellidos }),
          assignedAt: r.personal.fechaAsignacion,
          receptionConfirmedAt: r.personal.fechaConfirmacionRecepcion,
        }
      : null,
    arrivedAt: r.horaLlegada,
    startedAt: r.horaInicio,
    finishedAt: r.horaFin,
    milestones: r.hitos.map((h) => ({ event: h.evento, etaMinutes: h.etaMinutos, date: h.fecha })),
    incidents: r.incidencias.map((i) => ({
      id: i.idIncidencia,
      type: i.tipo,
      status: i.estado,
      createdAt: i.fechaCreacion,
    })),
    tickets: r.tickets.map((t) => ({
      id: t.idTicket,
      code: t.codigo,
      type: t.tipo,
      priority: t.prioridad,
      status: t.estado,
      createdAt: t.fechaCreacion,
    })),
  };
}

export const adminBookingRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/reservas', 'get'>> & { estado?: AdminBookingRow['status'] } = {}
  ): Promise<Page<AdminBookingRow>> {
    const query = armarConsulta<Consulta<'/admin/reservas', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/reservas', 'get'>>(construirRuta(RUTAS.adminReservas), { query });
    return pagina(res, res.elementos.map(mapReserva));
  },

  async getById(id: string): Promise<AdminBookingDetail> {
    const res = await apiClient.get<ApiReservaDetalle>(construirRuta(RUTAS.adminReservaDetalle, { id }));
    return mapReservaDetalle(res);
  },

  /** Devuelve el reembolso (RD$) que calculó el servidor. G6: el motivo es de 5 a 500 caracteres. */
  async cancelByIntervention(id: string, motivo: string): Promise<{ status: string; refundRD: number }> {
    const body: Peticion<'/admin/reservas/{id}/cancelar', 'post'> = { motivo: motivo.trim() };
    const res = await apiClient.post<Respuesta<'/admin/reservas/{id}/cancelar', 'post'>>(
      construirRuta(RUTAS.adminReservaCancelar, { id }),
      body,
      { idempotencyKey: true }
    );
    return { status: res.estado, refundRD: rd(res.reembolsoCentavos) };
  },

  /**
   * D-2 (G6): agenda a nombre del hogar con un método que ya guardó y el ticket de su solicitud. La empresa sale del
   * cupo (no se envía `idEmpresa`). La clave de idempotencia la fija el formulario para que un reintento no duplique.
   */
  async create(
    input: NewAdminBookingInput,
    motivo: string,
    claveIdempotencia: string
  ): Promise<{ booking: AdminBookingDetail; payment: AdminPaymentSession }> {
    const body: Peticion<'/admin/reservas', 'post'> = {
      idUsuario: input.householdId,
      idDireccion: input.addressId,
      idCategoria: input.categoryId,
      idCupo: input.slotId,
      adicionales: input.addonIds,
      idMetodoPago: input.paymentMethodId,
      idTicket: input.ticketId,
      motivo: motivo.trim(),
      ...(input.rooms !== undefined ? { cantidadHabitaciones: input.rooms } : {}),
      ...(input.notes?.trim() ? { notas: input.notes.trim() } : {}),
    };
    const res = await apiClient.post<Respuesta<'/admin/reservas', 'post'>>(construirRuta(RUTAS.adminReservaCrear), body, {
      idempotencyKey: claveIdempotencia,
    });
    return {
      booking: mapReservaDetalle(res),
      payment: { reference: res.sesionPago.referencia, url: res.sesionPago.urlPago, expiresAt: res.sesionPago.expira },
    };
  },

  /** Solo las instrucciones del servicio (las notas del hogar); vacías se borran (`null`). No hay notas internas. */
  async updateInstructions(id: string, instrucciones: string, motivo: string): Promise<AdminBookingDetail> {
    const body: Peticion<'/admin/reservas/{id}', 'patch'> = { instrucciones: instrucciones.trim() || null, motivo: motivo.trim() };
    const res = await apiClient.patch<Respuesta<'/admin/reservas/{id}', 'patch'>>(construirRuta(RUTAS.adminReservaActualizar, { id }), body);
    return mapReservaDetalle(res);
  },

  /** Las mismas reglas que ve la empresa; vacío si la reserva no está confirmada. */
  async suggestedStaff(id: string): Promise<SuggestedStaff[]> {
    const res = await apiClient.get<Respuesta<'/admin/reservas/{id}/personal-sugerido', 'get'>>(
      construirRuta(RUTAS.adminReservaPersonalSugerido, { id })
    );
    return res.elementos.map((p) => ({ id: p.idPersonal, name: nombreCompleto(p) }));
  },

  /** Asignar (sin personal) o reasignar (DEC-03, sigue confirmada) a alguien del personal sugerido. */
  async assignStaff(id: string, idPersonal: string, motivo: string, reasignar: boolean): Promise<AdminBookingDetail> {
    const body: Peticion<'/admin/reservas/{id}/asignar', 'post'> = { idPersonal, motivo: motivo.trim() };
    const ruta = construirRuta(reasignar ? RUTAS.adminReservaReasignar : RUTAS.adminReservaAsignar, { id });
    return mapReservaDetalle(await apiClient.post<Respuesta<'/admin/reservas/{id}/asignar', 'post'>>(ruta, body));
  },

  /**
   * D-3: otro cupo de la misma empresa, con el ticket del hogar o de la empresa. Si el personal no puede en el horario
   * nuevo, pierde la asignación (`personalRetirado`) y la reserva sigue confirmada sin personal.
   */
  async reschedule(id: string, idCupo: string, idTicket: string, motivo: string): Promise<{ booking: AdminBookingDetail; staffRemoved: boolean }> {
    const body: Peticion<'/admin/reservas/{id}/reprogramar', 'post'> = { idCupo, idTicket, motivo: motivo.trim() };
    const res = await apiClient.post<Respuesta<'/admin/reservas/{id}/reprogramar', 'post'>>(construirRuta(RUTAS.adminReservaReprogramar, { id }), body);
    return { booking: mapReservaDetalle(res), staffRemoved: res.personalRetirado };
  },

  /** DEC-06: completar con la hora de fin real o cancelar con un reembolso total o parcial (`montoReembolsoCentavos`). */
  async resolveReview(id: string, resolucion: ReviewResolution, motivo: string): Promise<{ booking: AdminBookingDetail; refundRD: number }> {
    const body: Peticion<'/admin/reservas/{id}/resolver-revision', 'post'> =
      resolucion.action === 'completar'
        ? { accion: 'completar', horaFinReal: resolucion.finishedAt, motivo: motivo.trim() }
        : { accion: 'cancelar', montoReembolsoCentavos: rdToCentavos(resolucion.refundRD), motivo: motivo.trim() };
    const res = await apiClient.post<Respuesta<'/admin/reservas/{id}/resolver-revision', 'post'>>(
      construirRuta(RUTAS.adminReservaResolverRevision, { id }),
      body
    );
    return { booking: mapReservaDetalle(res), refundRD: rd(res.reembolsoCentavos) };
  },
};

/* ============================== Catálogo general ============================== */
type ApiCategoria = Respuesta<'/admin/categorias', 'get'>[number];

function mapCategoria(c: ApiCategoria): CatalogCategory {
  return {
    id: c.idCategoria,
    name: c.nombre,
    code: c.codigo ?? null,
    active: c.activa !== false,
    order: c.orden ?? null,
    description: c.descripcion,
    referencePriceRD: rdOpt(c.precioReferencialCentavos),
    referenceMinutes: c.duracionReferencialMinutos,
    createdAt: c.fechaCreacion,
  };
}

export interface CategoryInput {
  name: string;
  /** Identificador estable (`^[a-z0-9_]{2,40}$`); solo se envía al crear. */
  code?: string;
  /** `false` = retirada. */
  active?: boolean;
  /** Posición en el catálogo; entero de 0 en adelante. */
  order?: number;
  description?: string | null;
  referencePriceRD?: number | null;
  referenceMinutes?: number | null;
}

function cuerpoCategoria(input: Partial<CategoryInput>) {
  return {
    ...(input.name !== undefined ? { nombre: input.name.trim() } : {}),
    ...(input.active !== undefined ? { activa: input.active } : {}),
    ...(input.order !== undefined ? { orden: input.order } : {}),
    ...(input.description !== undefined ? { descripcion: input.description?.trim() || null } : {}),
    ...(input.referencePriceRD !== undefined
      ? { precioReferencialCentavos: input.referencePriceRD === null ? null : rdToCentavos(input.referencePriceRD) }
      : {}),
    ...(input.referenceMinutes !== undefined ? { duracionReferencialMinutos: input.referenceMinutes } : {}),
  };
}

/* ============================== Sectores (Y2, DEC-08) ============================== */
type ApiSector = Respuesta<'/admin/sectores/{id}', 'get'>;

function mapSector(s: ApiSector): AdminSector {
  return { id: s.idSector, name: s.nombre, province: s.provincia, active: s.activo, createdAt: s.fechaCreacion };
}

/**
 * Catálogo de sectores (`manage_sectors`: superadmin y operaciones). Toda escritura lleva `motivo` (G1); borrar un
 * sector con zonas o direcciones vinculadas responde 409 `has_history` y la alternativa es desactivarlo.
 */
/* ============================ Hogares (Y3, G3) ============================ */
type ApiDireccion = Respuesta<'/admin/cuentas/hogar/{id}/direcciones', 'get'>['elementos'][number];
type ApiTelefono = Respuesta<'/admin/cuentas/hogar/{id}/telefonos', 'get'>['elementos'][number];
type ApiMetodoPago = Respuesta<'/admin/cuentas/hogar/{id}/metodos-pago', 'get'>['elementos'][number];

const mapDireccion = (d: ApiDireccion): HouseholdAddress => ({
  id: d.idDireccion,
  alias: d.alias,
  street: d.calle,
  sector: d.sector,
  city: d.ciudad,
  main: d.principal,
  sectorId: d.idSector ?? null,
});

const mapTelefono = (t: ApiTelefono): HouseholdPhone => ({ id: t.idTelefono, number: t.numero, type: t.tipo, main: t.principal });

const mapMetodoPago = (m: ApiMetodoPago): HouseholdPaymentMethod => ({
  id: m.idMetodoPago,
  type: m.tipo,
  brand: m.marca,
  lastDigits: m.ultimosDigitos,
  expiry: m.vencimiento,
  isDefault: m.predeterminado,
});

/**
 * Hogares desde el backoffice (ORDEN-ALAN-WEB-5 Y3, BACKEND-3 G3). Las escrituras piden `manage_households` y llevan
 * `motivo`; las lecturas, `view_accounts`. Los métodos de pago solo se listan (enmascarados) y se borran.
 */
export const adminHogarRepo = {
  /** `correoEnviado: false`: la cuenta quedó creada, pero Auth no envió el correo para fijar la contraseña. */
  async create(cuerpo: Peticion<'/admin/cuentas/hogar', 'post'>): Promise<{ cuenta: UserAccountDetail; correoEnviado: boolean }> {
    const res = await apiClient.post<Respuesta<'/admin/cuentas/hogar', 'post'>>(construirRuta(RUTAS.adminHogarCrear), cuerpo);
    const { correoEnviado, ...cuenta } = res;
    return { cuenta: mapCuentaDetalle(cuenta), correoEnviado };
  },

  async update(id: string, cuerpo: Peticion<'/admin/cuentas/hogar/{id}', 'patch'>): Promise<UserAccountDetail> {
    return mapCuentaDetalle(
      await apiClient.patch<Respuesta<'/admin/cuentas/hogar/{id}', 'patch'>>(construirRuta(RUTAS.adminHogarActualizar, { id }), cuerpo)
    );
  },

  async listAddresses(id: string): Promise<HouseholdAddress[]> {
    const res = await apiClient.get<Respuesta<'/admin/cuentas/hogar/{id}/direcciones', 'get'>>(construirRuta(RUTAS.adminHogarDirecciones, { id }));
    return res.elementos.map(mapDireccion);
  },

  async createAddress(id: string, cuerpo: Peticion<'/admin/cuentas/hogar/{id}/direcciones', 'post'>): Promise<HouseholdAddress> {
    return mapDireccion(
      await apiClient.post<Respuesta<'/admin/cuentas/hogar/{id}/direcciones', 'post'>>(construirRuta(RUTAS.adminHogarDireccionCrear, { id }), cuerpo)
    );
  },

  async updateAddress(
    id: string,
    idDireccion: string,
    cuerpo: Peticion<'/admin/cuentas/hogar/{id}/direcciones/{idDireccion}', 'patch'>
  ): Promise<HouseholdAddress> {
    return mapDireccion(
      await apiClient.patch<Respuesta<'/admin/cuentas/hogar/{id}/direcciones/{idDireccion}', 'patch'>>(
        construirRuta(RUTAS.adminHogarDireccionActualizar, { id, idDireccion }),
        cuerpo
      )
    );
  },

  /** Borrado físico: las reservas guardan su propia copia de la dirección. */
  async removeAddress(id: string, idDireccion: string, motivo: string): Promise<void> {
    const cuerpo: Peticion<'/admin/cuentas/hogar/{id}/direcciones/{idDireccion}', 'delete'> = { motivo };
    await apiClient.delete<void>(construirRuta(RUTAS.adminHogarDireccionEliminar, { id, idDireccion }), undefined, cuerpo);
  },

  async listPhones(id: string): Promise<HouseholdPhone[]> {
    const res = await apiClient.get<Respuesta<'/admin/cuentas/hogar/{id}/telefonos', 'get'>>(construirRuta(RUTAS.adminHogarTelefonos, { id }));
    return res.elementos.map(mapTelefono);
  },

  /** Máximo 5 por hogar: el sexto responde `409 phone_limit`. */
  async createPhone(id: string, cuerpo: Peticion<'/admin/cuentas/hogar/{id}/telefonos', 'post'>): Promise<HouseholdPhone> {
    return mapTelefono(
      await apiClient.post<Respuesta<'/admin/cuentas/hogar/{id}/telefonos', 'post'>>(construirRuta(RUTAS.adminHogarTelefonoCrear, { id }), cuerpo)
    );
  },

  async updatePhone(
    id: string,
    idTelefono: string,
    cuerpo: Peticion<'/admin/cuentas/hogar/{id}/telefonos/{idTelefono}', 'patch'>
  ): Promise<HouseholdPhone> {
    return mapTelefono(
      await apiClient.patch<Respuesta<'/admin/cuentas/hogar/{id}/telefonos/{idTelefono}', 'patch'>>(
        construirRuta(RUTAS.adminHogarTelefonoActualizar, { id, idTelefono }),
        cuerpo
      )
    );
  },

  async removePhone(id: string, idTelefono: string, motivo: string): Promise<void> {
    const cuerpo: Peticion<'/admin/cuentas/hogar/{id}/telefonos/{idTelefono}', 'delete'> = { motivo };
    await apiClient.delete<void>(construirRuta(RUTAS.adminHogarTelefonoEliminar, { id, idTelefono }), undefined, cuerpo);
  },

  async listPaymentMethods(id: string): Promise<HouseholdPaymentMethod[]> {
    const res = await apiClient.get<Respuesta<'/admin/cuentas/hogar/{id}/metodos-pago', 'get'>>(construirRuta(RUTAS.adminHogarMetodosPago, { id }));
    return res.elementos.map(mapMetodoPago);
  },

  async removePaymentMethod(id: string, idMetodoPago: string, motivo: string): Promise<void> {
    const cuerpo: Peticion<'/admin/cuentas/hogar/{id}/metodos-pago/{idMetodoPago}', 'delete'> = { motivo };
    await apiClient.delete<void>(construirRuta(RUTAS.adminHogarMetodoPagoEliminar, { id, idMetodoPago }), undefined, cuerpo);
  },
};

export const adminSectorRepo = {
  async list(filtros: Filtros<Consulta<'/admin/sectores', 'get'>> = {}): Promise<Page<AdminSector>> {
    const query = armarConsulta<Consulta<'/admin/sectores', 'get'>>(filtros);
    const res = await apiClient.get<Respuesta<'/admin/sectores', 'get'>>(construirRuta(RUTAS.adminSectores), { query });
    return pagina(res, res.elementos.map(mapSector));
  },

  async get(id: string): Promise<AdminSector> {
    return mapSector(await apiClient.get<ApiSector>(construirRuta(RUTAS.adminSector, { id })));
  },

  async create(cuerpo: Peticion<'/admin/sectores', 'post'>): Promise<AdminSector> {
    return mapSector(await apiClient.post<Respuesta<'/admin/sectores', 'post'>>(construirRuta(RUTAS.adminSectorCrear), cuerpo));
  },

  async update(id: string, cuerpo: Peticion<'/admin/sectores/{id}', 'patch'>): Promise<AdminSector> {
    return mapSector(
      await apiClient.patch<Respuesta<'/admin/sectores/{id}', 'patch'>>(construirRuta(RUTAS.adminSectorActualizar, { id }), cuerpo)
    );
  },

  async remove(id: string, motivo: string): Promise<void> {
    const cuerpo: Peticion<'/admin/sectores/{id}', 'delete'> = { motivo };
    await apiClient.delete<void>(construirRuta(RUTAS.adminSectorEliminar, { id }), undefined, cuerpo);
  },
};

export const adminCatalogRepo = {
  /** Categorías activas del catálogo público, para el filtro de reservas (no exige `manage_catalog`). */
  async listActiveForFilter(): Promise<{ id: string; name: string }[]> {
    const res = await apiClient.get<Respuesta<'/catalogo/categorias', 'get'>>(construirRuta(RUTAS.catalogoCategorias));
    return res.elementos.map((c) => ({ id: c.idCategoria, name: c.nombre }));
  },

  async listCategories(): Promise<CatalogCategory[]> {
    const res = await apiClient.get<Respuesta<'/admin/categorias', 'get'>>(construirRuta(RUTAS.adminCategorias));
    return res.map(mapCategoria);
  },

  async createCategory(input: CategoryInput): Promise<CatalogCategory> {
    if (!input.name.trim()) throw new Error('El nombre de la categoría es obligatorio.');
    const codigo = input.code?.trim() ?? '';
    if (!/^[a-z0-9_]{2,40}$/.test(codigo)) {
      throw new Error('El código debe tener de 2 a 40 caracteres: minúsculas, números o guion bajo.');
    }
    const body: Peticion<'/admin/categorias', 'post'> = {
      nombre: input.name.trim(),
      codigo,
      ...cuerpoCategoria({ ...input, name: undefined }),
    };
    const res = await apiClient.post<ApiCategoria>(construirRuta(RUTAS.adminCategoriaCrear), body);
    return mapCategoria(res);
  },

  async updateCategory(id: string, input: Partial<CategoryInput>): Promise<CatalogCategory> {
    const body: Peticion<'/admin/categorias/{id}', 'patch'> = cuerpoCategoria(input);
    const res = await apiClient.patch<ApiCategoria>(construirRuta(RUTAS.adminCategoriaActualizar, { id }), body);
    return mapCategoria(res);
  },

  async deleteCategory(id: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.adminCategoriaEliminar, { id }));
  },

  async listAddons(): Promise<CatalogAddon[]> {
    const res = await apiClient.get<Respuesta<'/admin/servicios-adicionales', 'get'>>(
      construirRuta(RUTAS.adminAdicionales)
    );
    return res.map((a) => ({ id: a.idServicioAdicional, name: a.nombre }));
  },

  async createAddon(name: string): Promise<CatalogAddon> {
    if (!name.trim()) throw new Error('El nombre del servicio adicional es obligatorio.');
    const body: Peticion<'/admin/servicios-adicionales', 'post'> = { nombre: name.trim() };
    const res = await apiClient.post<Respuesta<'/admin/servicios-adicionales', 'post'>>(
      construirRuta(RUTAS.adminAdicionalCrear),
      body
    );
    return { id: res.idServicioAdicional, name: res.nombre };
  },

  async updateAddon(id: string, name: string): Promise<CatalogAddon> {
    if (!name.trim()) throw new Error('El nombre del servicio adicional es obligatorio.');
    const body: Peticion<'/admin/servicios-adicionales/{id}', 'patch'> = { nombre: name.trim() };
    const res = await apiClient.patch<Respuesta<'/admin/servicios-adicionales/{id}', 'patch'>>(
      construirRuta(RUTAS.adminAdicionalActualizar, { id }),
      body
    );
    return { id: res.idServicioAdicional, name: res.nombre };
  },

  async deleteAddon(id: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.adminAdicionalEliminar, { id }));
  },
};

/* ============================== Soporte ============================== */
type ApiTicketFila = Respuesta<'/admin/tickets', 'get'>['elementos'][number];
type ApiTicketDetalle = Respuesta<'/admin/tickets/{id}', 'get'>;

function mapTicketFila(t: ApiTicketFila): SupportTicketRow {
  return {
    id: t.idTicket,
    code: t.codigo,
    type: t.tipo,
    priority: t.prioridad,
    status: t.estado,
    bookingId: t.idReserva,
    slaDueAt: t.slaVencimiento,
    createdAt: t.fechaCreacion,
    updatedAt: t.fechaActualizacion,
    openedBy: t.abiertoPor,
    assignedAdminId: t.idAdministradorAsignado,
    company: t.empresa ? { id: t.empresa.idEmpresa, name: t.empresa.nombreComercial } : null,
  };
}

function mapMensaje(m: {
  idMensaje: string;
  autor: TicketMessage['author'];
  contenido: string;
  fecha: string;
}): TicketMessage {
  return { id: m.idMensaje, author: m.autor, body: m.contenido, timestamp: m.fecha };
}

function mapTicketDetalle(t: ApiTicketDetalle): SupportTicketDetail {
  return {
    ...mapTicketFila(t),
    householdId: t.idUsuario,
    resolution: t.resolucion,
    resolvedAt: t.fechaResolucion,
    messages: t.mensajes.map(mapMensaje),
  };
}

export const adminTicketRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/tickets', 'get'>> & {
      estado?: SupportTicketRow['status'];
      prioridad?: SupportTicketRow['priority'];
      sla?: 'vencido' | 'por_vencer';
    } = {}
  ): Promise<Page<SupportTicketRow>> {
    const query = armarConsulta<Consulta<'/admin/tickets', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/tickets', 'get'>>(construirRuta(RUTAS.adminTickets), { query });
    return pagina(res, res.elementos.map(mapTicketFila));
  },

  async getById(id: string): Promise<SupportTicketDetail> {
    const res = await apiClient.get<ApiTicketDetalle>(construirRuta(RUTAS.adminTicketDetalle, { id }));
    return mapTicketDetalle(res);
  },

  /** Sin `idAdministrador` el ticket se asigna a quien llama. */
  async assign(id: string, idAdministrador?: string): Promise<SupportTicketDetail> {
    const body: Peticion<'/admin/tickets/{id}/asignar', 'post'> = idAdministrador ? { idAdministrador } : {};
    const res = await apiClient.post<ApiTicketDetalle>(construirRuta(RUTAS.adminTicketAsignar, { id }), body);
    return mapTicketDetalle(res);
  },

  async reply(id: string, contenido: string): Promise<TicketMessage> {
    const clean = contenido.trim();
    if (!clean) throw new Error('Escribe una respuesta antes de enviar.');
    const body: Peticion<'/admin/tickets/{id}/mensajes', 'post'> = { contenido: clean };
    const res = await apiClient.post<Respuesta<'/admin/tickets/{id}/mensajes', 'post'>>(
      construirRuta(RUTAS.adminTicketMensaje, { id }),
      body
    );
    return mapMensaje(res);
  },

  async resolve(id: string, resolucion: string): Promise<SupportTicketDetail> {
    const clean = resolucion.trim();
    if (!clean) throw new Error('Debes ingresar una nota de resolución.');
    const body: Peticion<'/admin/tickets/{id}/resolver', 'post'> = { resolucion: clean };
    const res = await apiClient.post<ApiTicketDetalle>(construirRuta(RUTAS.adminTicketResolver, { id }), body);
    return mapTicketDetalle(res);
  },

  /** G7: ticket a nombre de un hogar (`idUsuario`) o de un responsable (`idResponsable`); el asunto abre el primer mensaje. */
  async create(input: NewAdminTicketInput, motivo: string): Promise<SupportTicketDetail> {
    const body: Peticion<'/admin/tickets', 'post'> = {
      ...(input.onBehalf.kind === 'hogar' ? { idUsuario: input.onBehalf.householdId } : { idResponsable: input.onBehalf.managerId }),
      ...(input.bookingId ? { idReserva: input.bookingId } : {}),
      tipo: input.type,
      prioridad: input.priority,
      asunto: input.subject.trim(),
      mensaje: input.message.trim(),
      motivo,
    };
    const res = await apiClient.post<Respuesta<'/admin/tickets', 'post'>>(construirRuta(RUTAS.adminTicketCrear), body);
    return mapTicketDetalle(res);
  },

  /** G7: solo un ticket resuelto; vuelve a abierto (o en proceso si tiene administrador) y se borra la resolución. */
  async reopen(id: string, motivo: string): Promise<SupportTicketDetail> {
    const body: Peticion<'/admin/tickets/{id}/reabrir', 'post'> = { motivo };
    const res = await apiClient.post<Respuesta<'/admin/tickets/{id}/reabrir', 'post'>>(construirRuta(RUTAS.adminTicketReabrir, { id }), body);
    return mapTicketDetalle(res);
  },

  /** G7: cambia tipo o prioridad (solo lo que cambió); el servidor recalcula el vencimiento del SLA. */
  async reclassify(id: string, cambios: { type?: TicketKind; priority?: TicketPriority }, motivo: string): Promise<SupportTicketDetail> {
    const body: Peticion<'/admin/tickets/{id}', 'patch'> = {
      ...(cambios.type ? { tipo: cambios.type } : {}),
      ...(cambios.priority ? { prioridad: cambios.priority } : {}),
      motivo,
    };
    const res = await apiClient.patch<Respuesta<'/admin/tickets/{id}', 'patch'>>(construirRuta(RUTAS.adminTicketActualizar, { id }), body);
    return mapTicketDetalle(res);
  },
};

/* ============================== Incidencias ============================== */
type ApiIncidencia = Respuesta<'/admin/incidencias', 'get'>['elementos'][number];

function mapIncidencia(i: ApiIncidencia): AdminIncident {
  return {
    id: i.idIncidencia,
    bookingId: i.idReserva,
    bookingCode: i.codigoReserva,
    type: i.tipo,
    description: i.descripcion,
    status: i.estado,
    createdAt: i.fechaCreacion,
    resolvedAt: i.fechaResolucion,
    staffName: i.personal.nombre,
    companyId: i.empresa.idEmpresa,
    companyName: i.empresa.nombreComercial,
  };
}

export const adminIncidentRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/incidencias', 'get'>> & { estado?: IncidentStatus } = {}
  ): Promise<Page<AdminIncident>> {
    const query = armarConsulta<Consulta<'/admin/incidencias', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/incidencias', 'get'>>(construirRuta(RUTAS.adminIncidencias), { query });
    return pagina(res, res.elementos.map(mapIncidencia));
  },

  /** G7: a nombre del personal asignado a la reserva, solo en camino o durante el servicio. */
  async create(idReserva: string, tipo: IncidentType, descripcion: string, motivo: string): Promise<AdminIncident> {
    const body: Peticion<'/admin/incidencias', 'post'> = { idReserva, tipo, descripcion: descripcion.trim(), motivo };
    const res = await apiClient.post<Respuesta<'/admin/incidencias', 'post'>>(construirRuta(RUTAS.adminIncidenciaCrear), body);
    return mapIncidencia(res);
  },

  async setStatus(id: string, estado: IncidentStatus): Promise<AdminIncident> {
    const body: Peticion<'/admin/incidencias/{id}', 'patch'> = { estado };
    const res = await apiClient.patch<Respuesta<'/admin/incidencias/{id}', 'patch'>>(
      construirRuta(RUTAS.adminIncidenciaEstado, { id }),
      body
    );
    return mapIncidencia(res);
  },
};

/* ============================== Reseñas ============================== */
type ApiResena = Respuesta<'/admin/resenas', 'get'>['elementos'][number];

function mapResena(r: ApiResena): AdminReview {
  return {
    id: r.idResena,
    bookingId: r.idReserva,
    companyId: r.idEmpresa,
    companyName: r.empresa,
    rating: r.calificacion,
    comment: r.comentario,
    tags: r.etiquetas,
    status: r.estadoModeracion,
    createdAt: r.fechaCreacion,
    reportReason: r.motivoReporte ?? null,
    reportedAt: r.fechaReporte ?? null,
  };
}

export const adminReviewRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/resenas', 'get'>> & { estadoModeracion?: ReviewModerationStatus } = {}
  ): Promise<Page<AdminReview> & { average: number | null }> {
    const query = armarConsulta<Consulta<'/admin/resenas', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/resenas', 'get'>>(construirRuta(RUTAS.adminResenas), { query });
    // BE-013: el promedio es el de todo el filtro, no el de la página.
    return { ...pagina(res, res.elementos.map(mapResena)), average: res.resumen.promedio };
  },

  /** G7: moderar pide motivo (5 a 500) y queda en la bitácora con el estado anterior y el nuevo. */
  async moderate(id: string, estado: 'visible' | 'oculta', motivo: string): Promise<AdminReview> {
    const body: Peticion<'/admin/resenas/{id}/moderar', 'post'> = { estado, motivo };
    const res = await apiClient.post<ApiResena>(construirRuta(RUTAS.adminResenaModerar, { id }), body);
    return mapResena(res);
  },
};

/* ============================== Avisos (G7) ============================== */
export const adminNoticeRepo = {
  /**
   * Aviso manual (`aviso_administrador`): llega a la bandeja y, si la persona tiene la app, como push. El servidor lo pone
   * en cola (202) y el worker lo entrega; no se puede retirar.
   */
  async send(input: AdminNoticeInput, motivo: string): Promise<{ id: string; status: 'en_cola' }> {
    const destino: Pick<Peticion<'/admin/notificaciones', 'post'>, 'destino' | 'idDestino' | 'rol'> =
      input.target.kind === 'rol' ? { destino: 'rol', rol: input.target.role } : { destino: input.target.kind, idDestino: input.target.id };
    const body: Peticion<'/admin/notificaciones', 'post'> = {
      titulo: input.title.trim(),
      mensaje: input.message.trim(),
      ...destino,
      motivo,
    };
    const res = await apiClient.post<Respuesta<'/admin/notificaciones', 'post'>>(construirRuta(RUTAS.adminAviso), body);
    return { id: res.idAviso, status: res.estado };
  },
};

/* ============================== Ajustes de dinero (G8) ============================== */
type ApiAjuste = Respuesta<'/admin/ajustes/{id}/anular', 'post'>;

function mapAjuste(a: ApiAjuste): AdminAdjustment {
  return {
    id: a.idAjuste,
    companyId: a.idEmpresa,
    companyName: a.empresa,
    bookingId: a.idReserva,
    bookingCode: a.codigoReserva,
    kind: a.tipo,
    amountRD: rd(a.montoCentavos),
    reason: a.motivo,
    adminId: a.idAdministrador,
    settlement: a.estadoLiquidacion,
    settledAt: a.fechaLiquidacion,
    voided: a.anulado,
    createdAt: a.fechaCreacion,
  };
}

export const adminAdjustmentRepo = {
  async list(
    filters: Filtros<Consulta<'/admin/ajustes', 'get'>> & {
      tipo?: AdminAdjustment['kind'];
      estadoLiquidacion?: AdminAdjustment['settlement'];
      anulado?: 'true' | 'false';
    } = {}
  ): Promise<Page<AdminAdjustment>> {
    const query = armarConsulta<Consulta<'/admin/ajustes', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/ajustes', 'get'>>(construirRuta(RUTAS.adminAjustes), { query });
    return pagina(res, res.elementos.map(mapAjuste));
  },

  /** Los ajustes que entrarían en la próxima liquidación (de la empresa, o de todas): por liquidar y sin anular, todas las páginas. */
  async pendingFor(idEmpresa?: string): Promise<AdminAdjustment[]> {
    const todos: AdminAdjustment[] = [];
    for (let p = 1; ; p++) {
      const res = await this.list({ idEmpresa, estadoLiquidacion: 'por_liquidar', anulado: 'false', pagina: p, limite: 50 });
      todos.push(...res.items);
      if (todos.length >= res.total || res.items.length === 0) return todos;
    }
  },

  /** El motivo del ajuste es el del administrador: queda en el ajuste y en la bitácora. */
  async create(input: NewAdjustmentInput, motivo: string): Promise<AdminAdjustment> {
    const body: Peticion<'/admin/ajustes', 'post'> = {
      idEmpresa: input.companyId,
      ...(input.bookingId ? { idReserva: input.bookingId } : {}),
      tipo: input.kind,
      montoCentavos: rdToCentavos(input.amountRD),
      motivo,
    };
    const res = await apiClient.post<Respuesta<'/admin/ajustes', 'post'>>(construirRuta(RUTAS.adminAjusteCrear), body);
    return mapAjuste(res);
  },

  /** Solo uno por liquidar; uno liquidado responde 409 `adjustment_settled` y se corrige con otro ajuste. */
  async void(id: string, motivo: string): Promise<AdminAdjustment> {
    const body: Peticion<'/admin/ajustes/{id}/anular', 'post'> = { motivo };
    const res = await apiClient.post<ApiAjuste>(construirRuta(RUTAS.adminAjusteAnular, { id }), body);
    return mapAjuste(res);
  },
};

/* ============================== Finanzas ============================== */
type ApiPagoFila = Respuesta<'/admin/pagos', 'get'>['elementos'][number];
type ApiPagoDetalle = Respuesta<'/admin/pagos/{id}', 'get'>;

function mapPago(p: ApiPagoFila): AdminPayment {
  return {
    id: p.idPago,
    bookingId: p.idReserva,
    bookingCode: p.codigoReserva,
    companyId: p.idEmpresa,
    companyName: p.empresa,
    status: p.estado,
    settlement: p.estadoLiquidacion,
    method: p.metodoPago,
    chargedRD: rd(p.montoCobradoCentavos),
    commissionRD: rd(p.comisionCentavos),
    netRD: rd(p.netoCentavos),
    refundedRD: rd(p.reembolsadoCentavos),
    transactionAt: p.fechaTransaccion,
    createdAt: p.fechaCreacion,
  };
}

function mapPagoDetalle(p: ApiPagoDetalle): AdminPaymentDetail {
  return {
    ...mapPago(p),
    reference: p.referencia,
    bookingStatus: p.estadoReserva,
    settledAt: p.fechaLiquidacion,
    attempts: p.intentos.map((i) => ({
      reference: i.referencia,
      result: i.resultado,
      reason: i.motivo,
      date: i.fecha,
    })),
  };
}

/** Tope de `idsEmpresa` en el contrato (`maxItems`). */
export const MAX_EMPRESAS_LIQUIDACION = 100;

async function enviarLiquidacion(body: Peticion<'/admin/liquidaciones', 'post'>): Promise<SettlementResult> {
  const res = await apiClient.post<Respuesta<'/admin/liquidaciones', 'post'>>(construirRuta(RUTAS.adminLiquidaciones), body, {
    idempotencyKey: true,
  });
  return {
    settled: res.liquidados,
    adjustments: (res.ajustes ?? []).map(mapAjuste),
    companies: (res.empresas ?? []).map((e) => ({
      companyId: e.idEmpresa,
      payments: e.pagos,
      paymentsNetRD: rd(e.netoPagosCentavos),
      chargesRD: rd(e.cargosCentavos),
      creditsRD: rd(e.abonosCentavos),
      totalRD: rd(e.totalCentavos),
    })),
  };
}

export const adminFinanceRepo = {
  async listPayments(
    filters: Filtros<Consulta<'/admin/pagos', 'get'>> & { estado?: AdminPayment['status'] } = {}
  ): Promise<Page<AdminPayment> & { summary: AdminPaymentsSummary }> {
    const query = armarConsulta<Consulta<'/admin/pagos', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/pagos', 'get'>>(construirRuta(RUTAS.adminPagos), { query });
    return {
      ...pagina(res, res.elementos.map(mapPago)),
      summary: {
        grossRD: rd(res.resumen.brutoCentavos),
        commissionRD: rd(res.resumen.comisionCentavos),
        netRD: rd(res.resumen.netoCentavos),
        refundedRD: rd(res.resumen.reembolsadoCentavos),
        count: res.resumen.cantidad,
      },
    };
  },

  async getPayment(id: string): Promise<AdminPaymentDetail> {
    const res = await apiClient.get<ApiPagoDetalle>(construirRuta(RUTAS.adminPagoDetalle, { id }));
    return mapPagoDetalle(res);
  },

  /** El monto a reembolsar es obligatorio en el contrato (en RD$ se convierte a centavos). */
  async refundPayment(id: string, payload: { montoRD: number; motivo: string }): Promise<AdminPaymentDetail> {
    const motivo = payload.motivo.trim();
    if (!motivo) throw new Error('Debes indicar el motivo del reembolso.');
    const montoCentavos = rdToCentavos(payload.montoRD);
    if (!Number.isInteger(montoCentavos) || montoCentavos < 1) throw new Error('Indica un monto de reembolso válido.');
    const body: Peticion<'/admin/pagos/{id}/reembolsar', 'post'> = { montoCentavos, motivo };
    const res = await apiClient.post<ApiPagoDetalle>(construirRuta(RUTAS.adminPagoReembolsar, { id }), body, {
      idempotencyKey: true,
    });
    return mapPagoDetalle(res);
  },

  /**
   * Liquida los pagos indicados (todos o ninguno). G8: también liquida los ajustes pendientes de las empresas de esos
   * pagos y devuelve, por empresa, el neto de los pagos, los cargos, los abonos y el total.
   */
  async settle(idsPago: string[]): Promise<SettlementResult> {
    if (idsPago.length === 0) throw new Error('Selecciona al menos un pago por liquidar.');
    return enviarLiquidacion({ idsPago });
  },

  /**
   * G9: liquida solo los ajustes pendientes de esas empresas, sin ningún pago (`idsEmpresa` sin `idsPago`). Las
   * empresas que no existan responden 404 `company_not_found` y no se liquida nada.
   */
  async settleAdjustments(idsEmpresa: string[]): Promise<SettlementResult> {
    if (idsEmpresa.length === 0) throw new Error('Escoge al menos una empresa.');
    if (idsEmpresa.length > MAX_EMPRESAS_LIQUIDACION) throw new Error(`Una liquidación admite hasta ${MAX_EMPRESAS_LIQUIDACION} empresas.`);
    return enviarLiquidacion({ idsEmpresa });
  },

  async getReconciliation(fecha: string): Promise<Reconciliation> {
    const query: Consulta<'/admin/pagos/conciliacion', 'get'> = { fecha };
    const res = await apiClient.get<Respuesta<'/admin/pagos/conciliacion', 'get'>>(
      construirRuta(RUTAS.adminPagosConciliacion),
      { query }
    );
    return {
      date: res.fecha,
      reviewed: res.revisados,
      matches: res.coincidencias,
      truncated: res.truncado,
      differences: res.diferencias.map((d) => ({
        paymentId: d.idPago,
        bookingCode: d.codigoReserva,
        reference: d.referencia,
        kind: d.tipo,
        localStatus: d.local.estado,
        localAmountRD: rd(d.local.montoCentavos),
        gatewayResult: d.pasarela ? d.pasarela.resultado : null,
        gatewayAmountRD: d.pasarela ? rdOpt(d.pasarela.montoCentavos) : null,
      })),
      adjustments: (res.ajustes ?? []).map(mapAjuste),
    };
  },

  /** BE-017: vuelve a encolar un reembolso agotado (202 `en_cola`). El motivo (5 a 500 caracteres) queda en la bitácora; uno que no está agotado responde 409. */
  async retryRefund(id: string, motivo: string): Promise<void> {
    const body: Peticion<'/admin/reembolsos/{id}/reintentar', 'post'> = { motivo };
    await apiClient.post<Respuesta<'/admin/reembolsos/{id}/reintentar', 'post'>>(construirRuta(RUTAS.adminReembolsoReintentar, { id }), body);
  },

  async listPendingRefunds(p?: Paginacion): Promise<Page<PendingRefundItem>> {
    const res = await apiClient.get<Respuesta<'/admin/reembolsos/pendientes', 'get'>>(
      construirRuta(RUTAS.adminReembolsosPendientes),
      { query: paginacion(p) }
    );
    return pagina(
      res,
      res.elementos.map((r) => ({
        id: r.idEvento,
        bookingId: r.idReserva,
        bookingCode: r.codigoReserva,
        paymentId: r.idPago,
        amountRD: rd(r.montoCentavos),
        status: r.estadoEvento,
        attempts: r.intentos,
        lastError: r.ultimoError,
        createdAt: r.fechaCreacion,
      }))
    );
  },
};

/* ============================== Bitácora ============================== */
export const adminAuditRepo = {
  async list(filters: Filtros<Consulta<'/admin/bitacora', 'get'>> = {}): Promise<Page<AuditEvent>> {
    const query = armarConsulta<Consulta<'/admin/bitacora', 'get'>>(filters);
    const res = await apiClient.get<Respuesta<'/admin/bitacora', 'get'>>(construirRuta(RUTAS.adminBitacora), { query });
    return pagina(
      res,
      res.elementos.map((e) => ({
        id: e.idBitacora,
        adminId: e.idAdministrador,
        adminName: e.administrador,
        action: e.accion,
        entity: e.entidad,
        entityId: e.idEntidad,
        label: e.etiqueta,
        date: e.fecha,
        before: e.valorAnterior,
        after: e.valorNuevo,
        reason: e.motivo ?? null,
      }))
    );
  },
};

/* ============================== Reportes ============================== */
type ApiReporte = Respuesta<'/admin/reportes/{tipo}', 'get'>;

function consultaReporte(rango: { desde?: string; hasta?: string }, formato: 'json' | 'csv') {
  return {
    ...(rango.desde ? { desde: rango.desde } : {}),
    ...(rango.hasta ? { hasta: rango.hasta } : {}),
    formato,
  };
}

export const adminReportRepo = {
  async get(tipo: ReportType, rango: { desde?: string; hasta?: string } = {}): Promise<AdminReport> {
    const res = await apiClient.get<ApiReporte>(construirRuta(RUTAS.adminReportes, { tipo }), {
      query: consultaReporte(rango, 'json'),
    });
    const fila = (f: NonNullable<ApiReporte['porCategoria']>[number]) => ({
      key: f.clave,
      payments: f.pagos,
      grossRD: rd(f.brutoCentavos),
      refundedRD: rd(f.reembolsadoCentavos),
      commissionRD: rd(f.comisionCentavos),
      netRD: rd(f.netoCentavos),
    });
    return {
      type: res.tipo,
      from: res.desde,
      to: res.hasta,
      byCategory: (res.porCategoria ?? []).map(fila),
      byMethod: (res.porMetodoPago ?? []).map(fila),
      totals: res.totales
        ? {
            payments: res.totales.pagos,
            grossRD: rd(res.totales.brutoCentavos),
            refundedRD: rd(res.totales.reembolsadoCentavos),
            commissionRD: rd(res.totales.comisionCentavos),
            netRD: rd(res.totales.netoCentavos),
          }
        : null,
      adjustments: res.ajustes
        ? {
            charges: { count: res.ajustes.cargos.cantidad, amountRD: rd(res.ajustes.cargos.montoCentavos) },
            credits: { count: res.ajustes.abonos.cantidad, amountRD: rd(res.ajustes.abonos.montoCentavos) },
          }
        : null,
      rows: (res.filas ?? []).map((f) => ({ key: f.clave, count: f.cantidad })),
      trend: (res.tendencia ?? []).map((t) => ({ month: t.mes, reviews: t.resenas, average: t.promedio })),
    };
  },

  async downloadCsv(tipo: ReportType, rango: { desde?: string; hasta?: string } = {}): Promise<string> {
    return apiClient.getText(construirRuta(RUTAS.adminReportes, { tipo }), {
      query: consultaReporte(rango, 'csv'),
    });
  },
};

/* ============================== Configuración ============================== */
type ApiConfig = Respuesta<'/admin/configuracion', 'get'>;

function mapConfig(c: ApiConfig): AdminConfigParams {
  return {
    comisionPorDefecto: c.comisionPorDefecto,
    itbis: c.itbis,
    penalidadConfirmada: c.penalidadConfirmada,
    penalidadEnCamino: c.penalidadEnCamino,
    toleranciaPuntualidadMinutos: c.toleranciaPuntualidadMinutos,
    slaHoras: { alta: c.slaHoras.alta, media: c.slaHoras.media, baja: c.slaHoras.baja },
    updatedAt: c.fechaActualizacion,
  };
}

export const adminConfigRepo = {
  async get(): Promise<AdminConfigParams> {
    return mapConfig(await apiClient.get<ApiConfig>(construirRuta(RUTAS.adminConfiguracion)));
  },

  /** Solo viajan los parámetros que se pasan: cada pestaña de «Configuración» guarda lo suyo (cobro o SLA). */
  async update(params: Partial<Omit<AdminConfigParams, 'updatedAt'>>): Promise<AdminConfigParams> {
    const body: Peticion<'/admin/configuracion', 'patch'> = {};
    if (params.comisionPorDefecto !== undefined) body.comisionPorDefecto = params.comisionPorDefecto;
    if (params.itbis !== undefined) body.itbis = params.itbis;
    if (params.penalidadConfirmada !== undefined) body.penalidadConfirmada = params.penalidadConfirmada;
    if (params.penalidadEnCamino !== undefined) body.penalidadEnCamino = params.penalidadEnCamino;
    if (params.toleranciaPuntualidadMinutos !== undefined) body.toleranciaPuntualidadMinutos = params.toleranciaPuntualidadMinutos;
    if (params.slaHoras !== undefined) body.slaHoras = params.slaHoras;
    return mapConfig(await apiClient.patch<ApiConfig>(construirRuta(RUTAS.adminConfiguracionActualizar), body));
  },
};
