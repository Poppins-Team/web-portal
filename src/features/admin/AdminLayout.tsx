import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/prototypeAssets';
import { ToastContainer } from '@/components/ui/Toast';
import { useAdminAuthStore } from './store';
import { AdminPermission, AdminRole } from './types';
import {
  ROLE_LABELS,
  canAccessAdminRoute,
  hasPermission,
} from './permissions';
import { adminStorage } from './services';
import { AccessDenied } from './components/AccessDenied';
import { showToast } from '@/utils/toast';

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

export const ADMIN_NAV: AdminNavItem[] = [
  {
    code: 'A02',
    path: '/admin/dashboard',
    label: 'Dashboard',
    iconKey: 'dash',
    title: 'Dashboard global',
    crumb: 'Administración · Panorama operativo de la plataforma (demo)',
    permission: 'dashboard:view',
    requiredLabel: 'Soporte, Supervisor o Superadmin',
  },
  {
    code: 'A03',
    path: '/admin/usuarios',
    label: 'Usuarios',
    iconKey: 'users',
    title: 'Gestión de usuarios',
    crumb: 'Administración · Cuentas de hogar y empresa',
    permission: 'users:view',
    requiredLabel: 'Supervisor (consulta) o Superadmin',
  },
  {
    code: 'A04',
    path: '/admin/empresas',
    label: 'Empresas',
    iconKey: 'biz',
    title: 'Certificación de empresas',
    crumb: 'Administración · Validación de expedientes y elegibilidad',
    permission: 'companies:certify',
    requiredLabel: 'Supervisor o Superadmin',
    badgeKey: 'companies',
  },
  {
    code: 'A05',
    path: '/admin/verificaciones',
    label: 'Verificaciones',
    iconKey: 'shield',
    title: 'Verificación de personal',
    crumb: 'Administración · Revisión de documentos ficticios (RF-01)',
    permission: 'verifications:review',
    requiredLabel: 'Supervisor o Superadmin',
    badgeKey: 'verifications',
  },
  {
    code: 'A06',
    path: '/admin/reservas',
    label: 'Reservas',
    iconKey: 'req',
    title: 'Supervisión de reservas',
    crumb: 'Administración · Seguimiento de servicios y pagos sin alterar cobros',
    permission: 'bookings:view',
    requiredLabel: 'Soporte, Supervisor o Superadmin',
  },
  {
    code: 'A07',
    path: '/admin/servicios',
    label: 'Servicios',
    iconKey: 'cal',
    title: 'Supervisión del catálogo',
    crumb: 'Administración · Ofertas activas por empresa y categoría MVP',
    permission: 'catalog:view',
    requiredLabel: 'Supervisor o Superadmin',
  },
  {
    code: 'A08',
    path: '/admin/soporte',
    label: 'Soporte',
    iconKey: 'warn',
    title: 'Soporte e incidencias',
    crumb: 'Administración · Tickets, reclamos, escalamiento y reembolsos demo',
    permission: 'tickets:manage',
    requiredLabel: 'Soporte, Supervisor o Superadmin',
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
    requiredLabel: 'Supervisor o Superadmin',
  },
  {
    code: 'A10',
    path: '/admin/auditoria',
    label: 'Auditoría',
    iconKey: 'rep',
    title: 'Bitácora de auditoría',
    crumb: 'Administración · Registro inmutable de acciones sensibles',
    permission: 'audit:view',
    requiredLabel: 'Soporte (limitado), Supervisor o Superadmin',
  },
  {
    code: 'A11',
    path: '/admin/reportes',
    label: 'Reportes',
    iconKey: 'chart',
    title: 'Reportes operativos',
    crumb: 'Administración · Evolución agregada con datos de demostración',
    permission: 'reports:view',
    requiredLabel: 'Supervisor o Superadmin',
  },
  {
    code: 'A12',
    path: '/admin/configuracion',
    label: 'Configuración',
    iconKey: 'pay',
    title: 'Configuración general',
    crumb: 'Administración · Parámetros de demostración y restablecimiento',
    permission: 'config:manage',
    requiredLabel: 'Superadmin',
  },
];

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, switchRole, logout } = useAdminAuthStore();
  const [badges, setBadges] = useState({ verifications: 0, tickets: 0, companies: 0 });

  useEffect(() => {
    const snap = adminStorage.getSnapshot();
    setBadges({
      verifications: snap.verifications.filter((v) => v.status === 'PENDIENTE').length,
      tickets: snap.tickets.filter((t) => t.status !== 'RESUELTO' && t.status !== 'CERRADO').length,
      companies: snap.companies.filter((c) => c.status === 'PENDIENTE' || c.status === 'EN_REVISION').length,
    });
  }, [location.pathname, location.search]);

  if (!isAuthenticated || !user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const activeMeta =
    ADMIN_NAV.find((n) => location.pathname.startsWith(n.path)) ?? ADMIN_NAV[0];
  const visibleNav = ADMIN_NAV.filter((item) => hasPermission(user.role, item.permission));
  const routeAllowed = canAccessAdminRoute(user.role, location.pathname);

  const handleRoleSwitch = (nextRole: AdminRole) => {
    switchRole(nextRole);
    showToast(`Rol administrativo cambiado a ${ROLE_LABELS[nextRole]}.`, 'info');
  };

  const handleReset = () => {
    if (window.confirm('¿Restablecer todos los datos de demostración (backoffice y portal empresa)?')) {
      adminStorage.resetDemo();
      showToast('Escenario de demostración restablecido.', 'success');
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
          Poppins · Entorno Demo
          <br />
          Sin backend ni datos reales
        </div>
      </aside>

      <div className="app-main">
        <header className="appbar">
          <div>
            <h1 className="ttl">{activeMeta.title}</h1>
            <div className="crumb">{activeMeta.crumb}</div>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <select
              className="fselect"
              value={user.role}
              onChange={(e) => handleRoleSwitch(e.target.value as AdminRole)}
              aria-label="Cambiar rol administrativo de demostración"
              title="Cambiar perfil RBAC de demostración"
            >
              <option value="SOPORTE">Rol: Soporte</option>
              <option value="SUPERVISOR">Rol: Supervisor</option>
              <option value="SUPERADMIN">Rol: Superadmin</option>
            </select>

            <button
              className="tbtn"
              onClick={handleReset}
              title="Restaurar fixtures de demostración"
            >
              🔄 Restablecer demo
            </button>

            <button
              className="tbtn"
              onClick={() => navigate('/empresa/dashboard')}
              title="Ir al portal operativo de empresas"
            >
              🏢 Portal empresa
            </button>

            <button
              className="tbtn dg"
              onClick={() => {
                logout();
                navigate('/admin/login');
              }}
            >
              Salir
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
