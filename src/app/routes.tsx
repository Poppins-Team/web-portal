import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RedirigirConservandoBusqueda } from './RedirigirConservandoBusqueda';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { NotFound } from '@/components/layout/NotFound';

// Vistas funcionales Portal Empresa (W01 a W10) + Métricas + Tickets + Registro
import { LoginView } from '@/features/auth/LoginView';
import { CompanyRegisterView } from '@/features/auth/CompanyRegisterView';
import { RegistroEnviadoView } from '@/features/auth/RegistroEnviadoView';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { BookingDetailView } from '@/features/bookings/BookingDetailView';
import { CalendarPageView } from '@/features/calendar/CalendarPageView';
import { ServicesCatalogView } from '@/features/services/ServicesCatalogView';
import { StaffListView } from '@/features/staff/StaffListView';
import { UsuariosPortalView } from '@/features/staff/UsuariosPortalView';
import { PersonalPerfilPage } from '@/features/staff/PersonalPerfilPage';
import { PersonalFormPage } from '@/features/staff/PersonalFormPage';
import { FinancesView } from '@/features/finances/FinancesView';
import { ReviewsView } from '@/features/reviews/ReviewsView';
import { ConfiguracionEmpresaPage } from '@/features/configuracion/ConfiguracionEmpresaPage';
import { MetricsView } from '@/features/metrics/MetricsView';
import { CompanyTicketsView } from '@/features/tickets/CompanyTicketsView';

// Vistas Backoffice Administrativo (A01 a A12)
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AdminLoginPage } from '@/features/admin/pages/AdminLoginPage';
import { AdminVerificacionPage } from '@/features/admin/pages/AdminVerificacionPage';
import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { UsuarioPerfilPage } from '@/features/admin/usuarios/UsuarioPerfilPage';
import { EmpresaPerfilPage } from '@/features/admin/empresas/EmpresaPerfilPage';
import { GestionEmpresaPage } from '@/features/admin/empresas/GestionEmpresaPage';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminVerificationsPage } from '@/features/admin/pages/AdminVerificationsPage';
import { RevisionVerificacionPage } from '@/features/admin/verificaciones/RevisionVerificacionPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminBookingDetailPage } from '@/features/admin/pages/AdminBookingDetailPage';
import { AdminCatalogPage } from '@/features/admin/pages/AdminCatalogPage';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AdminReviewsPage } from '@/features/admin/pages/AdminReviewsPage';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { AdminReportsPage } from '@/features/admin/pages/AdminReportsPage';
import { AdminConfiguracionPage } from '@/features/admin/configuracion/AdminConfiguracionPage';
import { AdminFinancesPage } from '@/features/admin/pages/AdminFinancesPage';

// Avisos y Mi cuenta, comunes a los dos portales (X3)
import { AvisosAdminPage, AvisosEmpresaPage, CuentaAdminPage, CuentaEmpresaPage } from '@/features/cuenta-portal/paginas';

// Landing comercial pública ("/")
import { LandingPage } from '@/features/landing';

// Vistas públicas de cuenta (restablecer / recuperar contraseña)
import { CuentaLayout } from '@/features/account/CuentaLayout';
import { ResetPasswordView } from '@/features/account/ResetPasswordView';
import { RecoverPasswordView } from '@/features/account/RecoverPasswordView';
import { GaleriaComponentes } from '@/features/verificacion/GaleriaComponentes';

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ErrorBoundary>
        <LandingPage />
      </ErrorBoundary>
    ),
  },
  {
    // Rutas públicas de restablecimiento y recuperación de contraseña (ORDEN-ALAN-WEB-1, D-1)
    path: '/cuenta',
    element: (
      <ErrorBoundary>
        <CuentaLayout />
      </ErrorBoundary>
    ),
    children: [
      { path: 'restablecer', element: <ResetPasswordView /> },
      { path: 'recuperar', element: <RecoverPasswordView /> },
    ],
  },
  {
    // A01: Acceso administrativo
    path: '/admin/login',
    element: (
      <ErrorBoundary>
        <AuthLayout />
      </ErrorBoundary>
    ),
    children: [
      { index: true, element: <AdminLoginPage /> },
      { path: 'verificacion', element: <AdminVerificacionPage /> },
    ],
  },
  {
    // A02–A12: Backoffice administrativo con permisos por nivel y menú lateral persistente
    path: '/admin',
    element: (
      <ErrorBoundary>
        <AdminLayout />
      </ErrorBoundary>
    ),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: <AdminDashboardPage /> }, // A02
      { path: 'usuarios', element: <AdminUsersPage /> }, // A03 · M07-V01
      { path: 'usuarios/:rol/:id', element: <UsuarioPerfilPage /> }, // M07-V02 a V14
      { path: 'cuentas', element: <Navigate to="/admin/usuarios" replace /> },
      { path: 'empresas', element: <AdminCompaniesPage /> }, // A04 · M08-V01
      { path: 'empresas/:id', element: <EmpresaPerfilPage /> }, // M08-V02 a V11
      { path: 'empresas/:id/gestion/:seccion', element: <GestionEmpresaPage /> }, // M08-V12 a V16
      { path: 'verificaciones', element: <AdminVerificationsPage /> }, // A05 · M09-V01
      { path: 'verificaciones/:id', element: <RevisionVerificacionPage /> }, // M09-V02 y V03
      { path: 'reservas', element: <AdminBookingsPage /> }, // A06
      { path: 'reservas/:id', element: <AdminBookingDetailPage /> }, // M03-V05
      { path: 'pagos', element: <AdminFinancesPage /> }, // Finanzas y pagos
      { path: 'servicios', element: <AdminCatalogPage /> }, // A07
      { path: 'soporte', element: <AdminSupportPage /> }, // A08
      { path: 'disputas', element: <Navigate to="/admin/soporte" replace /> },
      { path: 'resenas', element: <AdminReviewsPage /> }, // A09
      { path: 'auditoria', element: <AdminAuditPage /> }, // A10
      { path: 'reportes', element: <AdminReportsPage /> }, // A11
      { path: 'configuracion', element: <AdminConfiguracionPage /> }, // A12 · M15-V01/V02/V03
      { path: 'avisos', element: <AvisosAdminPage /> },
      { path: 'cuenta', element: <CuentaAdminPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    // W01: Acceso de empresa
    path: '/empresa/login',
    element: (
      <ErrorBoundary>
        <AuthLayout />
      </ErrorBoundary>
    ),
    children: [{ index: true, element: <LoginView /> }],
  },
  {
    // Registro de nueva empresa (y alias /empresa/solicitar-alianza, D-15)
    path: '/empresa/registro',
    element: (
      <ErrorBoundary>
        <AuthLayout />
      </ErrorBoundary>
    ),
    children: [
      { index: true, element: <CompanyRegisterView /> },
      { path: 'enviado', element: <RegistroEnviadoView /> },
    ],
  },
  {
    path: '/empresa/solicitar-alianza',
    element: (
      <ErrorBoundary>
        <AuthLayout />
      </ErrorBoundary>
    ),
    children: [{ index: true, element: <CompanyRegisterView /> }],
  },
  {
    // W02–W10: Rutas operativas del portal empresarial con menú lateral persistente
    path: '/empresa',
    element: (
      <ErrorBoundary>
        <PortalLayout />
      </ErrorBoundary>
    ),
    children: [
      { index: true, element: <Navigate to="/empresa/dashboard" replace /> },
      { path: 'dashboard', element: <DashboardView /> }, // W02
      { path: 'solicitudes', element: <BookingsListView /> }, // W03 alias
      { path: 'reservas', element: <BookingsListView /> }, // W03
      { path: 'reservas/:id', element: <BookingDetailView /> }, // W04
      { path: 'agenda', element: <CalendarPageView /> }, // W05
      { path: 'servicios', element: <ServicesCatalogView /> }, // W06
      { path: 'personal', element: <StaffListView /> }, // M06-V01
      { path: 'personal/nuevo', element: <PersonalFormPage /> }, // M06-V08 (antes de `:id`)
      { path: 'personal/:id', element: <PersonalPerfilPage /> }, // M06-V03 a V07, V09 a V11
      { path: 'personal/:id/editar', element: <PersonalFormPage /> }, // M06-V12
      { path: 'usuarios', element: <UsuariosPortalView /> }, // M06-V02 (X5, DEC-10)
      { path: 'ingresos', element: <FinancesView /> }, // W08
      { path: 'finanzas', element: <FinancesView /> }, // W08 alias
      { path: 'metricas', element: <MetricsView /> }, // Métricas complementarias
      { path: 'resenas', element: <ReviewsView /> }, // W09
      { path: 'tickets', element: <CompanyTicketsView /> }, // Bandeja de tickets empresa
      { path: 'soporte', element: <CompanyTicketsView /> }, // Alias tickets empresa
      { path: 'configuracion', element: <ConfiguracionEmpresaPage /> }, // W10 · M15-V04, V05, V06, V07
      { path: 'perfil', element: <RedirigirConservandoBusqueda a="/empresa/configuracion" /> }, // el perfil de antes
      { path: 'avisos', element: <AvisosEmpresaPage /> },
      { path: 'cuenta', element: <CuentaEmpresaPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  // Ruta de desarrollo para galería de componentes M00 (solo en DEV)
  ...(import.meta.env.DEV ? [{ path: '/interno/componentes', element: <GaleriaComponentes /> }] : []),
  {
    path: '*',
    element: <NotFound />,
  },
]);

export default router;
