import { AdminPermission, AdminRole } from './types';

/**
 * Matriz de permisos administrativos alineada con docs/openapi.yaml.
 * Niveles oficiales: superadmin | operaciones | soporte | finanzas.
 */
export const ROLE_LABELS: Record<AdminRole, string> = {
  superadmin: 'Superadmin',
  operaciones: 'Operaciones',
  soporte: 'Soporte',
  finanzas: 'Finanzas',
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  superadmin: 'Acceso total: cuentas, administradores, auditoría, finanzas y configuración global.',
  operaciones: 'Certifica empresas, verifica personal, gestiona catálogo, reservas y cuentas no-admin.',
  soporte: 'Atiende tickets, modera reseñas reportadas y consulta reservas.',
  finanzas: 'Gestiona pagos, reembolsos, liquidaciones, conciliación, reportes y comisión por empresa.',
};

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  superadmin: [
    'dashboard:view',
    'users:view',
    'users:manage',
    'users:manage_admins',
    'companies:view',
    'companies:certify',
    'companies:commission',
    'verifications:review',
    'bookings:view',
    'bookings:cancel',
    'catalog:view',
    'catalog:manage',
    'tickets:manage',
    'reviews:moderate',
    'finances:manage',
    'audit:view',
    'reports:view',
    'config:manage',
  ],
  operaciones: [
    'dashboard:view',
    'users:view',
    'users:manage',
    'companies:view',
    'companies:certify',
    'verifications:review',
    'bookings:view',
    'bookings:cancel',
    'catalog:view',
    'catalog:manage',
    'tickets:manage',
    'reviews:moderate',
    'reports:view',
  ],
  soporte: [
    'dashboard:view',
    'bookings:view',
    'tickets:manage',
    'reviews:moderate',
  ],
  finanzas: [
    'dashboard:view',
    'bookings:view',
    'companies:view',
    'companies:commission',
    'finances:manage',
    'reports:view',
  ],
};

export const ROUTE_REQUIRED_PERMISSION: Record<string, AdminPermission> = {
  '/admin/dashboard': 'dashboard:view',
  '/admin/usuarios': 'users:view',
  '/admin/empresas': 'companies:view',
  '/admin/verificaciones': 'verifications:review',
  '/admin/reservas': 'bookings:view',
  '/admin/pagos': 'finances:manage',
  '/admin/servicios': 'catalog:view',
  '/admin/soporte': 'tickets:manage',
  '/admin/resenas': 'reviews:moderate',
  '/admin/auditoria': 'audit:view',
  '/admin/reportes': 'reports:view',
  '/admin/configuracion': 'config:manage',
};

export function hasPermission(role: AdminRole, permission: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAccessAdminRoute(role: AdminRole, path: string): boolean {
  const entry = Object.entries(ROUTE_REQUIRED_PERMISSION).find(([prefix]) =>
    path.startsWith(prefix)
  );
  if (!entry) return true;
  return hasPermission(role, entry[1]);
}

export function assertPermission(
  role: AdminRole,
  permission: AdminPermission,
  actionLabel: string
): void {
  if (!hasPermission(role, permission)) {
    throw new Error(
      `Acceso denegado: el nivel ${ROLE_LABELS[role]} no tiene permiso para ${actionLabel}.`
    );
  }
}

export interface PermissionMatrixRow {
  operation: string;
  soporte: string;
  operaciones: string;
  finanzas: string;
  superadmin: string;
}

export const PERMISSION_MATRIX_ROWS: PermissionMatrixRow[] = [
  { operation: 'Tickets y respuestas', soporte: 'Sí', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Moderar reseñas', soporte: 'Sí', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Consultar reservas', soporte: 'Sí', operaciones: 'Sí', finanzas: 'Sí', superadmin: 'Sí' },
  { operation: 'Cancelar reserva por intervención', soporte: 'No', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Certificar / suspender empresas', soporte: 'No', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Verificar personal', soporte: 'No', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Catálogo general (CRUD)', soporte: 'No', operaciones: 'Sí', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Reembolsos, liquidaciones y conciliación', soporte: 'No', operaciones: 'No', finanzas: 'Sí', superadmin: 'Sí' },
  { operation: 'Comisión por empresa', soporte: 'No', operaciones: 'No', finanzas: 'Sí', superadmin: 'Sí' },
  { operation: 'Gestión de administradores', soporte: 'No', operaciones: 'No', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Bitácora de auditoría', soporte: 'No', operaciones: 'No', finanzas: 'No', superadmin: 'Sí' },
  { operation: 'Configuración global', soporte: 'No', operaciones: 'No', finanzas: 'No', superadmin: 'Sí' },
];
