import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  adminAuditRepo,
  adminBookingRepo,
  adminCatalogRepo,
  adminCompanyRepo,
  adminConfigRepo,
  adminFinanceRepo,
  adminReviewRepo,
  adminTicketRepo,
  adminUserRepo,
  adminVerificationRepo,
} from '@/features/admin/services';
import { canAccessAdminRoute } from '@/features/admin/permissions';
import type { AdminUser } from '@/features/admin/types';

const superadmin: AdminUser = {
  id: 'adm-sa',
  name: 'Superadmin Test',
  email: 'sa@poppins.do',
  role: 'superadmin',
  title: 'Superadmin',
};
const operaciones: AdminUser = {
  id: 'adm-ops',
  name: 'Operaciones Test',
  email: 'ops@poppins.do',
  role: 'operaciones',
  title: 'Operaciones',
};
const soporte: AdminUser = {
  id: 'adm-sop',
  name: 'Soporte Test',
  email: 'sop@poppins.do',
  role: 'soporte',
  title: 'Soporte',
};
const finanzas: AdminUser = {
  id: 'adm-fin',
  name: 'Finanzas Test',
  email: 'fin@poppins.do',
  role: 'finanzas',
  title: 'Finanzas',
};

describe('PW-14, PW-15 & PW-16 · Backoffice Administrativo (HTTP y RBAC)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('PW-16 · Niveles oficiales (superadmin, operaciones, soporte, finanzas) controlan acceso a rutas', () => {
    expect(canAccessAdminRoute('soporte', '/admin/soporte')).toBe(true);
    expect(canAccessAdminRoute('soporte', '/admin/empresas')).toBe(false);
    expect(canAccessAdminRoute('soporte', '/admin/pagos')).toBe(false);
    expect(canAccessAdminRoute('soporte', '/admin/auditoria')).toBe(false);

    expect(canAccessAdminRoute('operaciones', '/admin/empresas')).toBe(true);
    expect(canAccessAdminRoute('operaciones', '/admin/pagos')).toBe(false);
    expect(canAccessAdminRoute('operaciones', '/admin/auditoria')).toBe(false);
    expect(canAccessAdminRoute('operaciones', '/admin/configuracion')).toBe(false);

    expect(canAccessAdminRoute('finanzas', '/admin/pagos')).toBe(true);
    expect(canAccessAdminRoute('finanzas', '/admin/empresas')).toBe(true);
    expect(canAccessAdminRoute('finanzas', '/admin/reportes')).toBe(true);
    expect(canAccessAdminRoute('finanzas', '/admin/auditoria')).toBe(false);
    expect(canAccessAdminRoute('finanzas', '/admin/configuracion')).toBe(false);

    expect(canAccessAdminRoute('superadmin', '/admin/auditoria')).toBe(true);
    expect(canAccessAdminRoute('superadmin', '/admin/configuracion')).toBe(true);
    expect(canAccessAdminRoute('superadmin', '/admin/pagos')).toBe(true);
  });

  it('PW-14 · A04 Empresas llama a /admin/empresas/{id}/certificar y /rechazar', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'emp-2', nombreComercial: 'Clean', estado: 'certificada' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await adminCompanyRepo.certify(operaciones, 'emp-2');
    expect(res.status).toBe('certificada');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/admin/empresas/emp-2/certificar');

    await expect(adminCompanyRepo.reject(operaciones, 'emp-2', '   ')).rejects.toThrow(/observaciones/);
  });

  it('PW-14 · A05 Verificaciones exige observación al rechazar y llama a /aprobar', async () => {
    await expect(
      adminVerificationRepo.resolve(operaciones, 'per-1', 'rechazada', '   ')
    ).rejects.toThrow(/observación/);

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'per-1', nombres: 'Eva', estadoVerificacion: 'aprobada' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const approved = await adminVerificationRepo.resolve(operaciones, 'per-1', 'aprobada', 'OK');
    expect(approved.status).toBe('aprobada');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/admin/verificaciones/personal/per-1/aprobar');
  });

  it('PW-14 · A06 Reservas cancela por intervención con POST /admin/reservas/{id}/cancelar e Idempotency-Key', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await adminBookingRepo.cancelByIntervention(operaciones, 'res-99', 'Fuerza mayor');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/admin/reservas/res-99/cancelar');
    expect((init.headers as Record<string, string>)['Idempotency-Key']).toBeTruthy();
  });

  it('PW-14/PW-15 · A07 Catálogo, A08 Soporte, A09 Reseñas, A10 Auditoría, A12 Config y Finanzas llaman a sus rutas HTTP', async () => {
    const payload = JSON.stringify({
      elementos: [],
      pagina: 1,
      limite: 50,
      total: 0,
      comisionPorDefecto: 15,
      itbis: 18,
      penalidadConfirmada: 15,
      penalidadEnCamino: 30,
      toleranciaPuntualidadMinutos: 15,
      slaHoras: { alta: 4, media: 12, baja: 24 },
    });
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(payload, {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await adminCatalogRepo.listCategories();
    await adminTicketRepo.assign(soporte, 'tck-1');
    await adminReviewRepo.moderate(soporte, 'rev-1', 'oculta');
    await adminFinanceRepo.listPayments(finanzas);
    await adminAuditRepo.list(superadmin);
    await adminUserRepo.list();
    const cfg = await adminConfigRepo.get(superadmin);
    expect(cfg.itbis).toBe(18);
    expect(fetchMock).toHaveBeenCalledTimes(7);
  });
});
