/**
 * PW-50 a PW-52 (ORDEN-ALAN-WEB-4, X7): reasignar mientras la reserva sigue confirmada (DEC-03);
 * suspender una empresa con reservas activas eligiendo la política (DEC-04) y forzar la suspensión o
 * el borrado de personal con reservas asignadas desde el backoffice (DEC-05); y "Requieren revisión"
 * (DEC-06) en las listas y los dos dashboards. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { BookingDetailView } from '@/features/bookings/BookingDetailView';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import { useAuthStore } from '@/store/authStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const RESERVA = uuid(90);
const ANA = uuid(91);
const ROSA = uuid(92);
const EMPRESA = uuid(93);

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

function abrir(pantalla: React.ReactNode, ruta: string, patron = '*') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path={patron}
          element={
            <>
              {pantalla}
              <MostrarUrl />
            </>
          }
        />
        <Route path="*" element={<MostrarUrl />} />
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
      empresa: { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
    } as never,
  });
}

const reservasVivas = [
  { codigo: 'POP-0101', estado: 'confirmada', fecha: '2026-12-12T14:00:00.000Z' },
  { codigo: 'POP-0102', estado: 'en_camino', fecha: '2026-12-10T13:00:00.000Z' },
];

/* ------------------------------ PW-50 ------------------------------ */

function detalleReserva(sobre: Record<string, unknown> = {}) {
  return ejemplo('GET', '/empresa/reservas/{id}', {
    idReserva: RESERVA,
    codigo: 'POP-0090',
    estado: 'confirmada',
    personal: { idPersonal: ANA, nombres: 'Ana', apellidos: 'Pérez' },
    fechaConfirmacionRecepcion: null,
    personalSugerido: [{ idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz' }],
    requiereRevision: false,
    motivoRevision: null,
    ...sobre,
  });
}

describe('PW-50 · Reasignar mientras la reserva sigue confirmada (DEC-03)', () => {
  it('se puede reasignar aunque el personal no haya confirmado la recepción; envía personal y motivo', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      [`GET /empresa/reservas/${RESERVA}`]: detalleReserva(),
      [`POST /empresa/reservas/${RESERVA}/reasignar`]: detalleReserva({
        personal: { idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz' },
      }),
    });
    abrir(<BookingDetailView />, `/empresa/reservas/${RESERVA}`, '/empresa/reservas/:id');
    expect(await screen.findByRole('heading', { name: 'Reasignar personal' })).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Ej. Reajuste de ruta'), { target: { value: 'Ana se enfermó' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reasignar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta.endsWith('/reasignar'))).toBe(true));
    expect(api.peticiones.find((p) => p.ruta.endsWith('/reasignar'))!.cuerpo).toEqual({ idPersonal: ROSA, motivo: 'Ana se enfermó' });
  });

  it('si la API rechaza la reasignación (409), muestra su motivo', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      [`GET /empresa/reservas/${RESERVA}`]: detalleReserva(),
      [`POST /empresa/reservas/${RESERVA}/reasignar`]: new ErrorFalso(
        409,
        'reassignment_not_allowed',
        'Solo se reasigna una reserva confirmada, antes de que el personal salga'
      ),
    });
    abrir(<BookingDetailView />, `/empresa/reservas/${RESERVA}`, '/empresa/reservas/:id');
    fireEvent.change(await screen.findByPlaceholderText('Ej. Reajuste de ruta'), { target: { value: 'Cambio de ruta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reasignar' }));
    expect(await screen.findByText(/No se pudo reasignar: Solo se reasigna una reserva confirmada/)).toBeInTheDocument();
  });

  it('en camino ya no ofrece reasignar', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ [`GET /empresa/reservas/${RESERVA}`]: detalleReserva({ estado: 'en_camino' }) });
    abrir(<BookingDetailView />, `/empresa/reservas/${RESERVA}`, '/empresa/reservas/:id');
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reasignar personal' })).not.toBeInTheDocument();
  });
});

/* ------------------------------ PW-51 ------------------------------ */

describe('PW-51 · Suspender con reservas activas (DEC-04 y DEC-05)', () => {
  it('empresa: el 409 abre el diálogo con la lista y la política elegida viaja en el segundo intento', async () => {
    sesionAdmin('operaciones');
    let intentos = 0;
    api = instalarApiFalsa({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, estado: 'certificada' }),
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', {
        idEmpresa: EMPRESA,
        nombreComercial: 'Limpieza Brillante',
        estado: 'certificada',
      }),
      [`POST /admin/empresas/${EMPRESA}/suspender`]: () => {
        intentos += 1;
        return intentos === 1
          ? new ErrorFalso(409, 'company_has_active_bookings', 'La empresa tiene reservas activas', { reservas: reservasVivas })
          : ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, estado: 'suspendida' });
      },
    });
    abrir(<AdminCompaniesPage />, `/admin/empresas?id=${EMPRESA}`);
    fireEvent.change(await screen.findByPlaceholderText(/Observaciones o motivo/), { target: { value: 'Quejas repetidas' } });
    fireEvent.click(screen.getByRole('button', { name: 'Suspender empresa' }));

    const dialogo = await screen.findByRole('dialog', { name: 'La empresa tiene reservas activas' });
    expect(within(dialogo).getByText(/POP-0101/)).toBeInTheDocument();
    expect(within(dialogo).getByText(/POP-0102/)).toBeInTheDocument();

    // Sin elegir política no se vuelve a enviar.
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    expect(await within(dialogo).findByText('Elige qué pasa con las reservas activas.')).toBeInTheDocument();
    expect(intentos).toBe(1);

    fireEvent.click(within(dialogo).getByRole('radio', { name: /Cancelarlas y reembolsar/ }));
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    await waitFor(() => expect(intentos).toBe(2));
    const envios = api.peticiones.filter((p) => p.ruta.endsWith('/suspender')).map((p) => p.cuerpo);
    expect(envios).toEqual([
      { motivo: 'Quejas repetidas' },
      { motivo: 'Quejas repetidas', politicaReservas: 'cancelar' },
    ]);
  });

  function apiCuentas(respuestaSuspender: (p: PeticionRegistrada) => unknown, respuestaEliminar: (p: PeticionRegistrada) => unknown) {
    const ROSA_CUENTA = { rol: 'personal', id: ROSA, nombres: 'Rosa', apellidos: 'Díaz', estado: 'activa' };
    return instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', ROSA_CUENTA),
      [`POST /admin/cuentas/personal/${ROSA}/suspender`]: respuestaSuspender as never,
      [`DELETE /admin/cuentas/personal/${ROSA}`]: respuestaEliminar as never,
    });
  }

  it('personal: el backoffice puede forzar la suspensión (forzar en el cuerpo)', async () => {
    sesionAdmin('superadmin');
    api = apiCuentas(
      (p) =>
        (p.cuerpo as { forzar?: boolean }).forzar
          ? ejemplo('GET', '/admin/cuentas/{rol}/{id}', { rol: 'personal', id: ROSA, estado: 'suspendida' })
          : new ErrorFalso(409, 'staff_has_assignments', 'El personal tiene reservas asignadas', { reservas: reservasVivas }),
      () => ({ resultado: 'eliminado' })
    );
    abrir(<AdminUsersPage />, '/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Suspender' }));
    // M07-P05: antes de pedir nada se confirma; el 409 abre después el diálogo de las reservas.
    fireEvent.click(within(await screen.findByRole('dialog', { name: /Suspender la cuenta de/ })).getByRole('button', { name: 'Suspender' }));
    const dialogo = await screen.findByRole('dialog', { name: /tiene reservas asignadas/ });
    expect(within(dialogo).getByText(/POP-0101/)).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Forzar y suspender' }));
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta.endsWith('/suspender'))).toHaveLength(2));
    expect(api.peticiones.filter((p) => p.ruta.endsWith('/suspender')).map((p) => p.cuerpo)).toEqual([{}, { forzar: true }]);
  });

  it('personal: forzar el borrado envía forzar=true en la consulta', async () => {
    sesionAdmin('superadmin');
    api = apiCuentas(
      () => ejemplo('GET', '/admin/cuentas/{rol}/{id}'),
      (p) =>
        p.consulta.forzar === 'true'
          ? { resultado: 'anonimizado' }
          : new ErrorFalso(409, 'staff_has_assignments', 'El personal tiene reservas asignadas', { reservas: reservasVivas })
    );
    abrir(<AdminUsersPage />, '/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: /Eliminar la cuenta/ })).getByRole('button', { name: 'Sí, eliminar cuenta' }));
    const dialogo = await screen.findByRole('dialog', { name: /tiene reservas asignadas/ });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Forzar y eliminar' }));
    await waitFor(() => expect(api!.peticiones.filter((p) => p.metodo === 'DELETE')).toHaveLength(2));
    expect(api.peticiones.filter((p) => p.metodo === 'DELETE').map((p) => p.consulta.forzar)).toEqual([undefined, 'true']);
  });
});

/* ------------------------------ PW-52 ------------------------------ */

describe('PW-52 · Requieren revisión (DEC-06)', () => {
  it('backoffice: la tarjeta del dashboard muestra el total y lleva a la lista filtrada', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/reservas': (p: PeticionRegistrada) =>
        p.consulta.requiereRevision === 'true'
          ? ejemploPagina('GET', '/admin/reservas', { requiereRevision: true }, 4)
          : ejemploPagina('GET', '/admin/reservas', {}, 30),
      'GET /admin/verificaciones': ejemploPagina('GET', '/admin/verificaciones', {}, 1),
      'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', {}, 2),
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', {}, 0),
      'GET /admin/reportes/reservas': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'reservas', filas: [] }),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', {}, 0),
      'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'ingresos' }),
    });
    abrir(<AdminDashboardPage />, '/admin/dashboard');
    const tarjeta = () => screen.getByText('Requieren revisión', { selector: '.tl' }).closest('.tile') as HTMLElement;
    await screen.findByText('Requieren revisión', { selector: '.tl' });
    await waitFor(() => expect(tarjeta()).toHaveTextContent('4'));
    fireEvent.click(tarjeta());
    expect(await screen.findByTestId('url')).toHaveTextContent('/admin/reservas?requiereRevision=true');
  });

  it('backoffice: el filtro viaja a la API y la fila y el detalle muestran el motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {
        idReserva: RESERVA,
        requiereRevision: true,
        motivoRevision: 'El personal asignado fue suspendido',
      }),
      [`GET /admin/reservas/${RESERVA}`]: ejemplo('GET', '/admin/reservas/{id}', {
        idReserva: RESERVA,
        requiereRevision: true,
        motivoRevision: 'El personal asignado fue suspendido',
      }),
      'GET /catalogo/categorias': { elementos: [] },
    });
    abrir(<AdminBookingsPage />, '/admin/reservas');
    fireEvent.click(await screen.findByRole('button', { name: 'Requieren revisión' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/reservas' && p.consulta.requiereRevision === 'true')).toBe(true));
    expect(screen.getByTestId('url')).toHaveTextContent('requiereRevision=true');
    // La fila lleva la marca «Revisar» con el motivo que dio el servidor.
    expect((await screen.findAllByText('Revisar', { selector: '.badge, .badge *' }))[0].closest('[title]')).toHaveAttribute('title', 'El personal asignado fue suspendido');
  });

  it('empresa: tarjeta en el dashboard y filtro en Reservas', async () => {
    sesionEmpresa();
    const reservas = (p: PeticionRegistrada) =>
      p.consulta.requiereRevision === 'true'
        ? ejemploPagina('GET', '/empresa/reservas', { requiereRevision: true, motivoRevision: 'Atrasada' }, 2)
        : ejemploPagina('GET', '/empresa/reservas', {}, 9);
    api = instalarApiFalsa({
      'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas'),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda', { cupos: [], sinAsignar: [] }),
      'GET /empresa/reservas': reservas,
      'GET /empresa/perfil': ejemplo('GET', '/empresa/perfil'),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
      'GET /empresa/servicios': ejemplo('GET', '/empresa/servicios'),
      'GET /empresa/personal': ejemplo('GET', '/empresa/personal'),
      'GET /empresa/cupos': ejemploPagina('GET', '/empresa/cupos'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
    });
    const { unmount } = abrir(<DashboardView />, '/empresa/dashboard');
    const tarjetaEmpresa = () => screen.getByText('Requieren revisión', { selector: '.tl' }).closest('.tile') as HTMLElement;
    await screen.findByText('Requieren revisión', { selector: '.tl' });
    await waitFor(() => expect(tarjetaEmpresa()).toHaveTextContent('2'));
    fireEvent.click(tarjetaEmpresa());
    expect(await screen.findByTestId('url')).toHaveTextContent('/empresa/reservas?requiereRevision=true');
    unmount();

    api.peticiones.length = 0;
    abrir(<BookingsListView />, '/empresa/reservas?requiereRevision=true');
    expect(await screen.findByRole('button', { name: 'Requieren revisión', pressed: true })).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.ruta === '/empresa/reservas')!.consulta.requiereRevision).toBe('true');
    expect(screen.getByText('Revisar')).toHaveAttribute('title', 'Atrasada');
  });
});
