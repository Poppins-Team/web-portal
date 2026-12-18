/**
 * PW-53 (ORDEN-ALAN-WEB-4, X8): búsqueda y filtros de las reservas de la empresa (`q`, `idCategoria`,
 * `idPersonal`) aplicados por la API y conservados en la URL, y la lista de primera configuración del
 * panel. Los botones de descarga de la landing están en `landing.test.tsx`. Todas las peticiones pasan
 * por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { PrimerosPasos } from '@/features/dashboard/PrimerosPasos';
import { useAuthStore } from '@/store/authStore';
import { instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const GENERAL = uuid(100);
const ROSA = uuid(101);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir(pantalla: React.ReactNode, ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              {pantalla}
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function sesionEmpresa() {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
    } as never,
  });
}

const [personalBase] = ejemplo<Record<string, unknown>[]>('GET', '/empresa/personal');

describe('PW-53 · Reservas de la empresa: búsqueda y filtros del servidor', () => {
  function apiReservas() {
    return instalarApiFalsa({
      'GET /empresa/reservas': (p: PeticionRegistrada) => ejemploPagina('GET', '/empresa/reservas', {}, p.consulta.q ? 1 : 12),
      'GET /catalogo/categorias': { elementos: [{ idCategoria: GENERAL, nombre: 'Limpieza general', descripcion: null }] },
      'GET /empresa/servicios': [
        {
          idCategoria: GENERAL,
          nombre: 'Limpieza general',
          precioCentavos: 180000,
          duracionMinutos: 180,
          precioReferencialCentavos: null,
          duracionReferencialMinutos: null,
          descripcion: null,
          activo: true,
        },
      ],
      'GET /empresa/personal': [{ ...personalBase, idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz' }],
    });
  }
  const consultas = () => api!.peticiones.filter((p) => p.ruta === '/empresa/reservas').map((p) => p.consulta);

  it('la búsqueda espera a que se deje de escribir, pide 2 caracteres y viaja como q', async () => {
    sesionEmpresa();
    api = apiReservas();
    abrir(<BookingsListView />, '/empresa/reservas');
    const buscar = await screen.findByRole('searchbox', { name: 'Buscar por código o cliente' });
    fireEvent.change(buscar, { target: { value: 'P' } });
    await new Promise((r) => setTimeout(r, 400));
    expect(consultas().some((c) => c.q)).toBe(false);

    fireEvent.change(buscar, { target: { value: 'POP-0042' } });
    await waitFor(() => expect(consultas().some((c) => c.q === 'POP-0042')).toBe(true));
    expect(screen.getByTestId('url')).toHaveTextContent('q=POP-0042');
    // El campo sigue montado (no se reemplaza por el esqueleto de carga) y conserva el texto.
    expect(screen.getByRole('searchbox', { name: 'Buscar por código o cliente' })).toHaveValue('POP-0042');
  });

  it('servicio y personal salen de la empresa y viajan como idCategoria e idPersonal', async () => {
    sesionEmpresa();
    api = apiReservas();
    abrir(<BookingsListView />, '/empresa/reservas?pagina=3');
    const servicio = await screen.findByRole('combobox', { name: 'Servicio' });
    await within(servicio).findByRole('option', { name: 'Limpieza general' });
    fireEvent.change(servicio, { target: { value: GENERAL } });
    const personal = screen.getByRole('combobox', { name: 'Personal' });
    await within(personal).findByRole('option', { name: 'Rosa Díaz' });
    fireEvent.change(personal, { target: { value: ROSA } });

    await waitFor(() => expect(consultas().some((c) => c.idCategoria === GENERAL && c.idPersonal === ROSA)).toBe(true));
    const ultima = consultas()[consultas().length - 1];
    // Cambiar un filtro vuelve a la página 1.
    expect(ultima).toMatchObject({ idCategoria: GENERAL, idPersonal: ROSA, pagina: '1' });
    expect(screen.getByTestId('url')).not.toHaveTextContent('pagina=3');

    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    expect(await screen.findByTestId('url')).toHaveTextContent(/^\/empresa\/reservas$/);
  });

  it('una URL compartida trae los filtros puestos', async () => {
    sesionEmpresa();
    api = apiReservas();
    abrir(<BookingsListView />, `/empresa/reservas?q=Ana&idCategoria=${GENERAL}&idPersonal=${ROSA}&status=confirmada`);
    await waitFor(() => expect(consultas().length).toBeGreaterThan(0));
    expect(consultas()[0]).toMatchObject({ q: 'Ana', idCategoria: GENERAL, idPersonal: ROSA, estado: 'confirmada' });
  });
});

describe('PW-53 · Primeros pasos de una empresa recién certificada', () => {
  function apiConfiguracion(sobre: { zonas?: unknown[]; servicios?: unknown[]; personal?: unknown[]; cupos?: number }) {
    return instalarApiFalsa({
      'GET /empresa/zonas': sobre.zonas ?? [],
      'GET /empresa/servicios': sobre.servicios ?? [],
      'GET /empresa/personal': sobre.personal ?? [],
      'GET /empresa/cupos': ejemploPagina('GET', '/empresa/cupos', {}, sobre.cupos ?? 0),
    });
  }

  it('marca lo hecho, explica lo que falta y lleva a cada sección', async () => {
    sesionEmpresa();
    api = apiConfiguracion({
      servicios: [{ idCategoria: GENERAL, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true }],
      personal: [{ ...personalBase, idPersonal: ROSA, estadoVerificacion: 'pendiente' }],
    });
    abrir(<PrimerosPasos />, '/empresa/dashboard');
    const tarjeta = await screen.findByRole('region', { name: 'Primeros pasos' });
    expect(tarjeta).toHaveTextContent('1 de 4 listos');
    expect(screen.getByTestId('paso-servicios')).toHaveAttribute('data-listo', 'true');
    expect(screen.getByTestId('paso-zonas')).toHaveAttribute('data-listo', 'false');
    expect(screen.getByTestId('paso-personal')).toHaveTextContent(/esperando la verificación/);

    // Los cupos se cuentan de hoy a 30 días, pidiendo solo el total.
    const cupos = api.peticiones.find((p) => p.ruta === '/empresa/cupos')!;
    expect(cupos.consulta.limite).toBe('1');
    expect(cupos.consulta.desde).toMatch(/T00:00:00-04:00$/);

    fireEvent.click(within(tarjeta).getByRole('button', { name: 'Agregar zonas' }));
    expect(screen.getByTestId('url')).toHaveTextContent('/empresa/perfil');
  });

  it('cuando todo está listo no se muestra', async () => {
    sesionEmpresa();
    api = apiConfiguracion({
      zonas: ejemplo('GET', '/empresa/zonas'),
      servicios: [{ idCategoria: GENERAL, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true }],
      personal: [{ ...personalBase, estadoVerificacion: 'aprobada' }],
      cupos: 5,
    });
    abrir(<PrimerosPasos />, '/empresa/dashboard');
    await waitFor(() => expect(api!.peticiones).toHaveLength(4));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole('region', { name: 'Primeros pasos' })).not.toBeInTheDocument();
  });
});
