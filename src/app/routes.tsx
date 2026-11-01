import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';

// Vistas funcionales W01 a W10
import { LoginView } from '@/features/auth/LoginView';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { BookingDetailView } from '@/features/bookings/BookingDetailView';
import { CalendarPageView } from '@/features/calendar/CalendarPageView';
import { ServicesCatalogView } from '@/features/services/ServicesCatalogView';
import { StaffListView } from '@/features/staff/StaffListView';
import { FinancesView } from '@/features/finances/FinancesView';
import { ReviewsView } from '@/features/reviews/ReviewsView';
import { CompanyProfileView } from '@/features/company-profile/CompanyProfileView';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/empresa/dashboard" replace />,
  },
  {
    // W01: Acceso de empresa demo
    path: '/empresa/login',
    element: (
      <ErrorBoundary>
        <AuthLayout />
      </ErrorBoundary>
    ),
    children: [
      {
        index: true,
        element: <LoginView />,
      },
    ],
  },
  {
    // Rutas operativas autenticadas con Sidebar persistente W02–W10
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
      { path: 'personal', element: <StaffListView /> }, // W07
      { path: 'metricas', element: <FinancesView /> }, // W08 alias
      { path: 'ingresos', element: <FinancesView /> }, // W08
      { path: 'finanzas', element: <FinancesView /> }, // W08 alias
      { path: 'resenas', element: <ReviewsView /> }, // W09
      { path: 'perfil', element: <CompanyProfileView /> }, // W10
      { path: '*', element: <Navigate to="/empresa/dashboard" replace /> },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/empresa/dashboard" replace />,
  },
]);

export default router;
