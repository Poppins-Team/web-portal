/**
 * PW-47 a PW-49 (ORDEN-ALAN-WEB-4, X6): catálogo del backoffice con código fijo, estado y orden;
 * servicios y adicionales de la empresa con pausa, descripción propia y categorías retiradas; y el
 * nombre de la categoría congelado en reservas y reportes. Todas las peticiones pasan por
 * `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { AdminCatalogPage } from '@/features/admin/pages/AdminCatalogPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminReportsPage } from '@/features/admin/pages/AdminReportsPage';
import { ServicesCatalogView } from '@/features/services/ServicesCatalogView';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { useAuthStore } from '@/store/authStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ACTIVA = uuid(80);
const RETIRADA = uuid(81);
const SIN_OFRECER = uuid(82);
const NEVERA = uuid(83);
const PLANCHADO = uuid(84);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function MostrarUrl() {
  const { search } = useLocation();
  return <output data-testid="url">{search}</output>;
}

function abrir(pantalla: React.ReactNode, ruta = '/') {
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

/* ------------------------------- Backoffice ------------------------------- */

const categoriaAdmin = (sobre: Record<string, unknown>) => ({
  descripcion: null,
  precioReferencialCentavos: null,
  duracionReferencialMinutos: null,
  fechaCreacion: '2026-10-01T12:00:00.000Z',
  ...sobre,
});

function apiCatalogoAdmin() {
  return instalarApiFalsa({
    'GET /admin/categorias': [
      categoriaAdmin({ idCategoria: ACTIVA, nombre: 'Limpieza general', codigo: 'limpieza_general', activa: true, orden: 10 }),
      categoriaAdmin({ idCategoria: RETIRADA, nombre: 'Lavado de alfombras', codigo: 'lavado_alfombras', activa: false, orden: 20 }),
    ],
    'GET /admin/servicios-adicionales': [],
    'POST /admin/categorias': (p: PeticionRegistrada) => {
      const cuerpo = p.cuerpo as { codigo: string; nombre: string };
      if (cuerpo.codigo === 'limpieza_general') {
        return new ErrorFalso(409, 'category_code_taken', 'Ya existe una categoría con ese código');
      }
      if (cuerpo.nombre === 'Limpieza general') {
        return new ErrorFalso(409, 'category_name_taken', 'Ya existe una categoría con ese nombre');
      }
      return categoriaAdmin({ idCategoria: uuid(85), nombre: cuerpo.nombre, codigo: cuerpo.codigo, activa: true, orden: 0 });
    },
    [`PATCH /admin/categorias/${ACTIVA}`]: (p: PeticionRegistrada) =>
      categoriaAdmin({ idCategoria: ACTIVA, nombre: 'Limpieza general', codigo: 'limpieza_general', activa: true, orden: 10, ...(p.cuerpo as object) }),
  });
}

describe('PW-47 · Catálogo del backoffice: código, estado y orden', () => {
  it('muestra código, orden y estado; el filtro "Retiradas" va en la URL y no vuelve a pedir la lista', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />, '/admin/servicios');
    expect(await screen.findByText('limpieza_general')).toBeInTheDocument();
    expect(within(screen.getByText('limpieza_general').closest('tr')!).getByText('Activa')).toBeInTheDocument();
    expect(within(screen.getByText('lavado_alfombras').closest('tr')!).getByText('Retirada')).toBeInTheDocument();
    const pedidas = api.peticiones.length;

    fireEvent.change(screen.getByRole('combobox', { name: 'Estado' }), { target: { value: 'retirada' } });
    expect(await screen.findByTestId('url')).toHaveTextContent('estado=retirada');
    expect(screen.queryByText('limpieza_general')).not.toBeInTheDocument();
    expect(screen.getByText('lavado_alfombras')).toBeInTheDocument();
    expect(api.peticiones.length).toBe(pedidas);
  });

  it('el código es obligatorio al crear; viaja con estado y orden', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    await screen.findByText('limpieza_general');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nombre visible' }), { target: { value: 'Limpieza post obra' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/El código debe tener de 2 a 40 caracteres/);
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(screen.getByRole('textbox', { name: 'Código' }), { target: { value: 'post_obra' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado al crearla' }), { target: { value: 'retirada' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Orden' }), { target: { value: '30' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear categoría' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'POST')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toMatchObject({
      nombre: 'Limpieza post obra',
      codigo: 'post_obra',
      activa: false,
      orden: 30,
    });
  });

  it('409 category_code_taken y category_name_taken se muestran en el formulario', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    await screen.findByText('limpieza_general');
    const nombre = screen.getByRole('textbox', { name: 'Nombre visible' });
    const codigo = screen.getByRole('textbox', { name: 'Código' });

    fireEvent.change(nombre, { target: { value: 'Limpieza nueva' } });
    fireEvent.change(codigo, { target: { value: 'limpieza_general' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(await screen.findByText('Ya existe una categoría con ese código.')).toBeInTheDocument();
    expect(codigo).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(nombre, { target: { value: 'Limpieza general' } });
    fireEvent.change(codigo, { target: { value: 'otra_general' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear categoría' }));
    expect(await screen.findByText('Ya existe una categoría con ese nombre.')).toBeInTheDocument();
    expect(nombre).toHaveAttribute('aria-invalid', 'true');
  });

  it('al editar el código no se puede cambiar ni viaja; retirar pide confirmación y envía activa: false', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar: Limpieza general' }));
    expect(screen.queryByRole('textbox', { name: 'Código' })).not.toBeInTheDocument();
    expect(screen.getByText(/no se puede cambiar/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Orden' }), { target: { value: '5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH')).toBe(true));
    const edicion = api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo as Record<string, unknown>;
    expect(edicion.orden).toBe(5);
    expect(edicion).not.toHaveProperty('codigo');

    api.peticiones.length = 0;
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar: Limpieza general' }));
    const dialogo = await screen.findByRole('dialog', { name: /Retirar "Limpieza general"/ });
    expect(api.peticiones.some((p) => p.metodo === 'PATCH')).toBe(false);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, retirar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ activa: false });
  });
});

/* --------------------------------- Empresa --------------------------------- */

function apiServicios() {
  const servicio = (sobre: Record<string, unknown>) => ({
    idCategoria: ACTIVA,
    nombre: 'Limpieza general',
    precioCentavos: 180000,
    duracionMinutos: 180,
    precioReferencialCentavos: null,
    duracionReferencialMinutos: null,
    descripcion: null,
    activo: true,
    ...sobre,
  });
  const adicional = (sobre: Record<string, unknown>) => ({
    idServicioAdicional: NEVERA,
    nombre: 'Limpieza de nevera',
    precioCentavos: 50000,
    activo: true,
    ...sobre,
  });
  return instalarApiFalsa({
    'GET /catalogo/categorias': {
      elementos: [
        { idCategoria: ACTIVA, nombre: 'Limpieza general', descripcion: 'Limpieza de toda la casa', codigo: 'limpieza_general' },
        { idCategoria: SIN_OFRECER, nombre: 'Limpieza profunda', descripcion: null, codigo: 'limpieza_profunda' },
      ],
    },
    // "Lavado de alfombras" ya no está en el catálogo activo: es una categoría retirada.
    'GET /empresa/servicios': [
      servicio({}),
      servicio({ idCategoria: RETIRADA, nombre: 'Lavado de alfombras', precioCentavos: 90000, duracionMinutos: 60 }),
    ],
    [`PUT /empresa/servicios/${ACTIVA}`]: (p: PeticionRegistrada) => servicio({ ...(p.cuerpo as object) }),
    [`DELETE /empresa/servicios/${RETIRADA}`]: undefined,
    'GET /catalogo/servicios-adicionales': {
      elementos: [
        { idServicioAdicional: NEVERA, nombre: 'Limpieza de nevera' },
        { idServicioAdicional: PLANCHADO, nombre: 'Planchado' },
      ],
    },
    'GET /empresa/servicios-adicionales': [adicional({})],
    [`PUT /empresa/servicios-adicionales/${NEVERA}`]: (p: PeticionRegistrada) => adicional({ ...(p.cuerpo as object) }),
    [`PUT /empresa/servicios-adicionales/${PLANCHADO}`]: (p: PeticionRegistrada) =>
      adicional({ idServicioAdicional: PLANCHADO, nombre: 'Planchado', ...(p.cuerpo as object) }),
    [`DELETE /empresa/servicios-adicionales/${NEVERA}`]: undefined,
    'POST /empresa/tickets': ejemplo('POST', '/empresa/tickets', { tipo: 'solicitud_categoria', codigo: 'TCK-0042' }),
  });
}

const cuerpoDe = (metodo: string, ruta: string) =>
  api!.peticiones.filter((p) => p.metodo === metodo && p.ruta === ruta).map((p) => p.cuerpo);

describe('PW-48 · Servicios y adicionales de la empresa', () => {
  it('una categoría retirada muestra "Retirada del catálogo" y solo se puede dejar de ofrecer', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    const fila = (await screen.findByText('Lavado de alfombras')).closest('tr')!;
    expect(within(fila).getByText('Retirada del catálogo')).toBeInTheDocument();
    expect(within(fila).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(within(fila).queryByRole('switch')).not.toBeInTheDocument();
    fireEvent.click(within(fila).getByRole('button', { name: 'Dejar de ofrecer' }));
    const dialogo = await screen.findByRole('dialog', { name: /Dejar de ofrecer/ });
    expect(dialogo).toHaveTextContent(/no podrás volver a agregarlo/);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, dejar de ofrecer' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/empresa/servicios/${RETIRADA}`)).toBe(true));

    // Una categoría activa sin ofrecer sigue con su acción "Ofrecer".
    const otra = screen.getByText('Limpieza profunda').closest('tr')!;
    expect(within(otra).getByRole('button', { name: 'Ofrecer' })).toBeInTheDocument();
  });

  it('el interruptor "Pausado" envía activo y la edición guarda la descripción propia', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    fireEvent.click(await screen.findByRole('switch', { name: 'Pausado: Limpieza general' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)).toEqual([{ activo: false }]));

    const fila = screen.getByText('Limpieza general').closest('tr')!;
    fireEvent.click(within(fila).getByRole('button', { name: 'Editar' }));
    fireEvent.change(await screen.findByLabelText(/Tu descripción del servicio/), {
      target: { value: 'Incluye cocina, baños y habitaciones.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)).toHaveLength(2));
    expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)[1]).toEqual({
      precioCentavos: 180000,
      duracionMinutos: 180,
      descripcion: 'Incluye cocina, baños y habitaciones.',
    });
  });

  it('adicionales: ofrecer con precio, pausar y quitar con confirmación', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    const seccion = await screen.findByRole('region', { name: 'Servicios adicionales' });
    fireEvent.click(await within(seccion).findByRole('button', { name: 'Ofrecer: Planchado' }));
    fireEvent.change(await screen.findByLabelText(/Precio del adicional/), { target: { value: '350' } });
    const guardar = screen.getAllByRole('button', { name: 'Guardar' });
    fireEvent.click(guardar[guardar.length - 1]);
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios-adicionales/${PLANCHADO}`)).toEqual([{ precioCentavos: 35000 }]));

    fireEvent.click(within(seccion).getByRole('switch', { name: 'Pausado: Limpieza de nevera' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios-adicionales/${NEVERA}`)).toEqual([{ activo: false }]));

    fireEvent.click(within(seccion).getByRole('button', { name: 'Quitar: Limpieza de nevera' }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Quitar este adicional?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, quitar' }));
    await waitFor(() =>
      expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/empresa/servicios-adicionales/${NEVERA}`)).toBe(true)
    );
  });

  it('"Solicitar una categoría" abre un ticket solicitud_categoria', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar una categoría' }));
    fireEvent.change(await screen.findByLabelText('Nombre del servicio'), { target: { value: 'Limpieza de piscinas' } });
    fireEvent.change(screen.getByLabelText(/Qué incluye/), { target: { value: 'Aspirado y químicos para piscinas residenciales.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'POST' && p.ruta === '/empresa/tickets')).toBe(true));
    expect(api.peticiones.find((p) => p.ruta === '/empresa/tickets')!.cuerpo).toEqual({
      tipo: 'solicitud_categoria',
      descripcion: 'Categoría solicitada: Limpieza de piscinas\n\nAspirado y químicos para piscinas residenciales.',
    });
  });
});

/* ------------------------- Nombre congelado (PW-49) ------------------------- */

describe('PW-49 · Reservas y reportes muestran la categoría congelada', () => {
  it('la lista de reservas de la empresa usa el nombre de la reserva, aunque el catálogo ya no lo tenga', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      'GET /empresa/reservas': ejemploPagina('GET', '/empresa/reservas', { categoria: 'Limpieza general (nombre anterior)' }),
      // El catálogo solo alimenta el filtro "Servicio"; con el nombre actual no se reemplaza el de la reserva.
      'GET /catalogo/categorias': { elementos: [{ idCategoria: ACTIVA, nombre: 'Limpieza general', descripcion: null }] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [],
    });
    abrir(<BookingsListView />, '/empresa/reservas');
    const fila = (await screen.findByText('Limpieza general (nombre anterior)')).closest('tr')!;
    expect(within(fila).queryByText('Limpieza general')).not.toBeInTheDocument();
  });

  it('el backoffice muestra una categoría retirada en la reserva aunque ya no esté en el catálogo', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', { categoria: 'Lavado de alfombras' }),
      'GET /catalogo/categorias': { elementos: [{ idCategoria: ACTIVA, nombre: 'Limpieza general', descripcion: null }] },
    });
    abrir(<AdminBookingsPage />, '/admin/reservas');
    expect(await screen.findByText('Lavado de alfombras')).toBeInTheDocument();
  });

  it('el reporte de ingresos agrupa por el nombre congelado y lo explica', async () => {
    sesionAdmin('superadmin');
    const fila = { clave: 'Lavado de alfombras', pagos: 3, brutoCentavos: 270000, reembolsadoCentavos: 0, comisionCentavos: 27000, netoCentavos: 243000 };
    api = instalarApiFalsa({
      'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', {
        tipo: 'ingresos',
        porCategoria: [fila],
        porMetodoPago: [],
      }),
    });
    abrir(<AdminReportsPage />, '/admin/reportes');
    expect(await screen.findByText('Lavado de alfombras')).toBeInTheDocument();
    expect(screen.getByText(/con el nombre que tenía la categoría al reservarse/)).toBeInTheDocument();
  });
});
