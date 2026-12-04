import {
  AccountRole,
  AccountStatus,
  AdminCompany,
  AdminConfigParams,
  AdminPayment,
  AdminReview,
  AdminRole,
  AdminServiceOffer,
  AdminStoreSnapshot,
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
import { ADMIN_STORAGE_VERSION, initialAdminSnapshot } from './mocks';
import { assertPermission } from './permissions';
import { LocalStorageAdapter } from '@/repositories/localStorageAdapter';
import { bookingRepository } from '@/repositories';
import { Booking } from '@/types';
import {
  apiClient,
  centavosToRD,
  clampPageLimit,
  rdToCentavos,
  type PaginatedResponse,
} from '@/lib/api';
import { isMockMode } from '@/lib/env';

const ADMIN_DATA_KEY = 'poppins_admin_demo_v2';

function cloneSeed(): AdminStoreSnapshot {
  return JSON.parse(JSON.stringify(initialAdminSnapshot)) as AdminStoreSnapshot;
}

function readSnapshot(): AdminStoreSnapshot {
  try {
    const raw = localStorage.getItem(ADMIN_DATA_KEY);
    if (!raw) {
      const fresh = cloneSeed();
      localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as AdminStoreSnapshot;
    if (!parsed || parsed.version !== ADMIN_STORAGE_VERSION) {
      const fresh = cloneSeed();
      localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return parsed;
  } catch {
    return cloneSeed();
  }
}

function writeSnapshot(snap: AdminStoreSnapshot): void {
  localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(snap));
}

function appendAudit(
  snap: AdminStoreSnapshot,
  actor: AdminUser,
  event: Omit<AuditEvent, 'id' | 'timestamp' | 'actorName' | 'actorRole'>
): AuditEvent {
  const entry: AuditEvent = {
    id: `AUD-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString(),
    actorName: actor.name,
    actorRole: actor.role,
    ...event,
  };
  snap.audit = [entry, ...snap.audit];
  return entry;
}

export const adminStorage = {
  getSnapshot(): AdminStoreSnapshot {
    return readSnapshot();
  },
  resetDemo(): AdminStoreSnapshot {
    const fresh = cloneSeed();
    writeSnapshot(fresh);
    LocalStorageAdapter.resetAll();
    return fresh;
  },
};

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
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiAdminEmpresa>>('/admin/empresas', {
        query: { estado, pagina: 1, limite: clampPageLimit(50) },
      });
      return (res.elementos ?? []).map(mapApiCompany);
    }
    const list = readSnapshot().companies;
    return estado ? list.filter((c) => c.status === estado) : list;
  },

  async certify(actor: AdminUser, companyId: string, reason = 'Certificada'): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:certify', 'certificar empresas');
    if (!isMockMode()) {
      const res = await apiClient.post<ApiAdminEmpresa>(
        `/admin/empresas/${encodeURIComponent(companyId)}/certificar`,
        {}
      );
      return mapApiCompany(res);
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];
    const updated: AdminCompany = { ...current, status: 'certificada', lastReason: reason };
    snap.companies[idx] = updated;
    appendAudit(snap, actor, {
      action: 'CERTIFICAR_EMPRESA',
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: 'certificada',
      reason,
    });
    writeSnapshot(snap);
    return updated;
  },

  /** Al rechazar, la empresa permanece en estado `pendiente` (según OpenAPI). */
  async reject(actor: AdminUser, companyId: string, observaciones: string): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:certify', 'rechazar solicitudes de certificación');
    const clean = observaciones.trim();
    if (!clean) throw new Error('Debes indicar observaciones para rechazar la certificación.');
    if (!isMockMode()) {
      const res = await apiClient.post<ApiAdminEmpresa>(
        `/admin/empresas/${encodeURIComponent(companyId)}/rechazar`,
        { observaciones: clean }
      );
      return mapApiCompany(res);
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];
    const updated: AdminCompany = { ...current, status: 'pendiente', lastReason: clean };
    snap.companies[idx] = updated;
    appendAudit(snap, actor, {
      action: 'RECHAZAR_CERTIFICACION_EMPRESA',
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: 'pendiente',
      reason: clean,
    });
    writeSnapshot(snap);
    return updated;
  },

  async suspend(actor: AdminUser, companyId: string, motivo: string): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:certify', 'suspender empresas');
    const clean = motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo de suspensión.');
    if (!isMockMode()) {
      const res = await apiClient.post<ApiAdminEmpresa>(
        `/admin/empresas/${encodeURIComponent(companyId)}/suspender`,
        { motivo: clean }
      );
      return mapApiCompany(res);
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];
    const updated: AdminCompany = { ...current, status: 'suspendida', lastReason: clean };
    snap.companies[idx] = updated;
    appendAudit(snap, actor, {
      action: 'SUSPENDER_EMPRESA',
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: 'suspendida',
      reason: clean,
    });
    writeSnapshot(snap);
    return updated;
  },

  async reactivate(actor: AdminUser, companyId: string, reason = 'Reactivada'): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:certify', 'reactivar empresas');
    if (!isMockMode()) {
      const res = await apiClient.post<ApiAdminEmpresa>(
        `/admin/empresas/${encodeURIComponent(companyId)}/reactivar`,
        {}
      );
      return mapApiCompany(res);
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];
    const updated: AdminCompany = { ...current, status: 'certificada', lastReason: reason };
    snap.companies[idx] = updated;
    appendAudit(snap, actor, {
      action: 'REACTIVAR_EMPRESA',
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: 'certificada',
      reason,
    });
    writeSnapshot(snap);
    return updated;
  },

  async updateCommission(
    actor: AdminUser,
    companyId: string,
    comisionPorcentaje: number
  ): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:commission', 'ajustar comisión por empresa');
    if (!isMockMode()) {
      const res = await apiClient.patch<ApiAdminEmpresa>(
        `/admin/empresas/${encodeURIComponent(companyId)}/comision`,
        { comisionPorcentaje }
      );
      return mapApiCompany(res);
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];
    const updated: AdminCompany = { ...current, commissionRate: comisionPorcentaje };
    snap.companies[idx] = updated;
    appendAudit(snap, actor, {
      action: 'ACTUALIZAR_COMISION_EMPRESA',
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: String(current.commissionRate ?? 15),
      after: String(comisionPorcentaje),
      reason: `Comisión actualizada a ${comisionPorcentaje}%`,
    });
    writeSnapshot(snap);
    return updated;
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
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiAdminCuenta>>('/admin/cuentas', {
        query: {
          rol: filters?.rol,
          estado: filters?.estado,
          q: filters?.q,
          pagina: 1,
          limite: clampPageLimit(50),
        },
      });
      return (res.elementos ?? []).map(mapApiAccount);
    }
    return readSnapshot().users;
  },

  async createAdmin(
    actor: AdminUser,
    payload: { nombres: string; apellidos: string; correo: string; contrasena: string; nivel: AdminRole }
  ): Promise<UserAccount> {
    assertPermission(actor.role, 'users:manage_admins', 'crear administradores');
    if (!isMockMode()) {
      const res = await apiClient.post<ApiAdminCuenta>('/admin/administradores', payload, {
        idempotencyKey: true,
      });
      return mapApiAccount(res);
    }
    const snap = readSnapshot();
    const created: UserAccount = {
      id: `ADM-${Date.now().toString().slice(-4)}`,
      name: `${payload.nombres} ${payload.apellidos}`.trim(),
      nombres: payload.nombres,
      apellidos: payload.apellidos,
      email: payload.correo,
      role: 'administrador',
      adminLevel: payload.nivel,
      zone: 'Santo Domingo',
      status: null,
      createdAt: new Date().toISOString().slice(0, 10),
      events: [],
    };
    snap.users = [created, ...snap.users];
    appendAudit(snap, actor, {
      action: 'CREAR_ADMINISTRADOR',
      entityType: 'Administrador',
      entityId: created.id,
      entityLabel: created.name,
      after: payload.nivel,
      reason: `Alta de administrador (${payload.nivel})`,
    });
    writeSnapshot(snap);
    return created;
  },

  async changeAdminLevel(actor: AdminUser, adminId: string, nivel: AdminRole): Promise<UserAccount> {
    assertPermission(actor.role, 'users:manage_admins', 'cambiar nivel de administrador');
    if (!isMockMode()) {
      const res = await apiClient.patch<ApiAdminCuenta>(
        `/admin/administradores/${encodeURIComponent(adminId)}/nivel`,
        { nivel }
      );
      return mapApiAccount(res);
    }
    const snap = readSnapshot();
    const idx = snap.users.findIndex((u) => u.id === adminId);
    if (idx === -1) throw new Error(`Administrador "${adminId}" no encontrado.`);
    const current = snap.users[idx];
    const updated: UserAccount = { ...current, adminLevel: nivel };
    snap.users[idx] = updated;
    appendAudit(snap, actor, {
      action: 'CAMBIAR_NIVEL_ADMIN',
      entityType: 'Administrador',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.adminLevel ?? '',
      after: nivel,
      reason: `Cambio de nivel a ${nivel}`,
    });
    writeSnapshot(snap);
    return updated;
  },

  async updateCredentials(
    actor: AdminUser,
    role: AccountRole,
    userId: string,
    payload: { correo?: string; contrasena?: string }
  ): Promise<void> {
    assertPermission(actor.role, 'users:manage', 'actualizar credenciales de cuentas');
    if (role === 'administrador') {
      assertPermission(actor.role, 'users:manage_admins', 'actualizar credenciales de administradores');
    }
    if (!isMockMode()) {
      await apiClient.patch(
        `/admin/cuentas/${encodeURIComponent(role)}/${encodeURIComponent(userId)}/credenciales`,
        payload
      );
      return;
    }
    const snap = readSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx !== -1 && payload.correo) {
      snap.users[idx] = { ...snap.users[idx], email: payload.correo };
      appendAudit(snap, actor, {
        action: 'ACTUALIZAR_CREDENCIALES',
        entityType: 'Cuenta',
        entityId: userId,
        entityLabel: snap.users[idx].name,
        reason: 'Actualización de credenciales',
      });
      writeSnapshot(snap);
    }
  },

  async changeStatus(
    actor: AdminUser,
    user: UserAccount,
    nextStatus: 'activa' | 'suspendida',
    reason: string
  ): Promise<UserAccount> {
    assertPermission(actor.role, 'users:manage', 'suspender o reactivar cuentas');
    if (user.role === 'administrador') {
      assertPermission(actor.role, 'users:manage_admins', 'modificar cuentas de administrador');
    }
    const cleanReason = reason.trim();
    if (nextStatus === 'suspendida' && !cleanReason) {
      throw new Error('Debes indicar un motivo para suspender la cuenta.');
    }

    if (!isMockMode()) {
      const endpoint = nextStatus === 'suspendida' ? 'suspender' : 'reactivar';
      const res = await apiClient.post<ApiAdminCuenta>(
        `/admin/cuentas/${encodeURIComponent(user.role)}/${encodeURIComponent(user.id)}/${endpoint}`,
        nextStatus === 'suspendida' ? { motivo: cleanReason } : {}
      );
      return mapApiAccount(res);
    }

    const snap = readSnapshot();
    const idx = snap.users.findIndex((u) => u.id === user.id);
    if (idx === -1) throw new Error(`Usuario "${user.id}" no encontrado.`);
    const current = snap.users[idx];
    const updated: UserAccount = { ...current, status: nextStatus };
    snap.users[idx] = updated;
    appendAudit(snap, actor, {
      action: nextStatus === 'suspendida' ? 'SUSPENDER_CUENTA' : 'REACTIVAR_CUENTA',
      entityType: 'Cuenta',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status ?? '',
      after: nextStatus,
      reason: cleanReason || 'Reactivación administrativa',
    });
    writeSnapshot(snap);
    return updated;
  },

  async deleteAccount(actor: AdminUser, user: UserAccount): Promise<void> {
    assertPermission(actor.role, 'users:manage_admins', 'eliminar cuentas');
    if (!isMockMode()) {
      await apiClient.delete(
        `/admin/cuentas/${encodeURIComponent(user.role)}/${encodeURIComponent(user.id)}`
      );
      return;
    }
    const snap = readSnapshot();
    snap.users = snap.users.filter((u) => u.id !== user.id);
    appendAudit(snap, actor, {
      action: 'ELIMINAR_CUENTA',
      entityType: 'Cuenta',
      entityId: user.id,
      entityLabel: user.name,
      before: user.status ?? user.role,
      after: 'eliminada',
      reason: 'Eliminación administrativa de cuenta',
    });
    writeSnapshot(snap);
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
  async list(actor: AdminUser): Promise<IdentityVerification[]> {
    assertPermission(actor.role, 'verifications:review', 'consultar verificaciones');
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<ApiAdminVerificacion>>('/admin/verificaciones', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
      return (res.elementos ?? []).map(mapApiVerification);
    }
    return readSnapshot().verifications;
  },

  async getDocumentUrl(actor: AdminUser, tipo: 'empresa' | 'personal', id: string): Promise<string> {
    assertPermission(actor.role, 'verifications:review', 'consultar documentos');
    if (!isMockMode()) {
      const res = await apiClient.get<{ url: string }>(
        `/admin/documentos/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}/url`
      );
      return res.url;
    }
    return '#documento-demo';
  },

  async resolve(
    actor: AdminUser,
    verificationId: string,
    decision: Exclude<VerificationStatus, 'pendiente'>,
    observation: string
  ): Promise<IdentityVerification> {
    assertPermission(actor.role, 'verifications:review', 'aprobar o rechazar verificaciones');
    const cleanObs = observation.trim();
    if (decision === 'rechazada' && !cleanObs) {
      throw new Error('Debes ingresar una observación para rechazar la verificación.');
    }

    if (!isMockMode()) {
      const path =
        decision === 'aprobada'
          ? `/admin/verificaciones/personal/${encodeURIComponent(verificationId)}/aprobar`
          : `/admin/verificaciones/personal/${encodeURIComponent(verificationId)}/rechazar`;
      const res = await apiClient.post<ApiAdminVerificacion>(
        path,
        decision === 'rechazada' ? { motivo: cleanObs } : {}
      );
      return mapApiVerification(res);
    }

    const snap = readSnapshot();
    const idx = snap.verifications.findIndex((v) => v.id === verificationId);
    if (idx === -1) throw new Error(`Expediente "${verificationId}" no encontrado.`);
    const current = snap.verifications[idx];
    const finalObs = cleanObs || 'Expediente aprobado.';
    const updated: IdentityVerification = {
      ...current,
      status: decision,
      decisions: [
        {
          id: `vd-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: actor.name,
          status: decision,
          observation: finalObs,
        },
        ...current.decisions,
      ],
    };
    snap.verifications[idx] = updated;
    appendAudit(snap, actor, {
      action: decision === 'aprobada' ? 'APROBAR_VERIFICACION' : 'RECHAZAR_VERIFICACION',
      entityType: 'Personal',
      entityId: updated.id,
      entityLabel: updated.staffName,
      before: current.status,
      after: decision,
      reason: finalObs,
    });
    writeSnapshot(snap);
    return updated;
  },
};

/* ==========================================================================
 * A06 · Reservas (/admin/reservas)
 * ========================================================================== */
export const adminBookingRepo = {
  async list(): Promise<Booking[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>('/admin/reservas', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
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
    }
    return bookingRepository.list();
  },

  /** Cancelar por intervención con reembolso del 100% (POST /admin/reservas/{id}/cancelar). */
  async cancelByIntervention(actor: AdminUser, bookingId: string, motivo: string): Promise<void> {
    assertPermission(actor.role, 'bookings:cancel', 'cancelar reservas por intervención');
    const clean = motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo de cancelación por intervención.');

    if (!isMockMode()) {
      await apiClient.post(
        `/admin/reservas/${encodeURIComponent(bookingId)}/cancelar`,
        { motivo: clean },
        { idempotencyKey: true }
      );
      return;
    }

    await bookingRepository.cancelNoStaff(bookingId, `[Intervención admin · reembolso 100%] ${clean}`);
    const snap = readSnapshot();
    appendAudit(snap, actor, {
      action: 'CANCELAR_RESERVA_INTERVENCION',
      entityType: 'Reserva',
      entityId: bookingId,
      entityLabel: bookingId,
      after: 'cancelada',
      reason: clean,
    });
    writeSnapshot(snap);
  },
};

/* ==========================================================================
 * A07 · Catálogo General (/admin/categorias y /admin/servicios-adicionales)
 * ========================================================================== */
export const adminCatalogRepo = {
  async listCategories(): Promise<CatalogCategory[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<{ elementos?: CatalogCategory[] } | CatalogCategory[]>(
        '/admin/categorias'
      );
      return Array.isArray(res) ? res : res.elementos ?? [];
    }
    return readSnapshot().categories;
  },

  async createCategory(
    actor: AdminUser,
    payload: Omit<CatalogCategory, 'id'>
  ): Promise<CatalogCategory> {
    assertPermission(actor.role, 'catalog:manage', 'crear categorías del catálogo');
    if (!isMockMode()) {
      return apiClient.post<CatalogCategory>('/admin/categorias', payload);
    }
    const snap = readSnapshot();
    const created: CatalogCategory = { id: `cat-${Date.now().toString().slice(-4)}`, ...payload };
    snap.categories = [...snap.categories, created];
    writeSnapshot(snap);
    return created;
  },

  async updateCategory(
    actor: AdminUser,
    id: string,
    patch: Partial<Omit<CatalogCategory, 'id'>>
  ): Promise<CatalogCategory> {
    assertPermission(actor.role, 'catalog:manage', 'editar categorías del catálogo');
    if (!isMockMode()) {
      return apiClient.patch<CatalogCategory>(`/admin/categorias/${encodeURIComponent(id)}`, patch);
    }
    const snap = readSnapshot();
    const idx = snap.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Categoría no encontrada.');
    snap.categories[idx] = { ...snap.categories[idx], ...patch };
    writeSnapshot(snap);
    return snap.categories[idx];
  },

  async deleteCategory(actor: AdminUser, id: string): Promise<void> {
    assertPermission(actor.role, 'catalog:manage', 'eliminar categorías del catálogo');
    if (!isMockMode()) {
      await apiClient.delete(`/admin/categorias/${encodeURIComponent(id)}`);
      return;
    }
    const snap = readSnapshot();
    snap.categories = snap.categories.filter((c) => c.id !== id);
    writeSnapshot(snap);
  },

  async listAddons(): Promise<CatalogAddon[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<
        Array<{ id: string; nombre: string; descripcion?: string; precioSugeridoCentavos?: number; activo?: boolean }>
      >('/admin/servicios-adicionales');
      const items = Array.isArray(res) ? res : [];
      return items.map((a) => ({
        id: a.id,
        nombre: a.nombre,
        descripcion: a.descripcion || '',
        precioSugeridoRD: centavosToRD(a.precioSugeridoCentavos ?? 0),
        activo: a.activo ?? true,
      }));
    }
    return readSnapshot().addons;
  },

  async createAddon(actor: AdminUser, payload: Omit<CatalogAddon, 'id'>): Promise<CatalogAddon> {
    assertPermission(actor.role, 'catalog:manage', 'crear servicios adicionales');
    if (!isMockMode()) {
      const res = await apiClient.post<{ id: string; nombre: string; descripcion?: string; precioSugeridoCentavos?: number; activo?: boolean }>(
        '/admin/servicios-adicionales',
        {
          nombre: payload.nombre,
          descripcion: payload.descripcion,
          precioSugeridoCentavos: rdToCentavos(payload.precioSugeridoRD),
          activo: payload.activo,
        }
      );
      return {
        id: res.id,
        nombre: res.nombre,
        descripcion: res.descripcion || '',
        precioSugeridoRD: centavosToRD(res.precioSugeridoCentavos ?? 0),
        activo: res.activo ?? true,
      };
    }
    const snap = readSnapshot();
    const created: CatalogAddon = { id: `add-${Date.now().toString().slice(-4)}`, ...payload };
    snap.addons = [...snap.addons, created];
    writeSnapshot(snap);
    return created;
  },

  async updateAddon(
    actor: AdminUser,
    id: string,
    patch: Partial<Omit<CatalogAddon, 'id'>>
  ): Promise<CatalogAddon> {
    assertPermission(actor.role, 'catalog:manage', 'editar servicios adicionales');
    if (!isMockMode()) {
      const res = await apiClient.patch<{ id: string; nombre: string; descripcion?: string; precioSugeridoCentavos?: number; activo?: boolean }>(
        `/admin/servicios-adicionales/${encodeURIComponent(id)}`,
        {
          nombre: patch.nombre,
          descripcion: patch.descripcion,
          precioSugeridoCentavos:
            patch.precioSugeridoRD !== undefined ? rdToCentavos(patch.precioSugeridoRD) : undefined,
          activo: patch.activo,
        }
      );
      return {
        id: res.id,
        nombre: res.nombre,
        descripcion: res.descripcion || '',
        precioSugeridoRD: centavosToRD(res.precioSugeridoCentavos ?? 0),
        activo: res.activo ?? true,
      };
    }
    const snap = readSnapshot();
    const idx = snap.addons.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Servicio adicional no encontrado.');
    snap.addons[idx] = { ...snap.addons[idx], ...patch };
    writeSnapshot(snap);
    return snap.addons[idx];
  },

  async deleteAddon(actor: AdminUser, id: string): Promise<void> {
    assertPermission(actor.role, 'catalog:manage', 'eliminar servicios adicionales');
    if (!isMockMode()) {
      await apiClient.delete(`/admin/servicios-adicionales/${encodeURIComponent(id)}`);
      return;
    }
    const snap = readSnapshot();
    snap.addons = snap.addons.filter((a) => a.id !== id);
    writeSnapshot(snap);
  },

  /** Ofertas por empresa (en modo prueba; pendiente de endpoint global en backend). */
  async listOffers(): Promise<(AdminServiceOffer & { companyStatus: CertificationStatus; eligible: boolean })[]> {
    const snap = readSnapshot();
    return snap.catalog.map((offer) => {
      const comp = snap.companies.find((c) => c.id === offer.companyId);
      const companyStatus = comp?.status ?? 'pendiente';
      const eligible = offer.active && companyStatus === 'certificada';
      return { ...offer, companyStatus, eligible };
    });
  },
};

/* ==========================================================================
 * A08 · Soporte (/admin/tickets)
 * Estados: abierto | en_proceso | respondido | resuelto. Prioridad no editable.
 * ========================================================================== */
export const adminTicketRepo = {
  async list(): Promise<SupportTicket[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>('/admin/tickets', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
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
    }
    return readSnapshot().tickets;
  },

  async assign(actor: AdminUser, ticketId: string): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'asignar tickets');
    if (!isMockMode()) {
      await apiClient.post(`/admin/tickets/${encodeURIComponent(ticketId)}/asignar`, {});
      const list = await this.list();
      const found = list.find((t) => t.id === ticketId);
      if (!found) throw new Error('Ticket no encontrado.');
      return found;
    }
    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    const updated: SupportTicket = {
      ...current,
      assignee: actor.name,
      status: current.status === 'abierto' ? 'en_proceso' : current.status,
    };
    snap.tickets[idx] = updated;
    writeSnapshot(snap);
    return updated;
  },

  async reply(actor: AdminUser, ticketId: string, body: string): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'responder tickets');
    const clean = body.trim();
    if (!clean) throw new Error('Escribe una respuesta antes de enviar.');

    if (!isMockMode()) {
      await apiClient.post(`/admin/tickets/${encodeURIComponent(ticketId)}/mensajes`, {
        mensaje: clean,
      });
      const list = await this.list();
      const found = list.find((t) => t.id === ticketId);
      if (!found) throw new Error('Ticket no encontrado.');
      return found;
    }

    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    const updated: SupportTicket = {
      ...current,
      status: 'respondido',
      assignee: current.assignee === 'Sin asignar' ? actor.name : current.assignee,
      messages: [
        ...current.messages,
        {
          id: `tm-${Date.now()}`,
          senderRole: actor.role,
          senderName: actor.name,
          body: clean,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    snap.tickets[idx] = updated;
    writeSnapshot(snap);
    return updated;
  },

  async resolve(actor: AdminUser, ticketId: string, resolucion: string): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'resolver tickets');
    const clean = resolucion.trim();
    if (!clean) throw new Error('Debes ingresar una nota de resolución.');

    if (!isMockMode()) {
      await apiClient.post(`/admin/tickets/${encodeURIComponent(ticketId)}/resolver`, {
        resolucion: clean,
      });
      const list = await this.list();
      const found = list.find((t) => t.id === ticketId);
      if (!found) throw new Error('Ticket no encontrado.');
      return found;
    }

    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    const updated: SupportTicket = {
      ...current,
      status: 'resuelto',
      resolutionNote: clean,
      messages: [
        ...current.messages,
        {
          id: `tm-${Date.now()}`,
          senderRole: 'sistema',
          senderName: actor.name,
          body: `Ticket resuelto: ${clean}`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    snap.tickets[idx] = updated;
    appendAudit(snap, actor, {
      action: 'RESOLVER_TICKET',
      entityType: 'Ticket',
      entityId: updated.id,
      entityLabel: updated.id,
      before: current.status,
      after: 'resuelto',
      reason: clean,
    });
    writeSnapshot(snap);
    return updated;
  },
};

/* ==========================================================================
 * A09 · Reseñas (/admin/resenas)
 * Estados OpenAPI: visible | reportada | oculta.
 * ========================================================================== */
export const adminReviewRepo = {
  async list(): Promise<AdminReview[]> {
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>('/admin/resenas', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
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
    }
    return readSnapshot().reviews;
  },

  async moderate(
    actor: AdminUser,
    reviewId: string,
    estado: Extract<ReviewModerationStatus, 'visible' | 'oculta'>
  ): Promise<AdminReview> {
    assertPermission(actor.role, 'reviews:moderate', 'moderar reseñas');
    if (!isMockMode()) {
      await apiClient.post(`/admin/resenas/${encodeURIComponent(reviewId)}/moderar`, { estado });
      const list = await this.list();
      const found = list.find((r) => r.id === reviewId);
      if (!found) throw new Error('Reseña no encontrada.');
      return found;
    }
    const snap = readSnapshot();
    const idx = snap.reviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) throw new Error(`Reseña "${reviewId}" no encontrada.`);
    const current = snap.reviews[idx];
    const updated: AdminReview = { ...current, status: estado };
    snap.reviews[idx] = updated;
    appendAudit(snap, actor, {
      action: estado === 'oculta' ? 'OCULTAR_RESENA' : 'RESTAURAR_RESENA',
      entityType: 'Reseña',
      entityId: updated.id,
      entityLabel: `${updated.companyName} · ${updated.author}`,
      before: current.status,
      after: estado,
      reason: `Moderación: ${estado}`,
    });
    writeSnapshot(snap);
    return updated;
  },
};

/* ==========================================================================
 * Finanzas (/admin/pagos, /admin/liquidaciones, /admin/reembolsos/pendientes)
 * ========================================================================== */
export const adminFinanceRepo = {
  async listPayments(actor: AdminUser): Promise<AdminPayment[]> {
    assertPermission(actor.role, 'finances:manage', 'consultar pagos');
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>('/admin/pagos', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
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
    }
    return readSnapshot().payments;
  },

  async refundPayment(
    actor: AdminUser,
    paymentId: string,
    payload: { montoRD?: number; motivo: string }
  ): Promise<void> {
    assertPermission(actor.role, 'finances:manage', 'emitir reembolsos');
    const clean = payload.motivo.trim();
    if (!clean) throw new Error('Debes indicar el motivo del reembolso.');

    if (!isMockMode()) {
      await apiClient.post(
        `/admin/pagos/${encodeURIComponent(paymentId)}/reembolsar`,
        {
          ...(payload.montoRD !== undefined ? { montoCentavos: rdToCentavos(payload.montoRD) } : {}),
          motivo: clean,
        },
        { idempotencyKey: true }
      );
      return;
    }

    const snap = readSnapshot();
    const idx = snap.payments.findIndex((p) => p.id === paymentId);
    if (idx === -1) throw new Error('Pago no encontrado.');
    const cur = snap.payments[idx];
    const amount = payload.montoRD ?? cur.totalRD;
    snap.payments[idx] = {
      ...cur,
      refundedRD: Math.min(cur.totalRD, cur.refundedRD + amount),
      status: amount >= cur.totalRD ? 'reembolsado' : 'reembolso_parcial',
    };
    appendAudit(snap, actor, {
      action: 'REEMBOLSAR_PAGO',
      entityType: 'Pago',
      entityId: paymentId,
      entityLabel: `${paymentId} · ${cur.bookingId}`,
      after: `RD$ ${amount}`,
      reason: clean,
    });
    writeSnapshot(snap);
  },

  async createSettlement(
    actor: AdminUser,
    payload: { idEmpresa: string; desde?: string; hasta?: string; referencia?: string }
  ): Promise<void> {
    assertPermission(actor.role, 'finances:manage', 'registrar liquidaciones');
    if (!isMockMode()) {
      await apiClient.post('/admin/liquidaciones', payload, { idempotencyKey: true });
      return;
    }
    const snap = readSnapshot();
    snap.payments = snap.payments.map((p) =>
      p.companyId === payload.idEmpresa && p.status === 'aprobado'
        ? { ...p, status: 'liquidado' }
        : p
    );
    appendAudit(snap, actor, {
      action: 'REGISTRAR_LIQUIDACION',
      entityType: 'Empresa',
      entityId: payload.idEmpresa,
      entityLabel: payload.idEmpresa,
      reason: payload.referencia || 'Liquidación registrada',
    });
    writeSnapshot(snap);
  },

  async getReconciliation(actor: AdminUser, fecha: string): Promise<ReconciliationSummary> {
    assertPermission(actor.role, 'finances:manage', 'consultar conciliación diaria');
    if (!isMockMode()) {
      const res = await apiClient.get<Record<string, unknown>>('/admin/pagos/conciliacion', {
        query: { fecha },
      });
      return {
        fecha,
        totalPagos: Number(res.totalPagos ?? 0),
        montoCobradoRD: centavosToRD(Number(res.montoCobradoCentavos ?? 0)),
        reembolsadoRD: centavosToRD(Number(res.reembolsadoCentavos ?? 0)),
        comisionRD: centavosToRD(Number(res.comisionCentavos ?? 0)),
        netoRD: centavosToRD(Number(res.netoCentavos ?? 0)),
        discrepancias: Number(res.discrepancias ?? 0),
      };
    }
    const payments = readSnapshot().payments;
    return {
      fecha,
      totalPagos: payments.length,
      montoCobradoRD: payments.reduce((s, p) => s + p.totalRD, 0),
      reembolsadoRD: payments.reduce((s, p) => s + p.refundedRD, 0),
      comisionRD: payments.reduce((s, p) => s + p.commissionRD, 0),
      netoRD: payments.reduce((s, p) => s + p.netRD, 0),
      discrepancias: 0,
    };
  },

  async listPendingRefunds(actor: AdminUser): Promise<PendingRefundItem[]> {
    assertPermission(actor.role, 'finances:manage', 'consultar reembolsos pendientes');
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>(
        '/admin/reembolsos/pendientes',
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
    }
    return readSnapshot().pendingRefunds;
  },
};

/* ==========================================================================
 * A10 · Bitácora de Auditoría (/admin/bitacora — SOLO superadmin)
 * ========================================================================== */
export const adminAuditRepo = {
  async list(actor: AdminUser): Promise<AuditEvent[]> {
    assertPermission(actor.role, 'audit:view', 'consultar la bitácora de auditoría');
    if (!isMockMode()) {
      const res = await apiClient.get<PaginatedResponse<Record<string, unknown>>>('/admin/bitacora', {
        query: { pagina: 1, limite: clampPageLimit(50) },
      });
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
    }
    return readSnapshot().audit;
  },
};

/* ==========================================================================
 * A11 · Reportes (/admin/reportes/{tipo})
 * ========================================================================== */
export const adminReportRepo = {
  async downloadCsv(
    actor: AdminUser,
    tipo: 'ingresos' | 'reservas' | 'calificaciones' | 'empresas'
  ): Promise<string> {
    assertPermission(actor.role, 'reports:view', 'exportar reportes');
    if (!isMockMode()) {
      return apiClient.getText(`/admin/reportes/${tipo}`, { query: { formato: 'csv' } });
    }
    return `tipo,generadoEn\n${tipo},${new Date().toISOString()}`;
  },
};

/* ==========================================================================
 * A12 · Configuración Global (/admin/configuracion — SOLO superadmin)
 * ========================================================================== */
export const adminConfigRepo = {
  async get(actor: AdminUser): Promise<AdminConfigParams> {
    assertPermission(actor.role, 'config:manage', 'consultar la configuración global');
    if (!isMockMode()) {
      return apiClient.get<AdminConfigParams>('/admin/configuracion');
    }
    return readSnapshot().config;
  },

  async update(actor: AdminUser, params: AdminConfigParams): Promise<AdminConfigParams> {
    assertPermission(actor.role, 'config:manage', 'modificar la configuración global');
    if (!isMockMode()) {
      return apiClient.patch<AdminConfigParams>('/admin/configuracion', params);
    }
    const snap = readSnapshot();
    const prev = snap.config;
    snap.config = params;
    appendAudit(snap, actor, {
      action: 'ACTUALIZAR_CONFIGURACION',
      entityType: 'Configuración',
      entityId: 'global',
      entityLabel: 'Parámetros globales',
      before: JSON.stringify(prev),
      after: JSON.stringify(params),
      reason: 'Actualización de parámetros de plataforma',
    });
    writeSnapshot(snap);
    return params;
  },
};
