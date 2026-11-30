import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { NAV_ICONS } from '@/assets/prototypeAssets';
import { ToastContainer } from '@/components/ui/Toast';
import { LocalStorageAdapter } from '@/repositories/localStorageAdapter';
import { bookingRepository, companyRepository } from '@/repositories';
import { adminTicketRepo } from '@/features/admin/services';
import { useAuthStore } from '@/store/authStore';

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
  { id: 'ingresos', label: 'Pagos', path: '/empresa/ingresos', iconKey: 'pay' },
  { id: 'metricas', label: 'Métricas', path: '/empresa/metricas', iconKey: 'chart' },
  { id: 'resenas', label: 'Reseñas', path: '/empresa/resenas', iconKey: 'star' },
  { id: 'soporte', label: 'Soporte', path: '/empresa/soporte', iconKey: 'warn' },
  { id: 'perfil', label: 'Perfil', path: '/empresa/perfil', iconKey: 'user' },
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
    crumb: 'Empresa · Facturación bruta, comisiones y liquidación',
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
    crumb: 'Empresa · Incidencias y respuestas de tus propias reservas',
  },
  '/empresa/soporte': {
    title: 'Bandeja de tickets',
    crumb: 'Empresa · Incidencias y respuestas de tus propias reservas',
  },
  '/empresa/perfil': {
    title: 'Perfil de empresa',
    crumb: 'Empresa · Datos comerciales, RNC y cobertura autorizada',
  },
};

export const PortalLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const currentPath = location.pathname;
  const { logout } = useAuthStore();
  const [pendingCount, setPendingCount] = useState(0);
  const [openTicketsCount, setOpenTicketsCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');

  // Badges dinámicos: reservas confirmadas sin asignar + tickets abiertos de la empresa
  useEffect(() => {
    bookingRepository
      .list({ status: 'CONFIRMADA' })
      .then((list) => setPendingCount(list.filter((b) => !b.assignedStaffId).length))
      .catch(() => setPendingCount(0));

    companyRepository
      .getProfile()
      .then((profile) => adminTicketRepo.listByCompany(profile.commercialName || 'Hogar Claro (demo)'))
      .then((list) =>
        setOpenTicketsCount(list.filter((t) => t.status !== 'RESUELTO' && t.status !== 'CERRADO').length)
      )
      .catch(() => setOpenTicketsCount(0));
  }, [location.pathname, location.search]);

  const submitSearch = () => {
    const q = globalSearch.trim();
    navigate(q ? `/empresa/reservas?q=${encodeURIComponent(q)}` : '/empresa/reservas');
  };

  // Si estamos en un detalle de reserva (ej: /empresa/reservas/POP-125)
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
      {/* SIDEBAR PERSISTENTE DE LA APLICACIÓN */}
      <aside className="app-sidebar" aria-label="Navegación principal">
        <div className="sb-brand">
          <BrandLogo variant="dark" size="md" />
        </div>

        <div className="sb-role">PANEL EMPRESA</div>

        <nav className="app-nav">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPath === item.path ||
              (item.id === 'reservas' && currentPath.includes('/empresa/reservas')) ||
              (item.id === 'soporte' && (currentPath === '/empresa/soporte' || currentPath === '/empresa/tickets'));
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
                  <span className="n" title="Reservas confirmadas sin personal asignado">{pendingCount}</span>
                )}
                {item.id === 'soporte' && openTicketsCount > 0 && (
                  <span className="n" title="Tickets de soporte abiertos">{openTicketsCount}</span>
                )}
              </div>
            );
          })}
        </nav>

        {/* USUARIO AUTENTICADO */}
        <div className="sb-user">
          <div className="av">C</div>
          <div>
            <div className="nm">CleanPro RD</div>
            <div className="rl">Empresa certificada</div>
          </div>
        </div>

        <button
          type="button"
          className="sb-logout"
          onClick={() => {
            logout();
            navigate('/empresa/login');
          }}
        >
          ⏻ Cerrar sesión
        </button>

        {/* PIE DEL SIDEBAR */}
        <div className="sb-foot">
          Poppins · Higiene Asistida<br />
          ITSOLUCLICK - Santo Domingo
        </div>
      </aside>

      {/* ÁREA DE TRABAJO PRINCIPAL */}
      <div className="app-main">
        {/* BARRA SUPERIOR (HEADER / APPBAR) */}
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

          <button
            className="tbtn"
            onClick={() => navigate('/admin/login')}
            title="Abrir el backoffice administrativo demo (A01–A12)"
            style={{ fontSize: '11.5px', padding: '6px 12px' }}
          >
            🛡️ Backoffice
          </button>

          {/* Botón para restablecer escenario demo según Etapa 03 / Etapa 04 */}
          <button
            className="tbtn"
            onClick={() => {
              if (window.confirm('¿Deseas restablecer todos los datos locales al escenario inicial de demostración?')) {
                LocalStorageAdapter.resetAll();
                window.location.reload();
              }
            }}
            title="Restaurar datos y reservas al estado inicial del prototipo"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              padding: '6px 12px',
            }}
          >
            <span>🔄</span> Restablecer demo
          </button>

          <div
            className="iconbtn"
            title={`${pendingCount} reserva(s) confirmadas sin asignar`}
            role="button"
            tabIndex={0}
            onClick={() => navigate('/empresa/reservas?status=CONFIRMADA')}
          >
            🔔{pendingCount > 0 && <span className="dot"></span>}
          </div>
        </header>

        {/* CONTENIDO INTERNO FUNCIONAL */}
        <main className="content">
          <Outlet />
        </main>
      </div>

      {/* NOTIFICACIONES GLOBALES */}
      <ToastContainer />
    </div>
  );
};

export default PortalLayout;
