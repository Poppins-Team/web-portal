import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/iconos';
import { ToastContainer } from '@/components/ui/Toast';
import { availabilityRepository } from '@/repositories';
import { estadoEmpresa, useAuthStore } from '@/store/authStore';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { entorno } from '@/config/entorno';
import { NotConfiguredScreen } from './NotConfiguredScreen';
import { BotonMenu, FondoMenu } from './BotonMenu';
import { useMenuMovil } from '@/hooks/useMenuMovil';
import { Campana } from '@/features/cuenta-portal/Campana';
import { AceptarPolitica } from '@/features/cuenta-portal/AceptarPolitica';
import { debeAceptarPolitica } from '@/features/cuenta-portal/servicios';

interface NavItem {
  id: string;
  label: string;
  path: string;
  iconKey: keyof typeof NAV_ICONS;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/empresa/dashboard', iconKey: 'dash' },
  { id: 'reservas', label: 'Reservas', path: '/empresa/reservas', iconKey: 'req' },
  { id: 'agenda', label: 'Agenda', path: '/empresa/agenda', iconKey: 'cal' },
  { id: 'servicios', label: 'Servicios', path: '/empresa/servicios', iconKey: 'biz' },
  { id: 'personal', label: 'Personal', path: '/empresa/personal', iconKey: 'team' },
  { id: 'usuarios', label: 'Usuarios del portal', path: '/empresa/usuarios', iconKey: 'users' },
  { id: 'ingresos', label: 'Pagos e ingresos', path: '/empresa/ingresos', iconKey: 'pay' },
  { id: 'metricas', label: 'Métricas', path: '/empresa/metricas', iconKey: 'chart' },
  { id: 'resenas', label: 'Reseñas', path: '/empresa/resenas', iconKey: 'star' },
  { id: 'tickets', label: 'Tickets', path: '/empresa/tickets', iconKey: 'warn' },
  { id: 'perfil', label: 'Perfil', path: '/empresa/perfil', iconKey: 'users' },
];

const ROUTE_META: Record<string, { title: string; crumb: string }> = {
  '/empresa/dashboard': {
    title: 'Dashboard',
    crumb: 'Empresa · Resumen de operación',
  },
  '/empresa/reservas': {
    title: 'Reservas recibidas',
    crumb: 'Empresa · Bandeja de órdenes con pago confirmado',
  },
  '/empresa/solicitudes': {
    title: 'Reservas recibidas',
    crumb: 'Empresa · Bandeja de órdenes con pago confirmado',
  },
  '/empresa/agenda': {
    title: 'Agenda',
    crumb: 'Empresa · Calendario semanal y cupos disponibles',
  },
  '/empresa/servicios': {
    title: 'Catálogo de servicios',
    crumb: 'Empresa · Tarifas oficiales y duración de servicios',
  },
  '/empresa/personal': {
    title: 'Personal',
    crumb: 'Empresa · Equipo operativo y estado de verificación',
  },
  '/empresa/usuarios': {
    title: 'Usuarios del portal',
    crumb: 'Empresa · Responsables con acceso al portal',
  },
  '/empresa/ingresos': {
    title: 'Pagos e ingresos',
    crumb: 'Empresa · Facturación, ITBIS, comisiones y liquidación',
  },
  '/empresa/metricas': {
    title: 'Métricas del negocio',
    crumb: 'Empresa · Analítica de servicios, calificación y desempeño del personal',
  },
  '/empresa/resenas': {
    title: 'Reputación de la empresa',
    crumb: 'Empresa · Opiniones verificadas de servicios completados',
  },
  '/empresa/tickets': {
    title: 'Bandeja de tickets',
    crumb: 'Empresa · Soporte e incidencias de tus reservas',
  },
  '/empresa/soporte': {
    title: 'Bandeja de tickets',
    crumb: 'Empresa · Soporte e incidencias de tus reservas',
  },
  '/empresa/avisos': {
    title: 'Avisos',
    crumb: 'Tu cuenta · Avisos de reservas, pagos y tickets',
  },
  '/empresa/cuenta': {
    title: 'Mi cuenta',
    crumb: 'Tu cuenta · Datos, acceso y sesiones',
  },
  '/empresa/perfil': {
    title: 'Perfil de empresa',
    crumb: 'Empresa · Datos comerciales, RNC y cobertura autorizada',
  },
};

export const PortalLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const menu = useMenuMovil();
  const { initialized, isAuthenticated, user, hydrate, logout, aplicarYo } = useAuthStore();

  const currentPath = location.pathname;
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const companyEstado = estadoEmpresa(user);
  // TRANS-011: con la política pendiente de aceptar no se monta el portal ni se pide nada más.
  const politicaPendiente = debeAceptarPolitica(user);

  // Insignia: reservas sin asignar de los próximos 30 días (la lista "sinAsignar" la arma la API).
  useEffect(() => {
    if (!isAuthenticated || companyEstado !== 'certificada' || politicaPendiente) {
      setPendingCount(0);
      return;
    }
    const hoy = hoyEnSantoDomingo();
    availabilityRepository
      .getAgenda({ from: hoy, to: toISODate(addDays(parseLocalDate(hoy), 30)), view: 'mes' })
      .then((agenda) => setPendingCount(agenda.unassigned.length))
      .catch(() => setPendingCount(0));
  }, [isAuthenticated, companyEstado, politicaPendiente, location.pathname]);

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
        Verificando sesión…
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/empresa/login" replace state={{ from: location.pathname }} />;
  }

  const companyName = user.empresa?.nombreComercial || user.name || 'Empresa';
  const companyEstadoLabel =
    companyEstado === 'certificada'
      ? 'Empresa certificada'
      : companyEstado === 'pendiente'
        ? 'Pendiente de certificación'
        : 'Empresa suspendida';

  if (politicaPendiente) {
    return (
      <AceptarPolitica
        vigente={user.versionPoliticaVigente ?? ''}
        aceptada={user.versionPoliticaAceptada ?? ''}
        alAceptar={aplicarYo}
        alSalir={async () => {
          await logout();
          navigate('/empresa/login', { replace: true });
        }}
      />
    );
  }

  // WEB-012 (D-8): con la empresa pendiente solo hay Perfil (y la cuenta propia: avisos y Mi cuenta, X3).
  if (companyEstado === 'pendiente' && !['/empresa/perfil', '/empresa/avisos', '/empresa/cuenta'].includes(currentPath)) {
    return <Navigate to="/empresa/perfil" replace />;
  }
  const navItems =
    companyEstado === 'pendiente' ? NAV_ITEMS.filter((item) => item.id === 'perfil') : NAV_ITEMS;

  let activeMeta = ROUTE_META[currentPath];
  if (!activeMeta && currentPath.includes('/empresa/reservas/')) {
    activeMeta = {
      title: 'Detalle de reserva',
      crumb: 'Empresa · Ficha de reserva y asignación de personal',
    };
  } else if (!activeMeta) {
    activeMeta = {
      title: 'Panel Empresarial',
      crumb: 'Empresa · Poppins Higiene Asistida',
    };
  }

  return (
    <div className="app-layout">
      <FondoMenu abierto={menu.abierto} onCerrar={menu.cerrar} />
      <aside id="menu-portal" className={`app-sidebar${menu.abierto ? ' open' : ''}`} aria-label="Navegación principal">
        <div className="sb-brand">
          <BrandLogo variant="dark" size="md" />
        </div>

        <div className="sb-role">PANEL EMPRESA</div>

        <nav className="app-nav">
          {navItems.map((item) => {
            const isActive =
              currentPath === item.path ||
              (item.id === 'reservas' && currentPath.includes('/empresa/reservas'));
            const iconSvgPath = NAV_ICONS[item.iconKey] || '';

            return (
              <div
                key={item.id}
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
                  <path d={iconSvgPath} />
                </svg>
                <span>{item.label}</span>
                {item.id === 'reservas' && pendingCount > 0 && (
                  <span className="n" title="Reservas confirmadas sin personal asignado">
                    {pendingCount}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        <div className="sb-user">
          <div className="av">{companyName.charAt(0).toUpperCase()}</div>
          <div style={{ minWidth: 0 }}>
            <div className="nm truncate">{companyName}</div>
            <div className="rl truncate">{companyEstadoLabel}</div>
          </div>
        </div>

        <button
          type="button"
          className="tbtn"
          onClick={async () => {
            await logout();
            navigate('/empresa/login', { replace: true });
          }}
          style={{
            margin: '8px 14px 4px',
            justifyContent: 'center',
            background: 'rgba(255,255,255,0.08)',
            color: '#fff',
            borderColor: 'rgba(255,255,255,0.18)',
          }}
        >
          Cerrar sesión
        </button>

        <div className="sb-foot">
          Poppins · Higiene Asistida
          <br />
          ITSOLUCLICK · Santo Domingo
        </div>
      </aside>

      <div className="app-main">
        <header className="appbar">
          <BotonMenu abierto={menu.abierto} controla="menu-portal" onAlternar={menu.alternar} />
          <div>
            <h1 className="ttl">{activeMeta.title}</h1>
            <div className="crumb">{activeMeta.crumb}</div>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Campana bandeja="/empresa/avisos" />
          <button type="button" className="tbtn" onClick={() => navigate('/empresa/cuenta')}>
            Mi cuenta
          </button>
          {companyEstado === 'certificada' && (
            <div
              className="iconbtn"
              title={`${pendingCount} reserva(s) sin asignar en los próximos 30 días`}
              role="button"
              tabIndex={0}
              onClick={() => navigate('/empresa/agenda')}
            >
              📅{pendingCount > 0 && <span className="dot"></span>}
            </div>
          )}
          </div>
        </header>

        <main className="content">
          {companyEstado === 'pendiente' && (
            <div
              className="card"
              style={{
                marginBottom: 14,
                background: '#fff8ec',
                borderColor: '#f3d29b',
                color: '#7a4b00',
                fontSize: '12.5px',
              }}
            >
              <strong>Tu cuenta está en revisión:</strong> el equipo de Poppins está revisando los
              documentos de tu empresa. Mientras tanto solo puedes consultar tu perfil.
            </div>
          )}
          {companyEstado === 'suspendida' && (
            <div
              className="card"
              style={{
                marginBottom: 14,
                background: '#fff0f2',
                borderColor: '#f2b8c2',
                color: '#720026',
                fontSize: '12.5px',
              }}
            >
              <strong>Empresa suspendida:</strong> puedes consultar tu información, pero no hacer
              cambios. Escríbenos a soporte para más información.
            </div>
          )}
          <Outlet />
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export default PortalLayout;
