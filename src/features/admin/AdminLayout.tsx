import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/iconos';
import { ToastContainer } from '@/components/ui/Toast';
import { useAdminAuthStore } from './store';
import { CAPACIDAD_DE_SECCION, NIVEL_ETIQUETA, puedeEntrar, tieneCapacidad } from './capacidades';
import { AccessDenied } from './components/AccessDenied';
import { entorno } from '@/config/entorno';
import { NotConfiguredScreen } from '@/components/layout/NotConfiguredScreen';
import { BotonMenu, FondoMenu } from '@/components/layout/BotonMenu';
import { useMenuMovil } from '@/hooks/useMenuMovil';
import { Campana } from '@/features/cuenta-portal/Campana';
import { AceptarPolitica } from '@/features/cuenta-portal/AceptarPolitica';
import { debeAceptarPolitica } from '@/features/cuenta-portal/servicios';

interface AdminNavItem {
  code: string;
  path: string;
  label: string;
  iconKey: keyof typeof NAV_ICONS;
  title: string;
  crumb: string;
  badgeKey?: 'verifications' | 'tickets' | 'companies';
}

const ADMIN_NAV: AdminNavItem[] = [
  {
    code: 'A02',
    path: '/admin/dashboard',
    label: 'Dashboard',
    iconKey: 'dash',
    title: 'Dashboard global',
    crumb: 'Administración · Panorama operativo de la plataforma',
  },
  {
    code: 'A03',
    path: '/admin/usuarios',
    label: 'Usuarios',
    iconKey: 'users',
    title: 'Gestión de usuarios',
    crumb: 'Administración · Hogar, responsables, personal y administradores',
  },
  {
    code: 'A04',
    path: '/admin/empresas',
    label: 'Empresas',
    iconKey: 'biz',
    title: 'Certificación de empresas',
    crumb: 'Administración · Expedientes, certificación y comisión',
    badgeKey: 'companies',
  },
  {
    code: 'A05',
    path: '/admin/verificaciones',
    label: 'Verificaciones',
    iconKey: 'shield',
    title: 'Verificación de personal',
    crumb: 'Administración · Revisión de cédula y antecedentes penales',
    badgeKey: 'verifications',
  },
  {
    code: 'A06',
    path: '/admin/reservas',
    label: 'Reservas',
    iconKey: 'req',
    title: 'Supervisión de reservas',
    crumb: 'Administración · Seguimiento e intervención operativa',
  },
  {
    code: 'FIN',
    path: '/admin/pagos',
    label: 'Pagos y Finanzas',
    iconKey: 'pay',
    title: 'Pagos y Finanzas',
    crumb: 'Finanzas · Reembolsos, liquidaciones, conciliación y comisiones',
  },
  {
    code: 'A07',
    path: '/admin/servicios',
    label: 'Servicios',
    iconKey: 'cal',
    title: 'Catálogo general',
    crumb: 'Administración · Categorías y servicios adicionales',
  },
  {
    code: 'A08',
    path: '/admin/soporte',
    label: 'Soporte',
    iconKey: 'warn',
    title: 'Soporte e incidencias',
    crumb: 'Administración · Tickets, seguimiento y resolución',
    badgeKey: 'tickets',
  },
  {
    code: 'A09',
    path: '/admin/resenas',
    label: 'Reseñas',
    iconKey: 'star',
    title: 'Moderación de reseñas',
    crumb: 'Administración · Comentarios reportados y reputación visible',
  },
  {
    code: 'A10',
    path: '/admin/auditoria',
    label: 'Auditoría',
    iconKey: 'rep',
    title: 'Bitácora de auditoría',
    crumb: 'Administración · Registro inmutable de acciones sensibles',
  },
  {
    code: 'A11',
    path: '/admin/reportes',
    label: 'Reportes',
    iconKey: 'chart',
    title: 'Reportes operativos',
    crumb: 'Administración · Ingresos, reservas, calificaciones y empresas',
  },
  {
    code: 'A12',
    path: '/admin/configuracion',
    label: 'Configuración',
    iconKey: 'pay',
    title: 'Configuración general',
    crumb: 'Administración · Comisión, ITBIS, penalidades, puntualidad y SLA',
  },
];

/** Pantallas propias de la cuenta (X3): no están en el menú; se abren desde el encabezado. */
const META_CUENTA: Record<string, { title: string; crumb: string }> = {
  '/admin/avisos': { title: 'Avisos', crumb: 'Tu cuenta · Avisos de la plataforma' },
  '/admin/cuenta': { title: 'Mi cuenta', crumb: 'Tu cuenta · Datos, acceso y sesiones' },
};

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const menu = useMenuMovil();
  const { initialized, isAuthenticated, aal, user, hydrate, logout, aplicarYo } = useAdminAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!entorno.portalConfigurado) {
    return (
      <NotConfiguredScreen
        missing={entorno.faltantesPortal}
        invalid={entorno.invalidasPortal}
      />
    );
  }

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-sm text-[#4F000B]">
        Verificando sesión administrativa…
      </div>
    );
  }

  if (!isAuthenticated || !user || aal !== 'aal2') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (debeAceptarPolitica(user)) {
    return (
      <AceptarPolitica
        vigente={user.versionPoliticaVigente ?? ''}
        aceptada={user.versionPoliticaAceptada ?? ''}
        alAceptar={aplicarYo}
        alSalir={async () => {
          await logout();
          navigate('/admin/login', { replace: true });
        }}
      />
    );
  }

  const activeMeta =
    META_CUENTA[location.pathname] ?? ADMIN_NAV.find((n) => location.pathname.startsWith(n.path)) ?? ADMIN_NAV[0];
  // X1 (DEC-09): menú y rutas según las capacidades de GET /yo; una ruta sin capacidad no monta la
  // pantalla, así que no llega a llamar a la API.
  const visibleNav = ADMIN_NAV.filter((item) => tieneCapacidad(user, CAPACIDAD_DE_SECCION[item.path] ?? null));
  const routeAllowed = puedeEntrar(user, location.pathname);

  return (
    <div className="app-layout">
      <FondoMenu abierto={menu.abierto} onCerrar={menu.cerrar} />
      <aside id="menu-admin" className={`app-sidebar${menu.abierto ? ' open' : ''}`} aria-label="Navegación de administración">
        <div className="sb-brand">
          <BrandLogo variant="dark" size="md" />
        </div>
        <div className="sb-role">BACKOFFICE · {NIVEL_ETIQUETA[user.role].toUpperCase()}</div>

        <nav className="app-nav" style={{ overflowY: 'auto' }}>
          {visibleNav.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <div
                key={item.path}
                className={`navitem ${isActive ? 'on' : ''}`}
                onClick={() => navigate(item.path)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(item.path);
                  }
                }}
              >
                <svg viewBox="0 0 24 24">
                  <path d={NAV_ICONS[item.iconKey]} />
                </svg>
                <span>{item.label}</span>
              </div>
            );
          })}
        </nav>

        <div className="sb-user">
          <div className="av">{user.name.charAt(0).toUpperCase()}</div>
          <div style={{ minWidth: 0 }}>
            <div className="nm truncate">{user.name}</div>
            <div className="rl truncate">{user.title}</div>
          </div>
        </div>

        <div className="sb-foot">
          Poppins · Higiene Asistida
          <br />
          ITSOLUCLICK · Santo Domingo
        </div>
      </aside>

      <div className="app-main">
        <header className="appbar">
          <BotonMenu abierto={menu.abierto} controla="menu-admin" onAlternar={menu.alternar} />
          <div>
            <h1 className="ttl">{activeMeta.title}</h1>
            <div className="crumb">{activeMeta.crumb}</div>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Campana bandeja="/admin/avisos" />
            <button className="tbtn" onClick={() => navigate('/admin/cuenta')}>
              Mi cuenta
            </button>
            <button
              className="tbtn dg"
              onClick={async () => {
                await logout();
                navigate('/admin/login', { replace: true });
              }}
            >
              Cerrar sesión
            </button>
          </div>
        </header>

        <main className="content">
          {routeAllowed ? (
            <Outlet />
          ) : (
            <AccessDenied role={user.role} sectionLabel={activeMeta.title} />
          )}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export default AdminLayout;
