import {
  AccountStatus,
  AdminCompany,
  AdminReview,
  AdminServiceOffer,
  AdminStoreSnapshot,
  AdminUser,
  AuditEvent,
  CertificationStatus,
  IdentityVerification,
  ReviewModerationStatus,
  SupportTicket,
  TicketPriority,
  TicketStatus,
  UserAccount,
  VerificationStatus,
} from './types';
import { ADMIN_STORAGE_VERSION, initialAdminSnapshot } from './mocks';
import { assertPermission } from './permissions';
import { LocalStorageAdapter } from '@/repositories/localStorageAdapter';

const ADMIN_DATA_KEY = 'poppins_admin_demo_v1';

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

export const adminCompanyRepo = {
  async list(): Promise<AdminCompany[]> {
    return readSnapshot().companies;
  },

  async registerApplication(data: {
    name: string;
    rnc: string;
    zone: string;
    email: string;
  }): Promise<AdminCompany> {
    const snap = readSnapshot();
    const created: AdminCompany = {
      id: `EMP-${String(snap.companies.length + 1).padStart(2, '0')}`,
      name: data.name.trim(),
      rnc: data.rnc.trim(),
      zone: data.zone,
      email: data.email.trim(),
      staffCount: 0,
      completedJobs: 0,
      rating: 0,
      status: 'PENDIENTE',
      submittedAt: new Date().toISOString().slice(0, 10),
      lastReason: 'Solicitud de registro enviada desde el portal empresarial.',
    };
    snap.companies = [created, ...snap.companies];
    writeSnapshot(snap);
    return created;
  },

  async transitionCertification(
    actor: AdminUser,
    companyId: string,
    nextStatus: CertificationStatus,
    reason: string
  ): Promise<AdminCompany> {
    assertPermission(actor.role, 'companies:certify', 'modificar certificación de empresas');
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error('Debes indicar un motivo para registrar el cambio de certificación.');
    }
    const snap = readSnapshot();
    const idx = snap.companies.findIndex((c) => c.id === companyId);
    if (idx === -1) throw new Error(`Empresa "${companyId}" no encontrada.`);
    const current = snap.companies[idx];

    const allowed: Record<CertificationStatus, CertificationStatus[]> = {
      PENDIENTE: ['EN_REVISION', 'RECHAZADA'],
      EN_REVISION: ['CERTIFICADA', 'RECHAZADA'],
      CERTIFICADA: ['SUSPENDIDA'],
      RECHAZADA: ['EN_REVISION'],
      SUSPENDIDA: ['CERTIFICADA'],
    };
    if (!allowed[current.status].includes(nextStatus)) {
      throw new Error(
        `Transición inválida: no se puede pasar de ${current.status} a ${nextStatus}.`
      );
    }

    const updated: AdminCompany = {
      ...current,
      status: nextStatus,
      lastReason: cleanReason,
    };
    snap.companies[idx] = updated;

    const actionMap: Record<CertificationStatus, string> = {
      PENDIENTE: 'REABRIR_SOLICITUD',
      EN_REVISION: 'INICIAR_REVISION_EMPRESA',
      CERTIFICADA: 'CERTIFICAR_EMPRESA',
      RECHAZADA: 'RECHAZAR_EMPRESA',
      SUSPENDIDA: 'SUSPENDER_EMPRESA',
    };

    appendAudit(snap, actor, {
      action: actionMap[nextStatus],
      entityType: 'Empresa',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: nextStatus,
      reason: cleanReason,
    });

    writeSnapshot(snap);
    return updated;
  },
};

export const adminUserRepo = {
  async list(): Promise<UserAccount[]> {
    return readSnapshot().users;
  },

  async changeStatus(
    actor: AdminUser,
    userId: string,
    nextStatus: AccountStatus,
    reason: string
  ): Promise<UserAccount> {
    assertPermission(actor.role, 'users:suspend', 'suspender o reactivar cuentas de usuario');
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error('El cambio de estado requiere un motivo obligatorio.');
    }
    const snap = readSnapshot();
    const idx = snap.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error(`Usuario "${userId}" no encontrado.`);
    const current = snap.users[idx];
    if (current.status === nextStatus) return current;

    const action =
      nextStatus === 'SUSPENDIDA'
        ? 'SUSPENDER_USUARIO'
        : nextStatus === 'ACTIVA'
          ? 'REACTIVAR_USUARIO'
          : 'DESACTIVAR_USUARIO';

    const updated: UserAccount = {
      ...current,
      status: nextStatus,
      events: [
        {
          id: `ue-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: actor.name,
          action,
          reason: cleanReason,
        },
        ...current.events,
      ],
    };
    snap.users[idx] = updated;

    appendAudit(snap, actor, {
      action,
      entityType: 'Usuario',
      entityId: updated.id,
      entityLabel: updated.name,
      before: current.status,
      after: nextStatus,
      reason: cleanReason,
    });

    writeSnapshot(snap);
    return updated;
  },
};

export const adminVerificationRepo = {
  async list(actor: AdminUser): Promise<IdentityVerification[]> {
    assertPermission(actor.role, 'verifications:review', 'consultar expedientes de identidad');
    return readSnapshot().verifications;
  },

  async logRestrictedView(actor: AdminUser, verificationId: string): Promise<void> {
    assertPermission(actor.role, 'verifications:review', 'consultar expedientes de identidad');
    const snap = readSnapshot();
    const item = snap.verifications.find((v) => v.id === verificationId);
    if (!item) return;
    appendAudit(snap, actor, {
      action: 'CONSULTAR_EXPEDIENTE',
      entityType: 'Personal',
      entityId: item.id,
      entityLabel: item.staffName,
      reason: 'Consulta de expediente ficticio por revisor autorizado.',
    });
    writeSnapshot(snap);
  },

  async resolve(
    actor: AdminUser,
    verificationId: string,
    decision: Exclude<VerificationStatus, 'PENDIENTE'>,
    observation: string
  ): Promise<IdentityVerification> {
    assertPermission(actor.role, 'verifications:review', 'aprobar o rechazar verificaciones');
    const cleanObs = observation.trim();
    if (decision === 'RECHAZADA' && !cleanObs) {
      throw new Error('Debes ingresar una observación del revisor para rechazar el expediente.');
    }

    const snap = readSnapshot();
    const idx = snap.verifications.findIndex((v) => v.id === verificationId);
    if (idx === -1) throw new Error(`Expediente "${verificationId}" no encontrado.`);
    const current = snap.verifications[idx];

    const finalObs = cleanObs || 'Expediente aprobado en revisión demo.';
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
      action: decision === 'APROBADA' ? 'APROBAR_VERIFICACION' : 'RECHAZAR_VERIFICACION',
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

export const adminCatalogRepo = {
  async list(): Promise<(AdminServiceOffer & { companyStatus: CertificationStatus; eligible: boolean })[]> {
    const snap = readSnapshot();
    return snap.catalog.map((offer) => {
      const comp = snap.companies.find((c) => c.id === offer.companyId);
      const companyStatus = comp?.status ?? 'PENDIENTE';
      const eligible = offer.active && companyStatus === 'CERTIFICADA';
      return { ...offer, companyStatus, eligible };
    });
  },
};

export const adminTicketRepo = {
  async list(): Promise<SupportTicket[]> {
    return readSnapshot().tickets;
  },

  async listByCompany(companyName: string): Promise<SupportTicket[]> {
    const target = companyName.toLowerCase().trim();
    return readSnapshot().tickets.filter(
      (t) => t.companyName.toLowerCase().trim() === target
    );
  },

  async replyAsCompany(
    companyName: string,
    ticketId: string,
    body: string
  ): Promise<SupportTicket> {
    const clean = body.trim();
    if (!clean) throw new Error('Escribe una respuesta antes de enviar.');
    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    if (current.companyName.toLowerCase().trim() !== companyName.toLowerCase().trim()) {
      throw new Error('No tienes permiso para responder tickets de otra empresa.');
    }
    const nextStatus: TicketStatus =
      current.status === 'ABIERTO' ? 'EN_ATENCION' : current.status;
    const updated: SupportTicket = {
      ...current,
      status: nextStatus,
      messages: [
        ...current.messages,
        {
          id: `tm-${Date.now()}`,
          senderRole: 'EMPRESA',
          senderName: companyName,
          body: clean,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    snap.tickets[idx] = updated;
    writeSnapshot(snap);
    return updated;
  },

  async reply(actor: AdminUser, ticketId: string, body: string): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'responder tickets de soporte');
    const clean = body.trim();
    if (!clean) throw new Error('Escribe una respuesta antes de enviar.');
    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    const nextStatus: TicketStatus =
      current.status === 'ABIERTO' ? 'EN_ATENCION' : current.status;
    const updated: SupportTicket = {
      ...current,
      status: nextStatus,
      assignee: current.assignee === 'Sin asignar' ? actor.name : current.assignee,
      messages: [
        ...current.messages,
        {
          id: `tm-${Date.now()}`,
          senderRole: actor.role === 'SOPORTE' ? 'SOPORTE' : 'SUPERVISOR',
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

  async updateTicket(
    actor: AdminUser,
    ticketId: string,
    patch: { status?: TicketStatus; priority?: TicketPriority; assignee?: string; resolutionNote?: string }
  ): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'gestionar tickets de soporte');
    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];

    if ((patch.status === 'RESUELTO' || patch.status === 'CERRADO') && !patch.resolutionNote?.trim() && !current.resolutionNote) {
      throw new Error('Debes registrar una nota de resolución para resolver o cerrar el ticket.');
    }

    const updated: SupportTicket = {
      ...current,
      status: patch.status ?? current.status,
      priority: patch.priority ?? current.priority,
      assignee: patch.assignee ?? current.assignee,
      resolutionNote: patch.resolutionNote?.trim() || current.resolutionNote,
      messages:
        patch.status && patch.status !== current.status
          ? [
            ...current.messages,
            {
              id: `tm-${Date.now()}`,
              senderRole: 'SISTEMA',
              senderName: actor.name,
              body:
                patch.status === 'ESCALADO'
                  ? `Caso escalado por ${actor.name}.`
                  : `Estado actualizado a ${patch.status}${patch.resolutionNote ? `: ${patch.resolutionNote}` : ''}.`,
              timestamp: new Date().toISOString(),
            },
          ]
          : current.messages,
    };
    snap.tickets[idx] = updated;

    if (patch.status && patch.status !== current.status) {
      appendAudit(snap, actor, {
        action: `TICKET_${patch.status}`,
        entityType: 'Ticket',
        entityId: updated.id,
        entityLabel: `${updated.id} · ${updated.bookingId}`,
        before: current.status,
        after: patch.status,
        reason: patch.resolutionNote?.trim() || `Cambio de estado a ${patch.status}`,
      });
    }

    writeSnapshot(snap);
    return updated;
  },

  async createFromBooking(
    actor: AdminUser,
    bookingId: string,
    customerName: string,
    companyName: string,
    subject: string
  ): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'escalar incidencias desde reservas');
    const clean = subject.trim();
    if (!clean) throw new Error('Describe brevemente la incidencia a escalar.');
    const snap = readSnapshot();
    const num = 27 + snap.tickets.length;
    const ticket: SupportTicket = {
      id: `TCK-0${num}`,
      subject: clean,
      category: 'Incidencia',
      customerName,
      companyName,
      bookingId,
      status: 'ESCALADO',
      priority: 'ALTA',
      assignee: actor.name,
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `tm-${Date.now()}`,
          senderRole: 'SISTEMA',
          senderName: actor.name,
          body: `Incidencia escalada desde supervisión de reserva ${bookingId}: ${clean}`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    snap.tickets = [ticket, ...snap.tickets];
    appendAudit(snap, actor, {
      action: 'ESCALAR_INCIDENCIA_RESERVA',
      entityType: 'Ticket',
      entityId: ticket.id,
      entityLabel: `${ticket.id} · ${bookingId}`,
      after: 'ESCALADO',
      reason: clean,
    });
    writeSnapshot(snap);
    return ticket;
  },

  async registerRefundDemo(actor: AdminUser, ticketId: string, reason: string): Promise<SupportTicket> {
    assertPermission(actor.role, 'tickets:manage', 'registrar solicitud de reembolso demo');
    const clean = reason.trim();
    if (!clean) throw new Error('Indica el motivo de la solicitud de reembolso demo.');
    const snap = readSnapshot();
    const idx = snap.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) throw new Error(`Ticket "${ticketId}" no encontrado.`);
    const current = snap.tickets[idx];
    const updated: SupportTicket = {
      ...current,
      refundDemo: {
        id: `RFD-${Date.now().toString().slice(-4)}`,
        requestedAt: new Date().toISOString(),
        requestedBy: actor.name,
        reason: clean,
        status: 'SIMULACION_PENDIENTE_POLITICA',
      },
      messages: [
        ...current.messages,
        {
          id: `tm-${Date.now()}`,
          senderRole: 'SISTEMA',
          senderName: actor.name,
          body: `[SIMULACIÓN] Solicitud de reembolso registrada (${clean}). No mueve dinero real; política pendiente de aprobación.`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
    snap.tickets[idx] = updated;
    appendAudit(snap, actor, {
      action: 'SOLICITUD_REEMBOLSO_DEMO',
      entityType: 'Ticket',
      entityId: updated.id,
      entityLabel: `${updated.id} · ${updated.bookingId}`,
      after: 'SIMULACION_PENDIENTE_POLITICA',
      reason: clean,
    });
    writeSnapshot(snap);
    return updated;
  },
};

export const adminReviewRepo = {
  async list(): Promise<AdminReview[]> {
    return readSnapshot().reviews;
  },

  async moderate(
    actor: AdminUser,
    reviewId: string,
    nextStatus: Extract<ReviewModerationStatus, 'PUBLICADA' | 'OCULTA'>,
    reason: string
  ): Promise<AdminReview> {
    assertPermission(actor.role, 'reviews:moderate', 'moderar reseñas');
    const clean = reason.trim();
    if (!clean) throw new Error('Debes indicar un motivo de moderación.');
    const snap = readSnapshot();
    const idx = snap.reviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) throw new Error(`Reseña "${reviewId}" no encontrada.`);
    const current = snap.reviews[idx];
    const updated: AdminReview = {
      ...current,
      status: nextStatus,
      moderationReason: clean,
    };
    snap.reviews[idx] = updated;

    const visibleCompanyReviews = snap.reviews.filter(
      (r) => r.companyId === updated.companyId && r.status !== 'OCULTA'
    );
    const compIdx = snap.companies.findIndex((c) => c.id === updated.companyId);
    if (compIdx !== -1 && visibleCompanyReviews.length > 0) {
      const avg =
        visibleCompanyReviews.reduce((sum, r) => sum + r.rating, 0) /
        visibleCompanyReviews.length;
      snap.companies[compIdx].rating = Math.round(avg * 10) / 10;
    }

    appendAudit(snap, actor, {
      action: nextStatus === 'OCULTA' ? 'OCULTAR_RESENA' : 'RESTAURAR_RESENA',
      entityType: 'Reseña',
      entityId: updated.id,
      entityLabel: `${updated.companyName} · ${updated.author}`,
      before: current.status,
      after: nextStatus,
      reason: clean,
    });

    writeSnapshot(snap);
    return updated;
  },
};

export const adminAuditRepo = {
  async list(actor: AdminUser): Promise<AuditEvent[]> {
    assertPermission(actor.role, 'audit:view', 'consultar la bitácora de auditoría');
    const all = readSnapshot().audit;
    if (actor.role === 'SOPORTE') {
      return all.filter((e) => e.entityType === 'Ticket' || e.actorRole === 'SOPORTE');
    }
    return all;
  },
};
