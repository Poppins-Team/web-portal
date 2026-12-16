import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, Outlet, Link } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import { ToastContainer } from '@/components/ui/Toast';
import { availabilityRepository } from '@/repositories';
import { estadoEmpresa, useAuthStore } from '@/store/authStore';
import { addDays, hoyEnSantoDomingo, parseLocalDate, toISODate } from '@/utils/dates';
import { entorno } from '@/config/entorno';
import { NotConfiguredScreen } from './NotConfiguredScreen';
import { useMenuMovil } from '@/hooks/useMenuMovil';
import { BarraLateral } from './BarraLateral';
import { EncabezadoSuperior } from './EncabezadoSuperior';
import { Campana } from '@/features/cuenta-portal/Campana';
import { AceptarPolitica } from '@/features/cuenta-portal/AceptarPolitica';
import { debeAceptarPolitica } from '@/features/cuenta-portal/servicios';
import { MENU_EMPRESA, migasDe } from './navegacion';
import { iniciales } from '@/utils/formato';
import { useUIStore } from '@/store/uiStore';

// Metadatos para el título transitorio de las páginas
const META_ADMIN: Record<string, { title: string; crumb: string }> = {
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
  const paginaConEncabezado = useUIStore((s) => s.paginaConEncabezado);
  const migasPagina = useUIStore((s) => s.migas);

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

  // Filtrar el menú según el estado de la empresa
  const navItems =
    companyEstado === 'pendiente' ? MENU_EMPRESA.filter((item) => item.clave === 'configuracion') : MENU_EMPRESA;

  // Calcular migas
  const migas = migasPagina ?? migasDe(MENU_EMPRESA, 'empresa', currentPath);

  // Calcular metadatos de página
  let activeMeta = META_ADMIN[currentPath];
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

  // Calcular acción de agenda (solo con empresa certificada)
  const accionAgenda = companyEstado === 'certificada' ? (
    <Link
      to="/empresa/agenda"
      className="ibtn"
      aria-label={`${pendingCount} reserva(s) sin asignar en los próximos 30 días`}
      title={`${pendingCount} reserva(s) sin asignar en los próximos 30 días`}
    >
      <CalendarClock />
      {pendingCount > 0 && <span className="dot" />}
    </Link>
  ) : null;

  // Calcular iniciales del usuario
  const inicialesUsuario = iniciales(user.name || `${user.nombres ?? ''} ${user.apellidos ?? ''}`);
  const nombreUsuario = (user.nombres ?? user.name ?? '').split(/\s+/)[0] || user.name || '';
  const rolUsuario = `Responsable · ${user.empresa?.nombreComercial ?? ''}`;

  return (
    <div className={'app' + (menu.abierto ? ' menu-open' : '')}>
      {/* Scrim - fondo oscuro cuando el menú está abierto */}
      <div className="scrim" onClick={menu.cerrar} aria-hidden="true" />

      <BarraLateral
        id="menu-portal"
        etiquetaAria="Navegación principal"
        rotulo="PANEL EMPRESA"
        items={navItems}
        pathname={currentPath}
        quien={{
          iniciales: companyName.charAt(0).toUpperCase(),
          nombre: companyName,
          detalle: companyEstadoLabel,
        }}
        insignias={{ reservas: pendingCount }}
        onSalir={async () => {
          await logout();
          navigate('/empresa/login', { replace: true });
        }}
      />

      <div className="main">
        <EncabezadoSuperior
          rol="empresa"
          migas={migas}
          menuAbierto={menu.abierto}
          onAlternarMenu={menu.alternar}
          usuario={{
            iniciales: inicialesUsuario,
            nombre: nombreUsuario,
            rol: rolUsuario,
          }}
          extra={accionAgenda}
          campana={<Campana bandeja="/empresa/avisos" />}
          idMenu="menu-portal"
        />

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
          {/* Título transitorio: solo se muestra cuando la pantalla no tiene su propio encabezado */}
          {!paginaConEncabezado && (
            <div className="phead">
              <div>
                <h2>{activeMeta.title}</h2>
                <div className="s">{activeMeta.crumb}</div>
              </div>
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