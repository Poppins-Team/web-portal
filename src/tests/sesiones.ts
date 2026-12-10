/**
 * Solo para pruebas: sesiones simuladas. Las capacidades de cada nivel son la respuesta simulada de
 * `GET /yo` (copiadas de `ADMIN_CAPABILITIES` del backend en 665f222); el portal no tiene esta tabla.
 */
import { mapYoToAdminUser, useAdminAuthStore } from '@/features/admin/store';
import type { AdminRole } from '@/features/admin/types';
import { ejemplo, uuid } from './contrato';

export const CAPACIDADES_SIMULADAS: Record<AdminRole, string[]> = {
  superadmin: [
    'manage_admins', 'certify_companies', 'view_verification_documents', 'manage_accounts', 'view_companies',
    'manage_bookings', 'view_accounts', 'support_operations', 'view_payments', 'finance_operations',
    'manage_catalog', 'view_reports', 'view_audit_log', 'view_bookings', 'view_settings', 'edit_settings',
    'manage_households', 'manage_companies', 'manage_staff', 'manage_sectors', 'send_notifications', 'finance_adjustments',
  ],
  operaciones: [
    'certify_companies', 'view_verification_documents', 'manage_accounts', 'view_companies', 'manage_bookings',
    'view_accounts', 'support_operations', 'view_payments', 'manage_catalog', 'view_reports', 'view_bookings',
    'view_settings', 'manage_households', 'manage_companies', 'manage_staff', 'manage_sectors', 'send_notifications',
  ],
  soporte: [
    'view_companies', 'view_accounts', 'support_operations', 'view_payments', 'view_reports', 'view_bookings', 'view_settings',
    'send_notifications',
  ],
  finanzas: [
    'view_companies', 'view_payments', 'finance_operations', 'view_reports', 'view_bookings', 'view_settings',
    'finance_adjustments',
  ],
};

/** Respuesta de `GET /yo` de un administrador del nivel indicado, validable contra el contrato. */
export function yoAdmin(nivel: AdminRole) {
  return ejemplo('GET', '/yo', {
    rol: 'administrador',
    idPerfil: uuid(90),
    nombres: 'Ana',
    apellidos: 'Pérez',
    correo: 'ana@poppins.do',
    estadoCuenta: 'activa',
    nivel,
    capacidades: CAPACIDADES_SIMULADAS[nivel],
  });
}

/** Deja al backoffice con la sesión de ese nivel, tal como la arma el portal a partir de `GET /yo`. */
export function sesionAdmin(nivel: AdminRole) {
  useAdminAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    aal: 'aal2',
    user: mapYoToAdminUser(yoAdmin(nivel) as never),
  });
}
