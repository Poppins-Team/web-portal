import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/prototypeAssets';
import { ToastContainer } from '@/components/ui/Toast';
import { LocalStorageAdapter } from '@/repositories/localStorageAdapter';
import { bookingRepository } from '@/repositories';
import { useAuthStore } from '@/store/authStore';
import { isMockMode } from '@/lib/env';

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
  '/empresa/perfil': {
    title: 'Perfil de empresa',
    crumb: 'Empresa · Datos comerciales, RNC y cobertura autorizada',
  },
};

export const PortalLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { initialized, isAuthenticated, user, hydrate, logout } = useAuthStore();

  const currentPath = location.pathname;
  const [pendingCount, setPendingCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Badge dinámico: reservas confirmadas pendientes de asignación
  useEffect(() => {
    if (!isAuthenticated) return;
    bookingRepository
      .list({ status: 'confirmada' })
      .then((list) => setPendingCount(list.filter((b) => !b.assignedStaffId).length))
      .catch(() => setPendingCount(0));
  }, [isAuthenticated, location.pathname, location.search]);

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
  const companyEstado = user.empresa?.estado ?? 'certificada';
  const companyEstadoLabel =
    companyEstado === 'certificada'
      ? 'Empresa certificada'
      : companyEstado === 'pendiente'
        ? 'Pendiente de certificación'
        : 'Empresa suspendida';

  const submitSearch = () => {
    const q = globalSearch.trim();
    navigate(q ? `/empresa/reservas?q=${encodeURIComponent(q)}` : '/empresa/reservas');
  };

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
      <aside className="app-sidebar" aria-label="Navegación principal">
        <div className="sb-brand">
          <BrandLogo variant="dark" size="md" />
        </div>

        <div className="sb-role">PANEL EMPRESA</div>

        <nav className="app-nav">
          {NAV_ITEMS.map((item) => {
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
          <div>
            <h1 className="ttl">{activeMeta.title}</h1>
            <div className="crumb">{activeMeta.crumb}</div>
          </div>

          <div className="search">
            <span>🔎</span>
            <input
              placeholder="Buscar reservas…"
              aria-label="Buscar reservas por cliente, zona o ID"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
            />
          </div>

          {isMockMode() && (
            <button
              className="tbtn"
              onClick={() => {
                if (window.confirm('¿Deseas restablecer los datos locales de prueba?')) {
                  LocalStorageAdapter.resetAll();
                  window.location.reload();
                }
              }}
              title="Restaurar datos locales de prueba"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11.5px',
                padding: '6px 12px',
              }}
            >
              <span>🔄</span> Restablecer pruebas
            </button>
          )}

          <div
            className="iconbtn"
            title={`${pendingCount} reserva(s) confirmadas sin asignar`}
            role="button"
            tabIndex={0}
            onClick={() => navigate('/empresa/reservas?status=confirmada')}
          >
            🔔{pendingCount > 0 && <span className="dot"></span>}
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
              <strong>Empresa pendiente de certificación:</strong> Tu solicitud está en revisión por
              el equipo de Poppins. Mientras tanto solo puedes consultar tu perfil y subir documentos
              de verificación.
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
              <strong>Empresa suspendida:</strong> Tu panel se encuentra en modo solo lectura.
              Contacta a soporte para más información.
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
