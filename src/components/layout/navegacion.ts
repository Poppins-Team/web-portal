import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Calendar,
  Briefcase,
  Users,
  UserCog,
  Star,
  Settings,
  ClipboardList,
  CreditCard,
  ChartColumn,
  LifeBuoy,
  Building2,
  ShieldCheck,
  CalendarDays,
  Wallet,
  Sparkles,
  ScrollText,
} from 'lucide-react';

export interface ItemMenu {
  clave: string;
  etiqueta: string;
  icono: LucideIcon;
  ruta: string;
  grupo: string;
}

// Grupos de menú
const GRUPOS_EMPRESA = {
  operacion: 'Operación',
  equipo: 'Equipo',
  negocio: 'Negocio',
  cuenta: 'Cuenta',
} as const;

const GRUPOS_ADMIN = {
  general: 'General',
  operacion: 'Operación',
  calidad: 'Calidad',
  sistema: 'Sistema',
} as const;

// Menú de la empresa
export const MENU_EMPRESA: ItemMenu[] = [
  { clave: 'dashboard', etiqueta: 'Dashboard', icono: LayoutDashboard, ruta: '/empresa/dashboard', grupo: GRUPOS_EMPRESA.operacion },
  { clave: 'reservas', etiqueta: 'Reservas', icono: ClipboardList, ruta: '/empresa/reservas', grupo: GRUPOS_EMPRESA.operacion },
  { clave: 'agenda', etiqueta: 'Agenda', icono: Calendar, ruta: '/empresa/agenda', grupo: GRUPOS_EMPRESA.operacion },
  { clave: 'servicios', etiqueta: 'Servicios', icono: Briefcase, ruta: '/empresa/servicios', grupo: GRUPOS_EMPRESA.operacion },
  { clave: 'personal', etiqueta: 'Personal', icono: Users, ruta: '/empresa/personal', grupo: GRUPOS_EMPRESA.equipo },
  { clave: 'usuarios', etiqueta: 'Usuarios del portal', icono: UserCog, ruta: '/empresa/usuarios', grupo: GRUPOS_EMPRESA.equipo },
  { clave: 'ingresos', etiqueta: 'Pagos e ingresos', icono: CreditCard, ruta: '/empresa/ingresos', grupo: GRUPOS_EMPRESA.negocio },
  { clave: 'metricas', etiqueta: 'Métricas', icono: ChartColumn, ruta: '/empresa/metricas', grupo: GRUPOS_EMPRESA.negocio },
  { clave: 'resenas', etiqueta: 'Reseñas', icono: Star, ruta: '/empresa/resenas', grupo: GRUPOS_EMPRESA.negocio },
  { clave: 'tickets', etiqueta: 'Tickets', icono: LifeBuoy, ruta: '/empresa/tickets', grupo: GRUPOS_EMPRESA.negocio },
  { clave: 'configuracion', etiqueta: 'Configuración', icono: Settings, ruta: '/empresa/configuracion', grupo: GRUPOS_EMPRESA.cuenta },
];

// Menú del administrador
export const MENU_ADMIN: ItemMenu[] = [
  { clave: 'dashboard', etiqueta: 'Dashboard', icono: LayoutDashboard, ruta: '/admin/dashboard', grupo: GRUPOS_ADMIN.general },
  { clave: 'usuarios', etiqueta: 'Usuarios', icono: Users, ruta: '/admin/usuarios', grupo: GRUPOS_ADMIN.general },
  { clave: 'empresas', etiqueta: 'Empresas', icono: Building2, ruta: '/admin/empresas', grupo: GRUPOS_ADMIN.general },
  { clave: 'verificaciones', etiqueta: 'Verificaciones', icono: ShieldCheck, ruta: '/admin/verificaciones', grupo: GRUPOS_ADMIN.general },
  { clave: 'reservas', etiqueta: 'Reservas', icono: CalendarDays, ruta: '/admin/reservas', grupo: GRUPOS_ADMIN.operacion },
  { clave: 'pagos', etiqueta: 'Pagos y finanzas', icono: Wallet, ruta: '/admin/pagos', grupo: GRUPOS_ADMIN.operacion },
  { clave: 'servicios', etiqueta: 'Servicios', icono: Sparkles, ruta: '/admin/servicios', grupo: GRUPOS_ADMIN.operacion },
  { clave: 'soporte', etiqueta: 'Soporte', icono: LifeBuoy, ruta: '/admin/soporte', grupo: GRUPOS_ADMIN.operacion },
  { clave: 'resenas', etiqueta: 'Reseñas', icono: Star, ruta: '/admin/resenas', grupo: GRUPOS_ADMIN.calidad },
  { clave: 'auditoria', etiqueta: 'Auditoría', icono: ScrollText, ruta: '/admin/auditoria', grupo: GRUPOS_ADMIN.calidad },
  { clave: 'reportes', etiqueta: 'Reportes', icono: ChartColumn, ruta: '/admin/reportes', grupo: GRUPOS_ADMIN.calidad },
  { clave: 'configuracion', etiqueta: 'Configuración', icono: Settings, ruta: '/admin/configuracion', grupo: GRUPOS_ADMIN.sistema },
];

export interface Miga {
  etiqueta: string;
  ruta?: string;
}

/**
 * Genera la lista de migas (rutas de navegación) para un menú dado.
 * La primera miga siempre es 'Inicio' con ruta al dashboard del rol.
 */
export function migasDe(
  menu: ItemMenu[],
  rol: 'empresa' | 'admin',
  pathname: string
): Miga[] {
  const dashboardRuta = `/${rol}/dashboard`;
  const nombreRol = rol === 'empresa' ? 'Empresa' : 'Administración';

  // Caso: avisos o cuenta
  if (pathname === `/${rol}/avisos`) {
    return [{ etiqueta: 'Inicio', ruta: dashboardRuta }, { etiqueta: 'Avisos' }];
  }
  if (pathname === `/${rol}/cuenta`) {
    return [{ etiqueta: 'Inicio', ruta: dashboardRuta }, { etiqueta: 'Mi cuenta' }];
  }

  // Buscar si el pathname coincide exactamente con una ruta del menú
  const itemExacto = menu.find((it) => it.ruta === pathname);
  if (itemExacto) {
    return [
      { etiqueta: 'Inicio', ruta: dashboardRuta },
      { etiqueta: itemExacto.etiqueta },
    ];
  }

  // Buscar si el pathname empieza con una ruta del menú (detalle)
  const itemConDetalle = menu.find((it) => pathname.startsWith(it.ruta + '/'));
  if (itemConDetalle) {
    return [
      { etiqueta: 'Inicio', ruta: dashboardRuta },
      { etiqueta: itemConDetalle.etiqueta, ruta: itemConDetalle.ruta },
      { etiqueta: 'Detalle' },
    ];
  }

  // Excepciones heredadas
  if (rol === 'empresa') {
    if (pathname.startsWith('/empresa/solicitudes')) {
      // /empresa/solicitudes cuenta como Reservas
      return [
        { etiqueta: 'Inicio', ruta: dashboardRuta },
        { etiqueta: 'Reservas' },
      ];
    }
    if (pathname.startsWith('/empresa/soporte')) {
      // /empresa/soporte cuenta como Tickets
      return [
        { etiqueta: 'Inicio', ruta: dashboardRuta },
        { etiqueta: 'Tickets' },
      ];
    }
  }

  // Caso por defecto
  return [
    { etiqueta: 'Inicio', ruta: dashboardRuta },
    { etiqueta: nombreRol },
  ];
}

/**
 * Determina si un ítem del menú está activo según el pathname actual.
 * Un ítem está activo si:
 * - El pathname es exactamente igual a la ruta del ítem, o
 * - El pathname empieza con la ruta del ítem + '/' (detalle)
 */
export function itemActivo(item: ItemMenu, pathname: string): boolean {
  return pathname === item.ruta || pathname.startsWith(item.ruta + '/');
}