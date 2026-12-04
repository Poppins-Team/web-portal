import {
  AccountRole,
  AccountStatus,
  AdminCompany,
  AdminConfigParams,
  AdminPayment,
  AdminReview,
  AdminRole,
  AdminUser,
  AuditEvent,
  CatalogAddon,
  CatalogCategory,
  CertificationStatus,
  IdentityVerification,
  PendingRefundItem,
  ReconciliationSummary,
  ReviewModerationStatus,
  SupportTicket,
  UserAccount,
  VerificationStatus,
} from './types';
import { Booking } from '@/types';
import {
  apiClient,
  centavosToRD,
  clampPageLimit,
  construirRuta,
  rdToCentavos,
  RUTAS,
  type PaginatedResponse,
} from '@/lib/api';

/* ==========================================================================
 * A04 · Empresas (/admin/empresas)
 * ========================================================================== */
interface ApiAdminEmpresa {
  id: string;
  nombreComercial?: string;
  razonSocial?: string;
  rnc?: string;
  correoEmpresarial?: string;
  estado?: CertificationStatus;
  comisionPorcentaje?: number;
  calificacionPromedio?: number;
  serviciosCompletados?: number;
  totalPersonal?: number;
  zonas?: Array<{ zona: string }>;
  creadoEn?: string;
  observaciones?: string;
}

function mapApiCompany(c: ApiAdminEmpresa): AdminCompany {
  return {
    id: c.id,
    name: c.nombreComercial || c.razonSocial || 'Empresa',
    legalName: c.razonSocial,
    rnc: c.rnc || '',
    zone: c.zonas?.[0]?.zona || 'Santo Domingo',
    email: c.correoEmpresarial || '',
    staffCount: c.totalPersonal ?? 0,
    completedJobs: c.serviciosCompletados ?? 0,
    rating: c.calificacionPromedio ?? 0,
    commissionRate: c.comisionPorcentaje ?? 15,
    status: c.estado ?? 'pendiente',
    submittedAt: (c.creadoEn || '').slice(0, 10),
    lastReason: c.observaciones,
  };
}

export const adminCompanyRepo = {
  async list(estado?: CertificationStatus): Promise<AdminCompany[]> {
    const res = await apiClient.get<PaginatedResponse<ApiAdminEmpresa>>(
      construirRuta(RUTAS.adminEmpresas),
      { query: { estado, pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map(mapApiCompany);
  },

  async certify(_actor: AdminUser, companyId: string, reason?: string): Promise<AdminCompany> {
    void _actor;
    void reason;
    const res = await apiClient.post<ApiAdminEmpresa>(
      construirRuta(RUTAS.adminEmpresaCertificar, { id: companyId }),
      {}
    );
    return mapApiCompany(res);
  },

  /** Al rechazar, la empresa permanece en estado `pendiente` (según OpenAPI). */
  async reject(_actor: AdminUser, companyId: string, observaciones: string): Promise<AdminCompany> {
    void _actor;
    const clean = observaciones.trim();
    if (!clean) throw new Error('Debes indicar observaciones para rechazar la certificación.');
    const res = await apiClient.post<ApiAdminEmpresa>(
      construirRuta(RUTAS.adminEmpresaRechazar, { id: companyId }),
      { observaciones: clean }
    );
    return mapApiCompany(res);
  },

  async suspend(_actor: AdminUser, companyId: string, motivo: string): Promise<AdminCompany> {
    void _actor;
    const clean = motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo de suspensión.');
    const res = await apiClient.post<ApiAdminEmpresa>(
      construirRuta(RUTAS.adminEmpresaSuspender, { id: companyId }),
      { motivo: clean }
    );
    return mapApiCompany(res);
  },

  async reactivate(_actor: AdminUser, companyId: string, reason?: string): Promise<AdminCompany> {
    void _actor;
    void reason;
    const res = await apiClient.post<ApiAdminEmpresa>(
      construirRuta(RUTAS.adminEmpresaReactivar, { id: companyId }),
      {}
    );
    return mapApiCompany(res);
  },

  async updateCommission(
    _actor: AdminUser,
    companyId: string,
    comisionPorcentaje: number
  ): Promise<AdminCompany> {
    const res = await apiClient.patch<ApiAdminEmpresa>(
      construirRuta(RUTAS.adminEmpresaComision, { id: companyId }),
      { comisionPorcentaje }
    );
    return mapApiCompany(res);
  },
};

/* ==========================================================================
 * A03 · Usuarios y Administradores (/admin/cuentas, /admin/administradores)
 * ========================================================================== */
interface ApiAdminCuenta {
  id: string;
  rol: AccountRole;
  nombres?: string;
  apellidos?: string;
  correo: string;
  telefono?: string | null;
  estado?: AccountStatus | null;
  nivel?: AdminRole | null;
  empresa?: { nombreComercial?: string } | null;
  creadoEn?: string;
}

function mapApiAccount(a: ApiAdminCuenta): UserAccount {
  return {
    id: a.id,
    name: `${a.nombres ?? ''} ${a.apellidos ?? ''}`.trim() || a.correo,
    nombres: a.nombres,
    apellidos: a.apellidos,
    email: a.correo,
    phone: a.telefono ?? undefined,
    role: a.rol,
    adminLevel: a.nivel ?? null,
    companyName: a.empresa?.nombreComercial ?? null,
    zone: 'Santo Domingo',
    status: a.estado ?? null,
    createdAt: (a.creadoEn || '').slice(0, 10),
    events: [],
  };
}

export const adminUserRepo = {
  async list(filters?: { rol?: AccountRole; estado?: AccountStatus; q?: string }): Promise<UserAccount[]> {
    const res = await apiClient.get<PaginatedResponse<ApiAdminCuenta>>(
      construirRuta(RUTAS.adminCuentas),
      {
        query: {
          rol: filters?.rol,
          estado: filters?.estado,
          q: filters?.q,
          pagina: 1,
          limite: clampPageLimit(50),
        },
      }
    );
    return (res.elementos ?? []).map(mapApiAccount);
  },

  async createAdmin(
    _actor: AdminUser,
    payload: { nombres: string; apellidos: string; correo: string; contrasena: string; nivel: AdminRole }
  ): Promise<UserAccount> {
    const res = await apiClient.post<ApiAdminCuenta>(
      construirRuta(RUTAS.adminAdministradoresCrear),
      payload,
      { idempotencyKey: true }
    );
    return mapApiAccount(res);
  },

  async changeAdminLevel(_actor: AdminUser, adminId: string, nivel: AdminRole): Promise<UserAccount> {
    const res = await apiClient.patch<ApiAdminCuenta>(
      construirRuta(RUTAS.adminAdministradorNivel, { id: adminId }),
      { nivel }
    );
    return mapApiAccount(res);
  },

  async updateCredentials(
    _actor: AdminUser,
    role: AccountRole,
    userId: string,
    payload: { correo?: string; contrasena?: string }
  ): Promise<void> {
    await apiClient.patch(
      construirRuta(RUTAS.adminCuentaCredenciales, { rol: role, id: userId }),
      payload
    );
  },

  async changeStatus(
    _actor: AdminUser,
    user: UserAccount,
    nextStatus: 'activa' | 'suspendida',
    reason: string
  ): Promise<UserAccount> {
    const cleanReason = reason.trim();
    if (nextStatus === 'suspendida' && !cleanReason) {
      throw new Error('Debes indicar un motivo para suspender la cuenta.');
    }

    const ruta =
      nextStatus === 'suspendida' ? RUTAS.adminCuentaSuspender : RUTAS.adminCuentaReactivar;
    const res = await apiClient.post<ApiAdminCuenta>(
      construirRuta(ruta, { rol: user.role, id: user.id }),
      nextStatus === 'suspendida' ? { motivo: cleanReason } : {}
    );
    return mapApiAccount(res);
  },

  async deleteAccount(_actor: AdminUser, user: UserAccount): Promise<void> {
    await apiClient.delete(
      construirRuta(RUTAS.adminCuentaEliminar, { rol: user.role, id: user.id })
    );
  },
};

/* ==========================================================================
 * A05 · Verificaciones de Personal (/admin/verificaciones)
 * ========================================================================== */
interface ApiAdminVerificacion {
  id: string;
  nombres?: string;
  apellidos?: string;
  nombre?: string;
  empresa?: { id?: string; nombreComercial?: string } | null;
  estadoVerificacion?: VerificationStatus;
  creadoEn?: string;
}

function mapApiVerification(v: ApiAdminVerificacion): IdentityVerification {
  return {
    id: v.id,
    staffName: v.nombre || `${v.nombres ?? ''} ${v.apellidos ?? ''}`.trim() || 'Personal',
    companyId: v.empresa?.id || '',
    companyName: v.empresa?.nombreComercial || 'Empresa',
    zone: 'Santo Domingo',
    documentType: 'Cédula + Antecedentes penales',
    status: v.estadoVerificacion ?? 'pendiente',
    submittedAt: (v.creadoEn || '').slice(0, 10),
    decisions: [],
  };
}

export const adminVerificationRepo = {
  async list(_actor: AdminUser): Promise<IdentityVerification[]> {
    void _actor;
    const res = await apiClient.get<PaginatedResponse<ApiAdminVerificacion>>(
      construirRuta(RUTAS.adminVerificaciones),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map(mapApiVerification);
  },

  async getDocumentUrl(_actor: AdminUser, tipo: 'empresa' | 'personal', id: string): Promise<string> {
    const res = await apiClient.get<{ url: string }>(
      construirRuta(RUTAS.adminDocumentoUrl, { tipo, id })
    );
    return res.url;
  },

  async resolve(
    _actor: AdminUser,
    verificationId: string,
    decision: Exclude<VerificationStatus, 'pendiente'>,
    observation: string
  ): Promise<IdentityVerification> {
    const cleanObs = observation.trim();
    if (decision === 'rechazada' && !cleanObs) {
      throw new Error('Debes ingresar una observación para rechazar la verificación.');
    }

    const ruta =
      decision === 'aprobada'
        ? RUTAS.adminVerificacionAprobar
        : RUTAS.adminVerificacionRechazar;
    const res = await apiClient.post<ApiAdminVerificacion>(
      construirRuta(ruta, { id: verificationId }),
      decision === 'rechazada' ? { motivo: cleanObs } : {}
    );
    return mapApiVerification(res);
  },
};

/* ==========================================================================
 * A06 · Reservas (/admin/reservas)
 * ========================================================================== */
export const adminBookingRepo = {
  async list(): Promise<Booking[]> {
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminReservas),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((r) => ({
      id: String(r.id ?? ''),
      customerName: String(r.nombreHogar ?? 'Cliente'),
      customerPhone: '',
      address: String(r.direccion ?? ''),
      zone: String(r.zona ?? ''),
      serviceId: String(r.idCategoria ?? ''),
      serviceName: String(r.nombreServicio ?? 'Servicio'),
      date: String(r.fecha ?? '').slice(0, 10),
      time: String(r.horaInicio ?? ''),
      durationHours: 2,
      subtotalAmount: centavosToRD(Number(r.subtotalCentavos ?? 0)),
      itbisAmount: centavosToRD(Number(r.itbisCentavos ?? 0)),
      totalAmount: centavosToRD(Number(r.totalCentavos ?? 0)),
      commissionAmount: centavosToRD(Number(r.comisionCentavos ?? 0)),
      netAmount: centavosToRD(Number(r.netoCentavos ?? 0)),
      status: (r.estado as Booking['status']) ?? 'confirmada',
      assignedStaffId: (r.idPersonal as string) ?? null,
      assignedStaffName: (r.nombrePersonal as string) ?? null,
      paymentApproved: true,
      events: [],
      createdAt: String(r.creadoEn ?? new Date().toISOString()),
    }));
  },

  async cancelByIntervention(_actor: AdminUser, bookingId: string, motivo: string): Promise<void> {
    const clean = motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo de cancelación por intervención.');
    await apiClient.post(
      construirRuta(RUTAS.adminReservaCancelar, { id: bookingId }),
      { motivo: clean },
      { idempotencyKey: true }
    );
  },
};

/* ==========================================================================
 * A07 · Catálogo General (/admin/categorias y /admin/servicios-adicionales)
 * ========================================================================== */
export const adminCatalogRepo = {
  async listCategories(): Promise<CatalogCategory[]> {
    const res = await apiClient.get<{ elementos?: CatalogCategory[] } | CatalogCategory[]>(
      construirRuta(RUTAS.adminCategorias)
    );
    return Array.isArray(res) ? res : res.elementos ?? [];
  },

  async createCategory(
    _actor: AdminUser,
    payload: Omit<CatalogCategory, 'id'>
  ): Promise<CatalogCategory> {
    return apiClient.post<CatalogCategory>(construirRuta(RUTAS.adminCategoriaCrear), payload);
  },

  async updateCategory(
    _actor: AdminUser,
    id: string,
    patch: Partial<Omit<CatalogCategory, 'id'>>
  ): Promise<CatalogCategory> {
    return apiClient.patch<CatalogCategory>(
      construirRuta(RUTAS.adminCategoriaActualizar, { id }),
      patch
    );
  },

  async deleteCategory(_actor: AdminUser, id: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.adminCategoriaEliminar, { id }));
  },

  async listAddons(): Promise<CatalogAddon[]> {
    const res = await apiClient.get<
      Array<{ id: string; nombre: string; descripcion?: string; precioSugeridoCentavos?: number; activo?: boolean }>
    >(construirRuta(RUTAS.adminAdicionales));
    const items = Array.isArray(res) ? res : [];
    return items.map((a) => ({
      id: a.id,
      nombre: a.nombre,
      descripcion: a.descripcion || '',
      precioSugeridoRD: centavosToRD(a.precioSugeridoCentavos ?? 0),
      activo: a.activo ?? true,
    }));
  },

  async createAddon(_actor: AdminUser, payload: Omit<CatalogAddon, 'id'>): Promise<CatalogAddon> {
    const res = await apiClient.post<{
      id: string;
      nombre: string;
      descripcion?: string;
      precioSugeridoCentavos?: number;
      activo?: boolean;
    }>(construirRuta(RUTAS.adminAdicionalCrear), {
      nombre: payload.nombre,
      descripcion: payload.descripcion,
      precioSugeridoCentavos: rdToCentavos(payload.precioSugeridoRD),
      activo: payload.activo,
    });
    return {
      id: res.id,
      nombre: res.nombre,
      descripcion: res.descripcion || '',
      precioSugeridoRD: centavosToRD(res.precioSugeridoCentavos ?? 0),
      activo: res.activo ?? true,
    };
  },

  async updateAddon(
    _actor: AdminUser,
    id: string,
    patch: Partial<Omit<CatalogAddon, 'id'>>
  ): Promise<CatalogAddon> {
    const res = await apiClient.patch<{
      id: string;
      nombre: string;
      descripcion?: string;
      precioSugeridoCentavos?: number;
      activo?: boolean;
    }>(construirRuta(RUTAS.adminAdicionalActualizar, { id }), {
      nombre: patch.nombre,
      descripcion: patch.descripcion,
      precioSugeridoCentavos:
        patch.precioSugeridoRD !== undefined ? rdToCentavos(patch.precioSugeridoRD) : undefined,
      activo: patch.activo,
    });
    return {
      id: res.id,
      nombre: res.nombre,
      descripcion: res.descripcion || '',
      precioSugeridoRD: centavosToRD(res.precioSugeridoCentavos ?? 0),
      activo: res.activo ?? true,
    };
  },

  async deleteAddon(_actor: AdminUser, id: string): Promise<void> {
    await apiClient.delete(construirRuta(RUTAS.adminAdicionalEliminar, { id }));
  },
};

/* ==========================================================================
 * A08 · Soporte (/admin/tickets)
 * ========================================================================== */
export const adminTicketRepo = {
  async list(): Promise<SupportTicket[]> {
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminTickets),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((t) => ({
      id: String(t.id ?? ''),
      subject: String(t.descripcion ?? ''),
      category: String(t.tipo ?? 'otro'),
      customerName: String(t.nombreAutor ?? 'Usuario'),
      companyName: String(t.nombreEmpresa ?? ''),
      bookingId: String(t.idReserva ?? ''),
      status: (t.estado as SupportTicket['status']) ?? 'abierto',
      priority: (t.prioridad as SupportTicket['priority']) ?? 'media',
      assignee: String(t.asignadoA ?? 'Sin asignar'),
      createdAt: String(t.creadoEn ?? new Date().toISOString()),
      resolutionNote: (t.resolucion as string) ?? undefined,
      messages: Array.isArray(t.mensajes)
        ? (t.mensajes as Array<Record<string, unknown>>).map((m, idx) => ({
            id: String(m.id ?? idx),
            senderRole: String(m.rolAutor ?? 'sistema'),
            senderName: String(m.autor ?? 'Poppins'),
            body: String(m.mensaje ?? ''),
            timestamp: String(m.creadoEn ?? new Date().toISOString()),
          }))
        : [],
    }));
  },

  async assign(_actor: AdminUser, ticketId: string): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.adminTicketAsignar, { id: ticketId }), {});
  },

  async reply(_actor: AdminUser, ticketId: string, body: string): Promise<void> {
    const clean = body.trim();
    if (!clean) throw new Error('Escribe una respuesta antes de enviar.');
    await apiClient.post(construirRuta(RUTAS.adminTicketMensaje, { id: ticketId }), {
      mensaje: clean,
    });
  },

  async resolve(_actor: AdminUser, ticketId: string, resolucion: string): Promise<void> {
    const clean = resolucion.trim();
    if (!clean) throw new Error('Debes ingresar una nota de resolución.');
    await apiClient.post(construirRuta(RUTAS.adminTicketResolver, { id: ticketId }), {
      resolucion: clean,
    });
  },
};

/* ==========================================================================
 * A09 · Reseñas (/admin/resenas)
 * ========================================================================== */
export const adminReviewRepo = {
  async list(): Promise<AdminReview[]> {
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminResenas),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((r) => ({
      id: String(r.id ?? ''),
      companyId: String(r.idEmpresa ?? ''),
      companyName: String(r.nombreEmpresa ?? 'Empresa'),
      bookingId: String(r.idReserva ?? ''),
      author: String(r.autor ?? 'Cliente'),
      rating: Number(r.calificacion ?? 0),
      comment: String(r.comentario ?? ''),
      date: String(r.creadoEn ?? '').slice(0, 10),
      status: (r.estado as ReviewModerationStatus) ?? 'visible',
      reportReason: (r.motivoReporte as string) ?? undefined,
    }));
  },

  async moderate(
    _actor: AdminUser,
    reviewId: string,
    estado: Extract<ReviewModerationStatus, 'visible' | 'oculta'>
  ): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.adminResenaModerar, { id: reviewId }), { estado });
  },
};

/* ==========================================================================
 * Finanzas (/admin/pagos, /admin/liquidaciones, /admin/reembolsos/pendientes)
 * ========================================================================== */
export const adminFinanceRepo = {
  async listPayments(_actor: AdminUser): Promise<AdminPayment[]> {
    void _actor;
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminPagos),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((p) => ({
      id: String(p.id ?? ''),
      bookingId: String(p.idReserva ?? ''),
      companyId: String(p.idEmpresa ?? ''),
      companyName: String(p.nombreEmpresa ?? 'Empresa'),
      customerName: String(p.nombreHogar ?? 'Cliente'),
      subtotalRD: centavosToRD(Number(p.subtotalCentavos ?? 0)),
      itbisRD: centavosToRD(Number(p.itbisCentavos ?? 0)),
      totalRD: centavosToRD(Number(p.montoCobradoCentavos ?? p.totalCentavos ?? 0)),
      commissionRD: centavosToRD(Number(p.comisionCentavos ?? 0)),
      netRD: centavosToRD(Number(p.netoCentavos ?? 0)),
      refundedRD: centavosToRD(Number(p.reembolsadoCentavos ?? 0)),
      status: String(p.estado ?? 'aprobado'),
      createdAt: String(p.creadoEn ?? ''),
    }));
  },

  async refundPayment(
    _actor: AdminUser,
    paymentId: string,
    payload: { montoRD?: number; motivo: string }
  ): Promise<void> {
    const clean = payload.motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo del reembolso.');
    await apiClient.post(
      construirRuta(RUTAS.adminPagoReembolsar, { id: paymentId }),
      {
        ...(payload.montoRD !== undefined ? { montoCentavos: rdToCentavos(payload.montoRD) } : {}),
        motivo: clean,
      },
      { idempotencyKey: true }
    );
  },

  async createSettlement(
    _actor: AdminUser,
    payload: { idEmpresa: string; desde?: string; hasta?: string; referencia?: string }
  ): Promise<void> {
    await apiClient.post(construirRuta(RUTAS.adminLiquidaciones), payload, {
      idempotencyKey: true,
    });
  },

  async getReconciliation(_actor: AdminUser, fecha: string): Promise<ReconciliationSummary> {
    const res = await apiClient.get<Record<string, unknown>>(
      construirRuta(RUTAS.adminPagosConciliacion),
      { query: { fecha } }
    );
    return {
      fecha,
      totalPagos: Number(res.totalPagos ?? 0),
      montoCobradoRD: centavosToRD(Number(res.montoCobradoCentavos ?? 0)),
      reembolsadoRD: centavosToRD(Number(res.reembolsadoCentavos ?? 0)),
      comisionRD: centavosToRD(Number(res.comisionCentavos ?? 0)),
      netoRD: centavosToRD(Number(res.netoCentavos ?? 0)),
      discrepancias: Number(res.discrepancias ?? 0),
    };
  },

  async listPendingRefunds(_actor: AdminUser): Promise<PendingRefundItem[]> {
    void _actor;
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminReembolsosPendientes),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((r) => ({
      id: String(r.id ?? ''),
      paymentId: String(r.idPago ?? ''),
      bookingId: String(r.idReserva ?? ''),
      amountRD: centavosToRD(Number(r.montoCentavos ?? 0)),
      reason: String(r.motivo ?? ''),
      attempts: Number(r.intentos ?? 0),
      createdAt: String(r.creadoEn ?? ''),
    }));
  },
};

/* ==========================================================================
 * A10 · Bitácora de Auditoría (/admin/bitacora)
 * ========================================================================== */
export const adminAuditRepo = {
  async list(_actor: AdminUser): Promise<AuditEvent[]> {
    void _actor;
    const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
      construirRuta(RUTAS.adminBitacora),
      { query: { pagina: 1, limite: clampPageLimit(50) } }
    );
    return (res.elementos ?? []).map((e) => ({
      id: String(e.id ?? ''),
      timestamp: String(e.creadoEn ?? ''),
      actorName: String(e.actorNombre ?? e.idActor ?? 'Admin'),
      actorRole: (e.actorNivel as AdminRole) ?? 'superadmin',
      action: String(e.accion ?? ''),
      entityType: String(e.entidad ?? ''),
      entityId: String(e.idEntidad ?? ''),
      entityLabel: String(e.idEntidad ?? ''),
      before: e.valorAnterior ? JSON.stringify(e.valorAnterior) : undefined,
      after: e.valorNuevo ? JSON.stringify(e.valorNuevo) : undefined,
      reason: String(e.motivo ?? ''),
    }));
  },
};

/* ==========================================================================
 * A11 · Reportes (/admin/reportes/{tipo})
 * ========================================================================== */
export const adminReportRepo = {
  async downloadCsv(
    _actor: AdminUser,
    tipo: 'ingresos' | 'reservas' | 'calificaciones' | 'empresas'
  ): Promise<string> {
    return apiClient.getText(construirRuta(RUTAS.adminReportes, { tipo }), {
      query: { formato: 'csv' },
    });
  },
};

/* ==========================================================================
 * A12 · Configuración Global (/admin/configuracion)
 * ========================================================================== */
export const adminConfigRepo = {
  async get(_actor: AdminUser): Promise<AdminConfigParams> {
    void _actor;
    return apiClient.get<AdminConfigParams>(construirRuta(RUTAS.adminConfiguracion));
  },

  async update(_actor: AdminUser, params: AdminConfigParams): Promise<AdminConfigParams> {
    return apiClient.patch<AdminConfigParams>(
      construirRuta(RUTAS.adminConfiguracionActualizar),
      params
    );
  },
};
