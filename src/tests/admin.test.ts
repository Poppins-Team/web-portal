import { describe, it, expect, beforeEach } from 'vitest';
import {
  adminAuditRepo,
  adminCatalogRepo,
  adminCompanyRepo,
  adminReviewRepo,
  adminStorage,
  adminTicketRepo,
  adminUserRepo,
  adminVerificationRepo,
} from '@/features/admin/services';
import { canAccessAdminRoute } from '@/features/admin/permissions';
import { ADMIN_DEMO_PROFILES } from '@/features/admin/mocks';

const soporte = ADMIN_DEMO_PROFILES.find((p) => p.role === 'SOPORTE')!;
const supervisor = ADMIN_DEMO_PROFILES.find((p) => p.role === 'SUPERVISOR')!;
const superadmin = ADMIN_DEMO_PROFILES.find((p) => p.role === 'SUPERADMIN')!;

describe('Backoffice Administrativo (A01–A12) · Matriz de aceptación T01–T10', () => {
  beforeEach(() => {
    adminStorage.resetDemo();
  });

  it('T01: SOPORTE no tiene acceso a /admin/empresas y no puede certificar', async () => {
    expect(canAccessAdminRoute('SOPORTE', '/admin/empresas')).toBe(false);
    await expect(
      adminCompanyRepo.transitionCertification(soporte, 'EMP-02', 'CERTIFICADA', 'Intento sin permiso')
    ).rejects.toThrow(/Acceso denegado/);
  });

  it('T02: SUPERVISOR certifica empresa EN_REVISION con motivo y registra evento en auditoría', async () => {
    const updated = await adminCompanyRepo.transitionCertification(
      supervisor,
      'EMP-02',
      'CERTIFICADA',
      'Expediente completo validado en demo.'
    );
    expect(updated.status).toBe('CERTIFICADA');

    const audit = await adminAuditRepo.list(supervisor);
    expect(audit[0].action).toBe('CERTIFICAR_EMPRESA');
    expect(audit[0].entityId).toBe('EMP-02');
    expect(audit[0].before).toBe('EN_REVISION');
    expect(audit[0].after).toBe('CERTIFICADA');
  });

  it('T03: SUPERVISOR no puede rechazar verificación de personal sin observación', async () => {
    await expect(
      adminVerificationRepo.resolve(supervisor, 'ID-049', 'RECHAZADA', '   ')
    ).rejects.toThrow(/observación/);
  });

  it('T05: Empresa suspendida no figura como elegible en el catálogo', async () => {
    const catalog = await adminCatalogRepo.list();
    const suspendedOffer = catalog.find((o) => o.companyId === 'EMP-05');
    expect(suspendedOffer).toBeDefined();
    expect(suspendedOffer?.companyStatus).toBe('SUSPENDIDA');
    expect(suspendedOffer?.eligible).toBe(false);
  });

  it('T07: SUPERVISOR oculta reseña REPORTADA, conserva comentario y registra auditoría', async () => {
    const hidden = await adminReviewRepo.moderate(
      supervisor,
      'REV-A02',
      'OCULTA',
      'Comentario en revisión por reporte.'
    );
    expect(hidden.status).toBe('OCULTA');
    expect(hidden.comment.length).toBeGreaterThan(0);

    const audit = await adminAuditRepo.list(supervisor);
    expect(audit[0].action).toBe('OCULTAR_RESENA');
    expect(audit[0].entityId).toBe('REV-A02');
  });

  it('T08 & T09: SOPORTE escala ticket, responde y registra solicitud de reembolso demo', async () => {
    const replied = await adminTicketRepo.reply(soporte, 'TCK-025', 'Revisando solicitud de cancelación.');
    expect(replied.status).toBe('EN_ATENCION');

    const escalated = await adminTicketRepo.updateTicket(soporte, 'TCK-025', { status: 'ESCALADO' });
    expect(escalated.status).toBe('ESCALADO');

    const withRefund = await adminTicketRepo.registerRefundDemo(
      soporte,
      'TCK-025',
      'Cancelación anticipada dentro de prueba demo'
    );
    expect(withRefund.refundDemo?.status).toBe('SIMULACION_PENDIENTE_POLITICA');
  });

  it('A03 & A12: Solo SUPERADMIN puede suspender usuarios y acceder a /admin/configuracion', async () => {
    expect(canAccessAdminRoute('SOPORTE', '/admin/configuracion')).toBe(false);
    expect(canAccessAdminRoute('SUPERVISOR', '/admin/configuracion')).toBe(false);
    expect(canAccessAdminRoute('SUPERADMIN', '/admin/configuracion')).toBe(true);

    await expect(
      adminUserRepo.changeStatus(supervisor, 'USR-01', 'SUSPENDIDA', 'Motivo demo')
    ).rejects.toThrow(/Acceso denegado/);

    const suspended = await adminUserRepo.changeStatus(
      superadmin,
      'USR-01',
      'SUSPENDIDA',
      'Suspensión administrativa demo'
    );
    expect(suspended.status).toBe('SUSPENDIDA');
  });

  it('T10: Restablecer escenario restaura fixtures originales', async () => {
    await adminCompanyRepo.transitionCertification(supervisor, 'EMP-02', 'CERTIFICADA', 'Demo');
    adminStorage.resetDemo();
    const companies = await adminCompanyRepo.list();
    expect(companies.find((c) => c.id === 'EMP-02')?.status).toBe('EN_REVISION');
  });

  it('Empresa: puede ver y responder sus propios tickets y solicitar registro en PENDIENTE', async () => {
    const companyTickets = await adminTicketRepo.listByCompany('Hogar Claro (demo)');
    expect(companyTickets.length).toBeGreaterThan(0);

    const replied = await adminTicketRepo.replyAsCompany(
      'Hogar Claro (demo)',
      'TCK-025',
      'Confirmamos la cancelación anticipada desde la empresa.'
    );
    expect(replied.status).toBe('EN_ATENCION');
    expect(replied.messages[replied.messages.length - 1].senderRole).toBe('EMPRESA');

    await expect(
      adminTicketRepo.replyAsCompany('Otra Empresa', 'TCK-025', 'Intento ajeno')
    ).rejects.toThrow(/otra empresa/);

    const reg = await adminCompanyRepo.registerApplication({
      name: 'Limpieza Total RD',
      rnc: '000-99999-1',
      zone: 'Distrito Nacional',
      email: 'hola@limpiezatotal.do',
    });
    expect(reg.status).toBe('PENDIENTE');
  });
});
