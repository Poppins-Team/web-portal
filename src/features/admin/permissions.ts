import { AdminPermission, AdminRole } from './types';

/**
 * Matriz de permisos administrativos (RBAC de demostración).
 * La autorización efectiva corresponderá al backend en producción; aquí se aplica
 * tanto en rutas/controles de UI como en los repositorios mock.
 */
export const ROLE_LABELS: Record<AdminRole, string> = {
  SOPORTE: 'Soporte',
  SUPERVISOR: 'Supervisor',
  SUPERADMIN: 'Superadmin',
};

export const ROLE_DESCRIPTIONS: Record<AdminRole, string> = {
  SOPORTE: 'Atiende tickets, consulta reservas y revisa trazabilidad limitada.',
  SUPERVISOR: 'Certifica empresas, verifica personal, modera reseñas y consulta reportes.',
  SUPERADMIN: 'Acceso completo a gobierno de cuentas, auditoría y configuración global.',
};

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  SOPORTE: [
    'dashboard:view',
    'tickets:manage',
    'bookings:view',
    'audit:view',
  ],
  SUPERVISOR: [
    'dashboard:view',
    'tickets:manage',
    'bookings:view',
    'companies:view',
    'companies:certify',
    'verifications:review',
    'reviews:moderate',
    'users:view',
    'catalog:view',
    'audit:view',
    'audit:view_all',
    'reports:view',
  ],
  SUPERADMIN: [
    'dashboard:view',
    'tickets:manage',
    'bookings:view',
    'companies:view',
    'companies:certify',
    'verifications:review',
    'reviews:moderate',
    'users:view',
    'users:suspend',
    'catalog:view',
    'catalog:config',
    'audit:view',
    'audit:view_all',
    'reports:view',
    'config:manage',
  ],
};

export const ROUTE_REQUIRED_PERMISSION: Record<string, AdminPermission> = {
  '/admin/dashboard': 'dashboard:view',
  '/admin/usuarios': 'users:view',
  '/admin/empresas': 'companies:certify',
  '/admin/verificaciones': 'verifications:review',
  '/admin/reservas': 'bookings:view',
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

export function assertPermission(role: AdminRole, permission: AdminPermission, actionLabel: string): void {
  if (!hasPermission(role, permission)) {
    throw new Error(
      `Acceso denegado: el rol ${ROLE_LABELS[role]} no tiene permiso para ${actionLabel}.`
    );
  }
}

export interface PermissionMatrixRow {
  operation: string;
  soporte: string;
  supervisor: string;
  superadmin: string;
}

export const PERMISSION_MATRIX_ROWS: PermissionMatrixRow[] = [
  { operation: 'Tickets y respuestas', soporte: 'Sí', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Consultar reservas', soporte: 'Sí', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Certificar empresas', soporte: 'No', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Verificar personal', soporte: 'No', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Moderar reseñas', soporte: 'No', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Suspender cuentas', soporte: 'No', supervisor: 'Solo consulta', superadmin: 'Sí' },
  { operation: 'Configuración global', soporte: 'No', supervisor: 'No', superadmin: 'Sí' },
  { operation: 'Consultar auditoría', soporte: 'Limitado', supervisor: 'Sí', superadmin: 'Sí' },
  { operation: 'Leer secretos de pago', soporte: 'Nunca', supervisor: 'Nunca', superadmin: 'Nunca' },
];
