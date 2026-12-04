import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/prototypeAssets';
import { ToastContainer } from '@/components/ui/Toast';
import { useAdminAuthStore } from './store';
import { AdminPermission } from './types';
import {
  ROLE_LABELS,
  canAccessAdminRoute,
  hasPermission,
} from './permissions';
import { adminStorage } from './services';
import { AccessDenied } from './components/AccessDenied';
import { showToast } from '@/utils/toast';
import { isMockMode } from '@/lib/env';

interface AdminNavItem {
  code: string;
  path: string;
  label: string;
  iconKey: keyof typeof NAV_ICONS;
  title: string;
  crumb: string;
  permission: AdminPermission;
  requiredLabel: string;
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
    permission: 'dashboard:view',
    requiredLabel: 'Administradores',
  },
  {
    code: 'A03',
    path: '/admin/usuarios',
    label: 'Usuarios',
    iconKey: 'users',
    title: 'Gestión de usuarios',
    crumb: 'Administración · Hogar, responsables, personal y administradores',
    permission: 'users:view',
    requiredLabel: 'Operaciones o Superadmin',
  },
  {
    code: 'A04',
    path: '/admin/empresas',
    label: 'Empresas',
    iconKey: 'biz',
    title: 'Certificación de empresas',
    crumb: 'Administración · Expedientes, certificación y comisión',
    permission: 'companies:view',
    requiredLabel: 'Operaciones, Finanzas o Superadmin',
    badgeKey: 'companies',
  },
  {
    code: 'A05',
    path: '/admin/verificaciones',
    label: 'Verificaciones',
    iconKey: 'shield',
    title: 'Verificación de personal',
    crumb: 'Administración · Revisión de cédula y antecedentes penales',
    permission: 'verifications:review',
    requiredLabel: 'Operaciones o Superadmin',
    badgeKey: 'verifications',
  },
  {
    code: 'A06',
    path: '/admin/reservas',
    label: 'Reservas',
    iconKey: 'req',
    title: 'Supervisión de reservas',
    crumb: 'Administración · Seguimiento e intervención operativa',
    permission: 'bookings:view',
    requiredLabel: 'Administradores',
  },
  {
    code: 'FIN',
    path: '/admin/pagos',
    label: 'Pagos y Finanzas',
    iconKey: 'pay',
    title: 'Pagos y Finanzas',
    crumb: 'Finanzas · Reembolsos, liquidaciones, conciliación y comisiones',
    permission: 'finances:manage',
    requiredLabel: 'Finanzas o Superadmin',
  },
  {
    code: 'A07',
    path: '/admin/servicios',
    label: 'Servicios',
    iconKey: 'cal',
    title: 'Catálogo general',
    crumb: 'Administración · Categorías y servicios adicionales',
    permission: 'catalog:view',
    requiredLabel: 'Operaciones o Superadmin',
  },
  {
    code: 'A08',
    path: '/admin/soporte',
    label: 'Soporte',
    iconKey: 'warn',
    title: 'Soporte e incidencias',
    crumb: 'Administración · Tickets, seguimiento y resolución',
    permission: 'tickets:manage',
    requiredLabel: 'Soporte, Operaciones o Superadmin',
    badgeKey: 'tickets',
  },
  {
    code: 'A09',
    path: '/admin/resenas',
    label: 'Reseñas',
    iconKey: 'star',
    title: 'Moderación de reseñas',
    crumb: 'Administración · Comentarios reportados y reputación visible',
    permission: 'reviews:moderate',
    requiredLabel: 'Soporte, Operaciones o Superadmin',
  },
  {
    code: 'A10',
    path: '/admin/auditoria',
    label: 'Auditoría',
    iconKey: 'rep',
    title: 'Bitácora de auditoría',
    crumb: 'Administración · Registro inmutable de acciones sensibles',
    permission: 'audit:view',
    requiredLabel: 'Superadmin',
  },
  {
    code: 'A11',
    path: '/admin/reportes',
    label: 'Reportes',
    iconKey: 'chart',
    title: 'Reportes operativos',
    crumb: 'Administración · Ingresos, reservas, calificaciones y empresas',
    permission: 'reports:view',
    requiredLabel: 'Operaciones, Finanzas o Superadmin',
  },
  {
    code: 'A12',
    path: '/admin/configuracion',
    label: 'Configuración',
    iconKey: 'pay',
    title: 'Configuración general',
    crumb: 'Administración · Comisión, ITBIS, penalidades, puntualidad y SLA',
    permission: 'config:manage',
    requiredLabel: 'Superadmin',
  },
];

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { initialized, isAuthenticated, aal, user, hydrate, logout } = useAdminAuthStore();
  const [badges, setBadges] = useState({ verifications: 0, tickets: 0, companies: 0 });

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (isMockMode()) {
      const snap = adminStorage.getSnapshot();
      setBadges({
        verifications: snap.verifications.filter((v) => v.status === 'pendiente').length,
        tickets: snap.tickets.filter((t) => t.status !== 'resuelto').length,
        companies: snap.companies.filter((c) => c.status === 'pendiente').length,
      });
    }
  }, [isAuthenticated, location.pathname, location.search]);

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

  const activeMeta =
    ADMIN_NAV.find((n) => location.pathname.startsWith(n.path)) ?? ADMIN_NAV[0];
  const visibleNav = ADMIN_NAV.filter((item) => hasPermission(user.role, item.permission));
  const routeAllowed = canAccessAdminRoute(user.role, location.pathname);

  const handleReset = () => {
    if (window.confirm('¿Restablecer los datos locales de prueba?')) {
      adminStorage.resetDemo();
      showToast('Datos de prueba restablecidos.', 'success');
      window.location.reload();
    }
  };

  return (
    <div className="app-layout">
      <aside className="app-sidebar" aria-label="Navegación de administración">
        <div className="sb-brand">
          <BrandLogo variant="dark" size="md" />
        </div>
        <div className="sb-role">BACKOFFICE · {ROLE_LABELS[user.role].toUpperCase()}</div>

        <nav className="app-nav" style={{ overflowY: 'auto' }}>
          {visibleNav.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            const badgeCount = item.badgeKey ? badges[item.badgeKey] : 0;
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
                {badgeCount > 0 && <span className="n">{badgeCount}</span>}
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
          <div>
            <h1 className="ttl">{activeMeta.title}</h1>
            <div className="crumb">{activeMeta.crumb}</div>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isMockMode() && (
              <button
                className="tbtn"
                onClick={handleReset}
                title="Restaurar fixtures de prueba"
              >
                🔄 Restablecer pruebas
              </button>
            )}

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
            <AccessDenied
              role={user.role}
              sectionLabel={activeMeta.title}
              requiredRoles={activeMeta.requiredLabel}
            />
          )}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export default AdminLayout;
