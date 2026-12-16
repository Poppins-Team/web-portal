/**
 * M00 · Consola limpia: recorre el marco de empresa y de administración, la galería (vistas, paneles,
 * diálogos, avisos y esqueletos) con la API falsa y comprueba que React y el navegador no escriben
 * errores ni advertencias. Los avisos de banderas futuras de react-router (`v7_*`) son de la
 * configuración del enrutador y no de M00; se separan y se cuentan aparte.
 */
import { describe, it, expect, afterEach, beforeEach, vi, type MockInstance } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AvisosAdminPage, AvisosEmpresaPage, CuentaEmpresaPage } from '@/features/cuenta-portal/paginas';
import { GaleriaComponentes } from '@/features/verificacion/GaleriaComponentes';
import { useAuthStore, mapYoToCompanyUser } from '@/store/authStore';
import { useAvisosStore } from '@/features/cuenta-portal/avisosStore';
import { useUIStore } from '@/store/uiStore';
import type { AdminRole } from '@/features/admin/types';
import { instalarApiFalsa } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});
vi.mock('@/lib/supabase', async (original) => {
  const m = await original<typeof import('@/lib/supabase')>();
  return { ...m, signOutSupabase: vi.fn(async () => {}) };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;
let error: MockInstance;
let aviso: MockInstance;

const BANDERAS = /React Router Future Flag Warning/;
const texto = (llamadas: unknown[][]) => llamadas.map((a) => a.map(String).join(' '));

beforeEach(() => {
  error = vi.spyOn(console, 'error').mockImplementation(() => {});
  aviso = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  useAvisosStore.getState().reiniciar();
  useUIStore.setState({ toasts: [], paginaConEncabezado: false });
  error.mockRestore();
  aviso.mockRestore();
});

/** Lo que escribió la consola, sin los avisos de banderas del enrutador. */
function consola() {
  return {
    errores: texto(error.mock.calls),
    avisos: texto(aviso.mock.calls).filter((t) => !BANDERAS.test(t)),
  };
}
const consolaLimpia = () => {
  const { errores, avisos } = consola();
  expect(errores).toEqual([]);
  expect(avisos).toEqual([]);
};

function sesionEmpresa() {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: mapYoToCompanyUser(
      ejemplo('GET', '/yo', {
        rol: 'responsable',
        idPerfil: uuid(80),
        nombres: 'Laura',
        apellidos: 'Martínez',
        correo: 'laura@brillante.do',
        telefono: '809-555-0101',
        estadoCuenta: 'activo',
        empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
      }) as never
    ),
  });
}

const avisosFalsos = () => ({
  'GET /notificaciones': {
    elementos: [
      { idNotificacion: uuid(31), tipo: 'reserva_confirmada', mensaje: 'La reserva POP-1001 quedó confirmada.', leida: false, estadoEnvio: null, fecha: '2026-12-08T14:00:00.000Z' },
      { idNotificacion: uuid(33), tipo: 'pago_procesado', mensaje: 'Se procesó el pago de la reserva POP-0990.', leida: true, estadoEnvio: 'enviado', fecha: '2026-12-07T10:00:00.000Z' },
    ],
    sinLeer: 1,
    pagina: 1,
    limite: 20,
    total: 2,
  },
  'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
});

function portalEmpresa(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/empresa" element={<PortalLayout />}>
          <Route path="avisos" element={<AvisosEmpresaPage />} />
          <Route path="cuenta" element={<CuentaEmpresaPage />} />
          <Route path="dashboard" element={<div>Pantalla del dashboard</div>} />
          <Route path="reservas" element={<div>Pantalla de reservas</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function backoffice(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="avisos" element={<AvisosAdminPage />} />
          <Route path="*" element={<div>contenido de la sección</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe('M00 · la consola queda limpia', () => {
  it('marco de empresa: menú, encabezado, campana, agenda, cuenta y avisos', async () => {
    sesionEmpresa();
    api = instalarApiFalsa(avisosFalsos());
    portalEmpresa('/empresa/dashboard');
    await screen.findByRole('link', { name: /Avisos \(1 sin leer\)/ });

    // menú móvil: abre y cierra
    const boton = screen.getByRole('button', { name: /menú/i });
    fireEvent.click(boton);
    fireEvent.click(boton);

    // navega por el menú real
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Menú principal' })).getByText('Reservas'));
    await screen.findByText('Pantalla de reservas');
    fireEvent.click(screen.getByRole('link', { name: /Avisos \(1 sin leer\)/ }));
    await screen.findByText(/La reserva POP-1001 quedó confirmada/);
    fireEvent.click(screen.getByRole('link', { name: /Mi cuenta/ }));
    await waitFor(() => expect(document.querySelector('.uchip.on')).toBeInTheDocument());
    consolaLimpia();
  });

  for (const nivel of ['superadmin', 'operaciones', 'soporte', 'finanzas'] as AdminRole[]) {
    it(`marco de administración (${nivel}): menú, encabezado y campana`, async () => {
      sesionAdmin(nivel);
      api = instalarApiFalsa(avisosFalsos());
      backoffice('/admin/dashboard');
      await screen.findByRole('navigation', { name: 'Menú principal' });
      const boton = screen.getByRole('button', { name: /menú/i });
      fireEvent.click(boton);
      fireEvent.click(boton);
      await act(async () => {});
      consolaLimpia();
    });
  }

  it('galería completa: nueve vistas, paneles, avisos y esqueletos', async () => {
    render(
      <MemoryRouter initialEntries={['/interno/componentes']}>
        <GaleriaComponentes />
      </MemoryRouter>
    );
    expect(document.querySelectorAll('section[id^="M00-"]').length).toBeGreaterThanOrEqual(10);
    await act(async () => {});
    consolaLimpia();
  });

  for (const panel of ['P01', 'P02', 'P03', 'P04', 'P05']) {
    it(`galería: el panel ${panel} abierto, con su teclado y su cierre`, async () => {
      render(
        <MemoryRouter initialEntries={[`/interno/componentes?solo=${panel}&abrir=${panel}`]}>
          <GaleriaComponentes />
        </MemoryRouter>
      );
      await waitFor(() => expect(document.querySelector('.drw, .dlg')).toBeInTheDocument());
      await act(async () => {
        await new Promise((r) => setTimeout(r, 250));
      });
      fireEvent.keyDown(document, { key: 'Escape' });
      await act(async () => {});
      consolaLimpia();
    });
  }
});
