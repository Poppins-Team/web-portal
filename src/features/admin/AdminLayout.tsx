import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ToastContainer } from '@/components/ui/Toast';
import { useAdminAuthStore } from './store';
import { CAPACIDAD_DE_SECCION, NIVEL_ETIQUETA, puedeEntrar, tieneCapacidad } from './capacidades';
import { AccessDenied } from './components/AccessDenied';
import { entorno } from '@/config/entorno';
import { NotConfiguredScreen } from '@/components/layout/NotConfiguredScreen';
import { useMenuMovil } from '@/hooks/useMenuMovil';
import { BarraLateral } from '@/components/layout/BarraLateral';
import { EncabezadoSuperior } from '@/components/layout/EncabezadoSuperior';
import { Campana } from '@/features/cuenta-portal/Campana';
import { AceptarPolitica } from '@/features/cuenta-portal/AceptarPolitica';
import { debeAceptarPolitica } from '@/features/cuenta-portal/servicios';
import { MENU_ADMIN, migasDe } from '@/components/layout/navegacion';
import { iniciales } from '@/utils/formato';
import { useUIStore } from '@/store/uiStore';

// Metadatos para el título transitorio de las páginas
const META_ADMIN: Record<string, { title: string; crumb: string }> = {
  '/admin/dashboard': {
    title: 'Dashboard global',
    crumb: 'Administración · Panorama operativo de la plataforma',
  },
  '/admin/usuarios': {
    title: 'Gestión de usuarios',
    crumb: 'Administración · Hogar, responsables, personal y administradores',
  },
  '/admin/empresas': {
    title: 'Certificación de empresas',
    crumb: 'Administración · Expedientes, certificación y comisión',
  },
  '/admin/verificaciones': {
    title: 'Verificación de personal',
    crumb: 'Administración · Revisión de cédula y antecedentes penales',
  },
  '/admin/reservas': {
    title: 'Supervisión de reservas',
    crumb: 'Administración · Seguimiento e intervención operativa',
  },
  '/admin/pagos': {
    title: 'Pagos y finanzas',
    crumb: 'Finanzas · Reembolsos, liquidaciones, conciliación y comisiones',
  },
  '/admin/servicios': {
    title: 'Catálogo general',
    crumb: 'Administración · Categorías y servicios adicionales',
  },
  '/admin/soporte': {
    title: 'Soporte e incidencias',
    crumb: 'Administración · Tickets, seguimiento y resolución',
  },
  '/admin/resenas': {
    title: 'Moderación de reseñas',
    crumb: 'Administración · Comentarios reportados y reputación visible',
  },
  '/admin/auditoria': {
    title: 'Bitácora de auditoría',
    crumb: 'Administración · Registro inmutable de acciones sensibles',
  },
  '/admin/reportes': {
    title: 'Reportes operativos',
    crumb: 'Administración · Ingresos, reservas, calificaciones y empresas',
  },
  '/admin/configuracion': {
    title: 'Configuración general',
    crumb: 'Administración · Comisión, ITBIS, penalidades, puntualidad y SLA',
  },
};

// Pantallas propias de la cuenta (X3): no están en el menú; se abren desde el encabezado.
const META_CUENTA: Record<string, { title: string; crumb: string }> = {
  '/admin/avisos': { title: 'Avisos', crumb: 'Tu cuenta · Avisos de la plataforma' },
  '/admin/cuenta': { title: 'Mi cuenta', crumb: 'Tu cuenta · Datos, acceso y sesiones' },
};

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const menu = useMenuMovil();
  const paginaConEncabezado = useUIStore((s) => s.paginaConEncabezado);
  const migasPagina = useUIStore((s) => s.migas);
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

  // Calcular migas
  const migas = migasPagina ?? migasDe(MENU_ADMIN, 'admin', location.pathname);

  // Calcular metadatos de página
  // El detalle de una reserva (`/admin/reservas/:id`) usa el título de la sección.
  const rutaMeta = location.pathname.startsWith('/admin/reservas/') ? '/admin/reservas' : location.pathname;
  const activeMeta = META_CUENTA[rutaMeta] ?? META_ADMIN[rutaMeta] ?? META_ADMIN['/admin/dashboard'];

  // X1 (DEC-09): menú y rutas según las capacidades de GET /yo; una ruta sin capacidad no monta la
  // pantalla, así que no llega a llamar a la API.
  const visibleNav = MENU_ADMIN.filter((item) => tieneCapacidad(user, CAPACIDAD_DE_SECCION[item.ruta] ?? null));
  const routeAllowed = puedeEntrar(user, location.pathname);

  // Calcular iniciales del usuario
  const inicialesUsuario = iniciales(user.name);
  const nombreUsuario = (user.nombres ?? user.name ?? '').split(/\s+/)[0] || user.name || '';

  return (
    <div className={'app' + (menu.abierto ? ' menu-open' : '')}>
      {/* Scrim - fondo oscuro cuando el menú está abierto */}
      <div className="scrim" onClick={menu.cerrar} aria-hidden="true" />

      <BarraLateral
        id="menu-admin"
        etiquetaAria="Navegación de administración"
        rotulo="PANEL ADMINISTRADOR"
        items={visibleNav}
        pathname={location.pathname}
        quien={{
          iniciales: inicialesUsuario,
          nombre: user.name,
          detalle: NIVEL_ETIQUETA[user.role],
        }}
        onSalir={async () => {
          await logout();
          navigate('/admin/login', { replace: true });
        }}
      />

      <div className="main">
        <EncabezadoSuperior
          rol="admin"
          migas={migas}
          menuAbierto={menu.abierto}
          onAlternarMenu={menu.alternar}
          usuario={{
            iniciales: inicialesUsuario,
            nombre: nombreUsuario,
            rol: NIVEL_ETIQUETA[user.role],
          }}
          campana={<Campana bandeja="/admin/avisos" />}
          idMenu="menu-admin"
        />

        <main className="content">
          {/* Título transitorio: solo se muestra cuando la pantalla no tiene su propio encabezado */}
          {routeAllowed && !paginaConEncabezado && (
            <div className="phead">
              <div>
                <h2>{activeMeta.title}</h2>
                <div className="s">{activeMeta.crumb}</div>
              </div>
            </div>
          )}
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