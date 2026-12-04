import { describe, it, expect, beforeEach } from 'vitest';
import {
  adminAuditRepo,
  adminBookingRepo,
  adminCatalogRepo,
  adminCompanyRepo,
  adminConfigRepo,
  adminFinanceRepo,
  adminReviewRepo,
  adminStorage,
  adminTicketRepo,
  adminUserRepo,
  adminVerificationRepo,
} from '@/features/admin/services';
import { canAccessAdminRoute } from '@/features/admin/permissions';
import { ADMIN_TEST_PROFILES } from '@/features/admin/mocks';

const superadmin = ADMIN_TEST_PROFILES.find((p) => p.role === 'superadmin')!;
const operaciones = ADMIN_TEST_PROFILES.find((p) => p.role === 'operaciones')!;
const soporte = ADMIN_TEST_PROFILES.find((p) => p.role === 'soporte')!;
const finanzas = ADMIN_TEST_PROFILES.find((p) => p.role === 'finanzas')!;

describe('Backoffice Administrativo (A01–A12 + Finanzas) · Contrato OpenAPI', () => {
  beforeEach(() => {
    adminStorage.resetDemo();
  });

  it('RBAC: Niveles oficiales (superadmin, operaciones, soporte, finanzas) controlan acceso a rutas', () => {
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

  it('A04 Empresas: certifica pendiente → certificada y al rechazar permanece pendiente', async () => {
    await expect(adminCompanyRepo.certify(soporte, 'EMP-02')).rejects.toThrow(/Acceso denegado/);

    const rejected = await adminCompanyRepo.reject(operaciones, 'EMP-02', 'Falta póliza vigente');
    expect(rejected.status).toBe('pendiente');

    const certified = await adminCompanyRepo.certify(operaciones, 'EMP-02', 'Expediente completo');
    expect(certified.status).toBe('certificada');
  });

  it('A05 Verificaciones: exige observación al rechazar y usa estados en minúscula', async () => {
    await expect(
      adminVerificationRepo.resolve(operaciones, 'ID-049', 'rechazada', '   ')
    ).rejects.toThrow(/observación/);

    const approved = await adminVerificationRepo.resolve(operaciones, 'ID-049', 'aprobada', 'OK');
    expect(approved.status).toBe('aprobada');
  });

  it('A06 Reservas: cancelar por intervención requiere permiso operaciones/superadmin y motivo', async () => {
    await expect(
      adminBookingRepo.cancelByIntervention(soporte, 'POP-125', 'Sin permiso')
    ).rejects.toThrow(/Acceso denegado/);

    await expect(
      adminBookingRepo.cancelByIntervention(operaciones, 'POP-125', '')
    ).rejects.toThrow(/motivo/);

    await adminBookingRepo.cancelByIntervention(operaciones, 'POP-125', 'Fuerza mayor confirmada');
    const audit = await adminAuditRepo.list(superadmin);
    expect(audit[0].action).toBe('CANCELAR_RESERVA_INTERVENCION');
  });

  it('A07 Catálogo: operaciones puede crear/editar/eliminar categorías y servicios adicionales', async () => {
    const cat = await adminCatalogRepo.createCategory(operaciones, {
      codigo: 'postobra',
      nombre: 'Post-obra',
      descripcion: 'Limpieza tras remodelación',
      activa: true,
    });
    expect(cat.codigo).toBe('postobra');

    const addon = await adminCatalogRepo.createAddon(operaciones, {
      nombre: 'Planchado',
      descripcion: 'Planchado de ropa',
      precioSugeridoRD: 300,
      activo: true,
    });
    expect(addon.precioSugeridoRD).toBe(300);

    await adminCatalogRepo.deleteCategory(operaciones, cat.id);
    await adminCatalogRepo.deleteAddon(operaciones, addon.id);
  });

  it('A08 Soporte: estados oficiales (abierto/en_proceso/respondido/resuelto) y resolución con nota', async () => {
    const assigned = await adminTicketRepo.assign(soporte, 'TCK-025');
    expect(assigned.status).toBe('en_proceso');

    const replied = await adminTicketRepo.reply(soporte, 'TCK-025', 'Estamos revisando tu caso.');
    expect(replied.status).toBe('respondido');

    const resolved = await adminTicketRepo.resolve(soporte, 'TCK-025', 'Caso resuelto');
    expect(resolved.status).toBe('resuelto');
  });

  it('A09 Reseñas: modera entre visible y oculta según OpenAPI', async () => {
    const hidden = await adminReviewRepo.moderate(soporte, 'REV-A02', 'oculta');
    expect(hidden.status).toBe('oculta');
  });

  it('Finanzas: finanzas puede emitir reembolsos, liquidaciones, conciliación y comisión por empresa', async () => {
    await expect(adminFinanceRepo.listPayments(operaciones)).rejects.toThrow(/Acceso denegado/);

    const payments = await adminFinanceRepo.listPayments(finanzas);
    expect(payments.length).toBeGreaterThan(0);

    await adminFinanceRepo.refundPayment(finanzas, 'PAY-001', {
      montoRD: 500,
      motivo: 'Reembolso parcial por incidencia',
    });

    const rec = await adminFinanceRepo.getReconciliation(finanzas, '2026-11-12');
    expect(rec.totalPagos).toBeGreaterThan(0);

    const updatedComp = await adminCompanyRepo.updateCommission(finanzas, 'EMP-01', 12);
    expect(updatedComp.commissionRate).toBe(12);
  });

  it('A03 Usuarios, A10 Auditoría y A12 Configuración: restringidos a superadmin', async () => {
    await expect(adminAuditRepo.list(operaciones)).rejects.toThrow(/Acceso denegado/);
    await expect(adminConfigRepo.get(finanzas)).rejects.toThrow(/Acceso denegado/);

    const createdAdmin = await adminUserRepo.createAdmin(superadmin, {
      nombres: 'Nuevo',
      apellidos: 'Admin',
      correo: 'nuevo@poppins.do',
      contrasena: 'Password123!',
      nivel: 'finanzas',
    });
    expect(createdAdmin.role).toBe('administrador');
    expect(createdAdmin.adminLevel).toBe('finanzas');

    const updatedAdmin = await adminUserRepo.changeAdminLevel(superadmin, createdAdmin.id, 'operaciones');
    expect(updatedAdmin.adminLevel).toBe('operaciones');

    await adminUserRepo.deleteAccount(superadmin, updatedAdmin);

    const updatedConfig = await adminConfigRepo.update(superadmin, {
      comisionPorDefecto: 15,
      itbis: 18,
      penalidadConfirmada: 15,
      penalidadEnCamino: 30,
      toleranciaPuntualidadMinutos: 20,
      slaHoras: { alta: 4, media: 12, baja: 24 },
    });
    expect(updatedConfig.toleranciaPuntualidadMinutos).toBe(20);
  });
});
