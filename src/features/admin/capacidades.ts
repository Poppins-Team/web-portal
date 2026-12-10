/**
 * Permisos del backoffice (ORDEN-ALAN-WEB-4, X1 · DEC-09). La única fuente es `capacidades` de
 * `GET /yo`: aquí no hay ninguna lista de capacidades por nivel. Este archivo solo dice qué capacidad
 * pide cada pantalla o acción y cómo se nombra cada nivel para la persona.
 */
import { useAdminAuthStore } from './store';
import type { AdminUser } from './types';
export { NIVEL_ETIQUETA } from './niveles';

/** Nombres que usa el backend (`ADMIN_CAPABILITIES`). Una capacidad desconocida simplemente no habilita nada. */
export type Capacidad =
  | 'manage_admins'
  | 'certify_companies'
  | 'view_verification_documents'
  | 'manage_accounts'
  | 'view_companies'
  | 'manage_bookings'
  | 'view_accounts'
  | 'support_operations'
  | 'view_payments'
  | 'finance_operations'
  | 'manage_catalog'
  | 'view_reports'
  | 'view_audit_log'
  | 'view_bookings'
  | 'view_settings'
  | 'edit_settings'
  // ORDEN-CC-BACKEND-3 (backend 665f222): gestión total, siempre con motivo.
  | 'manage_households'
  | 'manage_companies'
  | 'manage_staff'
  | 'manage_sectors'
  | 'send_notifications'
  | 'finance_adjustments';

/** Texto para la persona de cada capacidad que devuelve la API (pantalla de configuración). */
export const CAPACIDAD_ETIQUETA: Record<Capacidad, string> = {
  manage_admins: 'Crear administradores y cambiar su nivel',
  certify_companies: 'Certificar empresas y verificar personal',
  view_verification_documents: 'Ver los documentos de verificación',
  manage_accounts: 'Suspender, reactivar y eliminar cuentas',
  view_companies: 'Consultar empresas',
  manage_bookings: 'Cancelar reservas por intervención',
  view_accounts: 'Consultar cuentas',
  support_operations: 'Atender tickets, reseñas e incidencias',
  view_payments: 'Consultar pagos',
  finance_operations: 'Reembolsos, liquidaciones, conciliación y comisiones',
  manage_catalog: 'Administrar el catálogo',
  view_reports: 'Consultar reportes',
  view_audit_log: 'Consultar la bitácora',
  view_bookings: 'Consultar reservas',
  view_settings: 'Consultar la configuración',
  edit_settings: 'Cambiar la configuración',
  manage_households: 'Dar de alta y corregir hogares',
  manage_companies: 'Dar de alta y corregir empresas y responsables',
  manage_staff: 'Dar de alta y corregir al personal',
  manage_sectors: 'Administrar los sectores',
  send_notifications: 'Enviar avisos',
  finance_adjustments: 'Cargos y abonos a empresas',
};

/** Capacidad que pide cada sección del backoffice para mostrarse (la misma que exige su `GET`). */
export const CAPACIDAD_DE_SECCION: Record<string, Capacidad | null> = {
  '/admin/dashboard': null,
  '/admin/usuarios': 'view_accounts',
  '/admin/empresas': 'view_companies',
  '/admin/verificaciones': 'certify_companies',
  '/admin/reservas': 'view_bookings',
  '/admin/pagos': 'view_payments',
  '/admin/servicios': 'manage_catalog',
  '/admin/soporte': 'support_operations',
  '/admin/resenas': 'support_operations',
  '/admin/auditoria': 'view_audit_log',
  '/admin/reportes': 'view_reports',
  '/admin/configuracion': 'view_settings',
  // X3: avisos y cuenta propios, para todos los niveles.
  '/admin/avisos': null,
  '/admin/cuenta': null,
};

export function tieneCapacidad(user: Pick<AdminUser, 'capacidades'> | null | undefined, capacidad: Capacidad | null): boolean {
  if (capacidad === null) return Boolean(user);
  return Boolean(user?.capacidades.includes(capacidad));
}

/** ¿El administrador puede entrar a esta ruta? Rutas sin sección conocida quedan abiertas (p. ej. el 404). */
export function puedeEntrar(user: Pick<AdminUser, 'capacidades'> | null | undefined, ruta: string): boolean {
  const seccion = Object.keys(CAPACIDAD_DE_SECCION).find((prefijo) => ruta.startsWith(prefijo));
  return seccion === undefined ? true : tieneCapacidad(user, CAPACIDAD_DE_SECCION[seccion]);
}

/** Hook para las pantallas: `const puede = usePuede(); puede('manage_bookings')`. */
export function usePuede(): (capacidad: Capacidad) => boolean {
  const user = useAdminAuthStore((s) => s.user);
  return (capacidad) => tieneCapacidad(user, capacidad);
}
