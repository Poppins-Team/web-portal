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
import { useUIStore } from '@/store/uiStore';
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
  useUIStore.setState({ toasts: [] });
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

function apiCatalogoAdmin(extra: Record<string, unknown> = {}) {
  return instalarApiFalsa({
    'GET /admin/categorias': [
      categoriaAdmin({ idCategoria: ACTIVA, nombre: 'Limpieza general', codigo: 'limpieza_general', activa: true, orden: 10 }),
      categoriaAdmin({ idCategoria: RETIRADA, nombre: 'Lavado de alfombras', codigo: 'lavado_alfombras', activa: false, orden: 20 }),
    ],
    'GET /admin/servicios-adicionales': [
      { idServicioAdicional: NEVERA, nombre: 'Limpieza de nevera' },
      { idServicioAdicional: PLANCHADO, nombre: 'Planchado' },
    ],
    'POST /admin/servicios-adicionales': (p: PeticionRegistrada) => ({ idServicioAdicional: uuid(86), nombre: (p.cuerpo as { nombre: string }).nombre }),
    [`PATCH /admin/servicios-adicionales/${PLANCHADO}`]: (p: PeticionRegistrada) => ({ idServicioAdicional: PLANCHADO, nombre: (p.cuerpo as { nombre: string }).nombre }),
    [`DELETE /admin/servicios-adicionales/${NEVERA}`]: undefined,
    [`DELETE /admin/servicios-adicionales/${PLANCHADO}`]: undefined,
    [`PATCH /admin/categorias/${RETIRADA}`]: (p: PeticionRegistrada) =>
      categoriaAdmin({ idCategoria: RETIRADA, nombre: 'Lavado de alfombras', codigo: 'lavado_alfombras', activa: false, orden: 20, ...(p.cuerpo as object) }),
    [`DELETE /admin/categorias/${RETIRADA}`]: undefined,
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
    ...extra,
  } as never);
}

/** Los avisos que quedaron en la cola del portal (título y descripción), para comprobar los textos del HTML. */
const avisos = () => useUIStore.getState().toasts.map((t) => (t.description ? `${t.title} ${t.description}` : t.title));

describe('PW-47 · Catálogo del backoffice: código, estado y orden', () => {
  it('muestra código, orden y estado; el filtro "Retiradas" va en la URL, con sus contadores, y no vuelve a pedir la lista', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />, '/admin/servicios');
    expect(await screen.findByText('limpieza_general')).toBeInTheDocument();
    expect(within(screen.getByText('limpieza_general').closest('tr')!).getByText('Activa')).toBeInTheDocument();
    expect(within(screen.getByText('lavado_alfombras').closest('tr')!).getByText('Retirada')).toBeInTheDocument();
    // Los contadores de los chips y de las pestañas salen de la lista completa que devuelve la API.
    const chips = screen.getByRole('group', { name: 'Filtrar por estado' });
    expect(within(chips).getByRole('button', { name: /Todas/ })).toHaveTextContent('2');
    expect(within(chips).getByRole('button', { name: /Activas/ })).toHaveTextContent('1');
    expect(within(chips).getByRole('button', { name: /Retiradas/ })).toHaveTextContent('1');
    const pedidas = api.peticiones.length;

    fireEvent.click(within(chips).getByRole('button', { name: /Retiradas/ }));
    expect(await screen.findByTestId('url')).toHaveTextContent('estado=retirada');
    expect(screen.queryByText('limpieza_general')).not.toBeInTheDocument();
    expect(screen.getByText('lavado_alfombras')).toBeInTheDocument();
    expect(api.peticiones.length).toBe(pedidas);
  });

  it('el código es obligatorio al crear; nace retirada y viaja con estado y orden', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    await screen.findByText('limpieza_general');
    fireEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }));
    const panel = await screen.findByRole('dialog', { name: 'Nueva categoría' });
    fireEvent.change(within(panel).getByLabelText('Nombre visible'), { target: { value: 'Limpieza post obra' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear categoría' }));
    expect(await within(panel).findByText('Revisa los campos marcados.')).toBeInTheDocument();
    expect(within(panel).getByLabelText('Código')).toHaveClass('err');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    // Un código con mayúsculas o espacios no pasa el patrón del contrato.
    fireEvent.change(within(panel).getByLabelText('Código'), { target: { value: 'Post Obra' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear categoría' }));
    expect(within(panel).getByLabelText('Código')).toHaveClass('err');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(within(panel).getByLabelText('Código'), { target: { value: 'post_obra' } });
    fireEvent.change(within(panel).getByLabelText('Orden'), { target: { value: '30' } });
    expect(within(panel).getByLabelText('Estado al crearla')).toHaveValue('ret');
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear categoría' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'POST')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toMatchObject({
      nombre: 'Limpieza post obra',
      codigo: 'post_obra',
      activa: false,
      orden: 30,
    });
    expect(avisos()).toContain('Creamos la categoría.');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nueva categoría' })).not.toBeInTheDocument());
  });

  it('409 category_code_taken y category_name_taken se muestran en el panel', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    await screen.findByText('limpieza_general');
    fireEvent.click(screen.getByRole('button', { name: 'Nueva categoría' }));
    const panel = await screen.findByRole('dialog', { name: 'Nueva categoría' });
    const nombre = within(panel).getByLabelText('Nombre visible');
    const codigo = within(panel).getByLabelText('Código');

    fireEvent.change(nombre, { target: { value: 'Limpieza nueva' } });
    fireEvent.change(codigo, { target: { value: 'limpieza_general' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear categoría' }));
    expect(await within(panel).findByText('Ya existe una categoría con ese código.')).toBeInTheDocument();
    expect(codigo).toHaveAttribute('aria-invalid', 'true');

    fireEvent.change(nombre, { target: { value: 'Limpieza general' } });
    fireEvent.change(codigo, { target: { value: 'otra_general' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear categoría' }));
    expect(await within(panel).findByText('Ya existe una categoría con ese nombre.')).toBeInTheDocument();
    expect(nombre).toHaveAttribute('aria-invalid', 'true');
    // El panel sigue abierto con lo que escribió la persona.
    expect(nombre).toHaveValue('Limpieza general');
  });

  it('al editar el código no se puede cambiar ni viaja, y no hay campo de motivo: solo la nota de la bitácora', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar: Limpieza general' }));
    const panel = await screen.findByRole('dialog', { name: 'Editar Limpieza general' });
    expect(within(panel).queryByLabelText('Código')).not.toBeInTheDocument();
    expect(within(panel).getByText('Código limpieza_general · no se puede cambiar')).toBeInTheDocument();
    // El contrato no acepta `motivo` en estas operaciones (decisión de Randy): nota fija, sin campo.
    expect(within(panel).queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    expect(within(panel).getByText('Este cambio queda registrado en la bitácora.')).toBeInTheDocument();
    fireEvent.change(within(panel).getByLabelText('Orden'), { target: { value: '5' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH')).toBe(true));
    const edicion = api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo as Record<string, unknown>;
    expect(edicion.orden).toBe(5);
    expect(edicion).not.toHaveProperty('codigo');
    expect(edicion).not.toHaveProperty('motivo');
    expect(avisos()).toContain('Guardamos la categoría.');
  });

  it('retirar pide confirmación y envía activa: false; reactivar envía activa: true', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Retirar: Limpieza general' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Retirar Limpieza general' });
    expect(dialogo).toHaveTextContent('Los hogares dejan de verla y las empresas no pueden ofrecerla. Las reservas hechas se mantienen.');
    expect(api.peticiones.some((p) => p.metodo === 'PATCH')).toBe(false);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Retirar del catálogo' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ activa: false });
    expect(avisos()).toContain('Limpieza general quedó retirada.');

    api.peticiones.length = 0;
    fireEvent.click(await screen.findByRole('button', { name: 'Reactivar: Lavado de alfombras' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Reactivar Lavado de alfombras' })).getByRole('button', { name: 'Reactivar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH' && p.ruta === `/admin/categorias/${RETIRADA}`)).toBe(true));
    expect(api.peticiones.find((p) => p.ruta === `/admin/categorias/${RETIRADA}`)!.cuerpo).toEqual({ activa: true });
  });

  it('eliminar solo se permite en una categoría retirada; si está en uso (409) avisa y la deja', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />);
    const activa = await screen.findByRole('button', { name: 'Eliminar: Limpieza general' });
    expect(activa).toBeDisabled();
    expect(activa).toHaveAttribute('title', 'Retírala primero. Solo se borra si ninguna empresa ni reserva la usó.');

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar: Lavado de alfombras' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Eliminar Lavado de alfombras' });
    expect(dialogo).toHaveTextContent('Solo se borra si ninguna empresa, reserva ni personal la usa. No se puede deshacer.');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/admin/categorias/${RETIRADA}`)).toBe(true));
    expect(avisos()).toContain('Eliminamos la categoría.');

    // Una categoría en uso: la API responde 409 `in_use`.
    cleanup();
    api.restaurar();
    api = apiCatalogoAdmin({ [`DELETE /admin/categorias/${RETIRADA}`]: new ErrorFalso(409, 'in_use', 'La categoría está en uso') });
    abrir(<AdminCatalogPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar: Lavado de alfombras' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Eliminar Lavado de alfombras' })).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(avisos()).toContain('Está en uso y no se puede eliminar. Retírala del catálogo en su lugar.'));
    expect(screen.getByText('lavado_alfombras')).toBeInTheDocument();
  });
});

describe('PW-89 · Catálogo del backoffice: pestañas, adicionales y permisos', () => {
  it('la pestaña va en la URL (?tab=) y el ?vista= anterior sigue funcionando', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />, '/admin/servicios?vista=adicionales');
    expect(await screen.findByRole('button', { name: 'Nuevo adicional' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Adicionales/ })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: /Categorías/ }));
    expect(await screen.findByRole('button', { name: 'Nueva categoría' })).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('tab=categorias');
    // Los conteos y los contadores de las pestañas son los de la lista completa.
    expect(screen.getByText('Categorías activas').previousSibling).toHaveTextContent('1');
    expect(screen.getByRole('tab', { name: /Adicionales/ })).toHaveTextContent('2');
  });

  it('adicionales: busca sin repetir peticiones, crea y renombra con el nombre repetido avisado antes de enviar', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin();
    abrir(<AdminCatalogPage />, '/admin/servicios?tab=adicionales');
    expect(await screen.findByText('Limpieza de nevera')).toBeInTheDocument();
    const pedidas = api.peticiones.length;

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar adicionales' }), { target: { value: 'plan' } });
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('q=plan'));
    expect(screen.queryByText('Limpieza de nevera')).not.toBeInTheDocument();
    expect(screen.getByText('Plan').tagName).toBe('MARK');
    expect(api.peticiones.length).toBe(pedidas);
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    await waitFor(() => expect(screen.getByText('Limpieza de nevera')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo adicional' }));
    const nuevo = await screen.findByRole('dialog', { name: 'Nuevo adicional' });
    fireEvent.change(within(nuevo).getByLabelText('Nombre del adicional'), { target: { value: 'limpieza de nevera' } });
    fireEvent.click(within(nuevo).getByRole('button', { name: 'Crear adicional' }));
    expect(await within(nuevo).findByText('Ya existe un adicional con ese nombre.')).toBeInTheDocument();
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);
    fireEvent.change(within(nuevo).getByLabelText('Nombre del adicional'), { target: { value: 'Limpieza de horno' } });
    fireEvent.click(within(nuevo).getByRole('button', { name: 'Crear adicional' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'POST' && p.ruta === '/admin/servicios-adicionales')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toEqual({ nombre: 'Limpieza de horno' });
    expect(avisos()).toContain('Creamos el adicional.');

    fireEvent.click(await screen.findByRole('button', { name: 'Renombrar: Planchado' }));
    const renombrar = await screen.findByRole('dialog', { name: 'Renombrar adicional' });
    expect(renombrar).toHaveTextContent('Hoy: Planchado');
    fireEvent.change(within(renombrar).getByLabelText('Nombre del adicional'), { target: { value: 'Planchado de ropa' } });
    fireEvent.click(within(renombrar).getByRole('button', { name: 'Guardar nombre' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH' && p.ruta === `/admin/servicios-adicionales/${PLANCHADO}`)).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ nombre: 'Planchado de ropa' });
    expect(avisos()).toContain('Renombramos el adicional.');
  });

  it('eliminar un adicional lo borra; si está en uso (409 in_use) abre «No se puede borrar» y no lo quita', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin({ [`DELETE /admin/servicios-adicionales/${NEVERA}`]: new ErrorFalso(409, 'in_use', 'El adicional está en uso') });
    abrir(<AdminCatalogPage />, '/admin/servicios?tab=adicionales');
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar: Limpieza de nevera' }));
    const confirmar = await screen.findByRole('dialog', { name: 'Eliminar Limpieza de nevera' });
    fireEvent.click(within(confirmar).getByRole('button', { name: 'Eliminar' }));
    const aviso = await screen.findByRole('dialog', { name: 'No se puede borrar Limpieza de nevera' });
    expect(aviso).toHaveTextContent('Hay empresas que lo ofrecen o reservas que lo incluyen. Un adicional solo se borra si nadie lo usó.');
    fireEvent.click(within(aviso).getByRole('button', { name: 'Entendido' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Limpieza de nevera')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Eliminar: Planchado' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Eliminar Planchado' })).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/admin/servicios-adicionales/${PLANCHADO}`)).toBe(true));
    expect(avisos()).toContain('Eliminamos el adicional.');
  });

  it('sin manage_catalog (soporte y finanzas) no hay ningún botón de escritura', async () => {
    for (const nivel of ['soporte', 'finanzas'] as const) {
      sesionAdmin(nivel);
      api = apiCatalogoAdmin();
      abrir(<AdminCatalogPage />);
      await screen.findByText('limpieza_general');
      expect(screen.queryByRole('button', { name: 'Nueva categoría' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^(Editar|Retirar|Reactivar|Eliminar):/ })).not.toBeInTheDocument();
      // Sectores es de otra capacidad (`manage_sectors`): tampoco aparece sin ella.
      expect(screen.queryByRole('tab', { name: /Sectores/ })).not.toBeInTheDocument();
      cleanup();
      api.restaurar();
    }
  });

  it('si la API falla muestra el error con Reintentar, no ceros ni una lista vacía', async () => {
    sesionAdmin('superadmin');
    api = apiCatalogoAdmin({ 'GET /admin/categorias': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    abrir(<AdminCatalogPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Falla temporal|No se pudo cargar el catálogo/);
    expect(screen.queryByText('Categorías activas')).not.toBeInTheDocument();
    api.restaurar();
    api = apiCatalogoAdmin();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('limpieza_general')).toBeInTheDocument();
  });
});

/* --------------------------------- Empresa --------------------------------- */

function apiServicios(extra: Record<string, unknown> = {}) {
  const servicio = (sobre: Record<string, unknown>) => ({
    idCategoria: ACTIVA,
    nombre: 'Limpieza general',
    precioCentavos: 180000,
    duracionMinutos: 180,
    precioReferencialCentavos: 200000,
    duracionReferencialMinutos: 120,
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
        { idCategoria: ACTIVA, nombre: 'Limpieza general', descripcion: 'Limpieza de toda la casa', codigo: 'limpieza_general', precioReferencialCentavos: 200000, duracionReferencialMinutos: 120 },
        { idCategoria: SIN_OFRECER, nombre: 'Limpieza profunda', descripcion: 'Cocina, baños y áreas de difícil acceso', codigo: 'limpieza_profunda', precioReferencialCentavos: 600000, duracionReferencialMinutos: 300 },
      ],
    },
    // "Lavado de alfombras" ya no está en el catálogo activo: es una categoría retirada.
    'GET /empresa/servicios': [
      servicio({}),
      servicio({ idCategoria: RETIRADA, nombre: 'Lavado de alfombras', precioCentavos: 90000, duracionMinutos: 60, precioReferencialCentavos: null, duracionReferencialMinutos: null }),
    ],
    [`PUT /empresa/servicios/${ACTIVA}`]: (p: PeticionRegistrada) => servicio({ ...(p.cuerpo as object) }),
    [`PUT /empresa/servicios/${SIN_OFRECER}`]: (p: PeticionRegistrada) => servicio({ idCategoria: SIN_OFRECER, nombre: 'Limpieza profunda', ...(p.cuerpo as object) }),
    [`DELETE /empresa/servicios/${ACTIVA}`]: undefined,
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
    ...extra,
  } as never);
}

const cuerpoDe = (metodo: string, ruta: string) =>
  api!.peticiones.filter((p) => p.metodo === metodo && p.ruta === ruta).map((p) => p.cuerpo);

/** La tarjeta de un servicio, por el título de su cabecera. */
const tarjeta = (nombre: string) => screen.getByRole('heading', { name: nombre }).closest('section')!;

describe('PW-48 · Servicios y adicionales de la empresa', () => {
  it('una categoría retirada muestra "Retirada del catálogo" y solo se puede dejar de ofrecer', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    await screen.findByRole('heading', { name: 'Lavado de alfombras' });
    const retirada = tarjeta('Lavado de alfombras');
    expect(within(retirada).getByText('Retirada del catálogo')).toBeInTheDocument();
    expect(within(retirada).queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(within(retirada).queryByRole('switch')).not.toBeInTheDocument();
    fireEvent.click(within(retirada).getByRole('button', { name: /Dejar de ofrecer/ }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Dejar de ofrecer este servicio?' });
    expect(dialogo).toHaveTextContent(/Lavado de alfombras deja de aparecer a los hogares/);
    expect(dialogo).toHaveTextContent(/no podrás volver a ofrecerlo/);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, dejar de ofrecer' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/empresa/servicios/${RETIRADA}`)).toBe(true));
    expect(avisos()).toContain('Dejaste de ofrecer el servicio.');

    // Una categoría activa sin ofrecer sigue con su acción "Ofrecer este servicio".
    expect(within(tarjeta('Limpieza profunda')).getByRole('button', { name: /Ofrecer este servicio/ })).toBeInTheDocument();
  });

  it('el interruptor "Pausado" envía activo y la edición guarda la descripción propia', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    fireEvent.click(await screen.findByRole('switch', { name: 'Pausado: Limpieza general' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)).toEqual([{ activo: false }]));
    expect(avisos()).toContain('Limpieza general queda pausado.');

    fireEvent.click(within(tarjeta('Limpieza general')).getByRole('button', { name: /Editar precio y duración/ }));
    const panel = await screen.findByRole('dialog', { name: 'Editar Limpieza general' });
    expect(panel).toHaveTextContent('Precio sin ITBIS: los hogares ven el total con ITBIS al reservar');
    expect(panel).toHaveTextContent('Las reservas ya hechas conservan su precio.');
    fireEvent.change(within(panel).getByLabelText(/Tu descripción del servicio/), {
      target: { value: 'Incluye cocina, baños y habitaciones.' },
    });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)).toHaveLength(2));
    expect(cuerpoDe('PUT', `/empresa/servicios/${ACTIVA}`)[1]).toEqual({
      precioCentavos: 180000,
      duracionMinutos: 180,
      descripcion: 'Incluye cocina, baños y habitaciones.',
    });
    expect(avisos()).toContain('Guardamos Limpieza general.');
  });

  it('adicionales: ofrecer con precio, pausar y quitar con confirmación', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    const seccion = await screen.findByRole('region', { name: 'Servicios adicionales' });
    fireEvent.click(await within(seccion).findByRole('button', { name: 'Ofrecer: Planchado' }));
    const panel = await screen.findByRole('dialog', { name: 'Ofrecer Planchado' });
    expect(panel).toHaveTextContent('Las reservas ya hechas conservan el precio anterior.');
    fireEvent.change(within(panel).getByLabelText('Precio (RD$, sin ITBIS)'), { target: { value: '350' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Ofrecer adicional' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios-adicionales/${PLANCHADO}`)).toEqual([{ precioCentavos: 35000 }]));
    expect(avisos()).toContain('Guardamos Planchado.');

    fireEvent.click(within(seccion).getByRole('switch', { name: 'Pausar Limpieza de nevera' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios-adicionales/${NEVERA}`)).toEqual([{ activo: false }]));
    expect(avisos()).toContain('Limpieza de nevera queda pausado.');

    fireEvent.click(within(seccion).getByRole('button', { name: 'Quitar: Limpieza de nevera' }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Dejar de ofrecer Limpieza de nevera?' });
    expect(dialogo).toHaveTextContent('Los hogares dejan de verlo al reservar. Las reservas ya hechas lo conservan.');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Dejar de ofrecer' }));
    await waitFor(() =>
      expect(api!.peticiones.some((p) => p.metodo === 'DELETE' && p.ruta === `/empresa/servicios-adicionales/${NEVERA}`)).toBe(true)
    );
    expect(avisos()).toContain('Dejaste de ofrecer Limpieza de nevera.');
  });

  it('"Solicitar una categoría" abre un ticket solicitud_categoria', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar una categoría' }));
    const panel = await screen.findByRole('dialog', { name: 'Solicitar una categoría' });
    expect(panel).toHaveTextContent('Poppins revisa la solicitud y te responde por un ticket');
    // Con los campos vacíos no se envía nada.
    fireEvent.click(within(panel).getByRole('button', { name: 'Enviar solicitud' }));
    expect(within(panel).getByLabelText('Nombre del servicio')).toHaveClass('err');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(within(panel).getByLabelText('Nombre del servicio'), { target: { value: 'Limpieza de piscinas' } });
    fireEvent.change(within(panel).getByLabelText(/Qué incluye/), { target: { value: 'Aspirado y químicos para piscinas residenciales.' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Enviar solicitud' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'POST' && p.ruta === '/empresa/tickets')).toBe(true));
    expect(api.peticiones.find((p) => p.ruta === '/empresa/tickets')!.cuerpo).toEqual({
      tipo: 'solicitud_categoria',
      descripcion: 'Categoría solicitada: Limpieza de piscinas\n\nAspirado y químicos para piscinas residenciales.',
    });
    expect(avisos()).toContain('Enviamos la solicitud. La verás en Tickets.');
  });
});

describe('PW-90 · Servicios de la empresa: referencia de Poppins (BE-005), conteos y validación', () => {
  it('muestra la referencia de cada categoría (ofrecida, sin ofrecer y retirada) y los conteos del encabezado', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    await screen.findByRole('heading', { name: 'Limpieza general' });
    expect(tarjeta('Limpieza general')).toHaveTextContent('Referencia de Poppins: RD$2,000.00 · 2 h');
    expect(tarjeta('Limpieza general')).toHaveTextContent('RD$1,800.00');
    expect(tarjeta('Limpieza general')).toHaveTextContent('3 h');
    // Sin ofrecer: la referencia sale del catálogo.
    expect(tarjeta('Limpieza profunda')).toHaveTextContent('Referencia de Poppins: RD$6,000.00 · 5 h');
    // Una categoría que el catálogo ya no define muestra «—», nunca cero.
    expect(tarjeta('Lavado de alfombras')).toHaveTextContent('Referencia de Poppins: — · —');

    const conteo = (etiqueta: string) => screen.getByText(etiqueta).previousSibling;
    expect(conteo('Servicios ofrecidos')).toHaveTextContent('1');
    expect(conteo('Pausados')).toHaveTextContent('0');
    expect(conteo('No ofrecidos')).toHaveTextContent('1');
    await waitFor(() => expect(conteo('Adicionales ofrecidos')).toHaveTextContent('1'));
  });

  it('el panel de ofrecer muestra la referencia y valida precio y duración antes de enviar', async () => {
    sesionEmpresa();
    api = apiServicios();
    abrir(<ServicesCatalogView />);
    fireEvent.click(await screen.findByRole('button', { name: /Ofrecer este servicio: Limpieza profunda/ }));
    const panel = await screen.findByRole('dialog', { name: 'Ofrecer Limpieza profunda' });
    expect(panel).toHaveTextContent('Referencia de Poppins: RD$6,000.00 · 5 h');
    // Vacío: lo marca el panel y no se envía.
    fireEvent.click(within(panel).getByRole('button', { name: 'Ofrecer servicio' }));
    expect(within(panel).getByLabelText('Precio base (RD$, sin ITBIS)')).toHaveClass('err');
    // Duración por debajo del mínimo del contrato.
    fireEvent.change(within(panel).getByLabelText('Precio base (RD$, sin ITBIS)'), { target: { value: '4500' } });
    fireEvent.change(within(panel).getByLabelText(/Duración/), { target: { value: '10' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Ofrecer servicio' }));
    expect(await within(panel).findByText('La duración debe ser de 15 a 1440 minutos.')).toBeInTheDocument();
    expect(api.peticiones.some((p) => p.metodo === 'PUT')).toBe(false);

    fireEvent.change(within(panel).getByLabelText(/Duración/), { target: { value: '240' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Ofrecer servicio' }));
    await waitFor(() => expect(cuerpoDe('PUT', `/empresa/servicios/${SIN_OFRECER}`)).toHaveLength(1));
    expect(cuerpoDe('PUT', `/empresa/servicios/${SIN_OFRECER}`)[0]).toEqual({ precioCentavos: 450000, duracionMinutos: 240, descripcion: null });
  });

  it('un error de la API se muestra en el panel y no lo cierra; "Dejar de ofrecer" confirma antes de borrar', async () => {
    sesionEmpresa();
    api = apiServicios({ [`PUT /empresa/servicios/${ACTIVA}`]: new ErrorFalso(409, 'booking_conflict', 'Hay reservas pendientes con este servicio') });
    abrir(<ServicesCatalogView />);
    await screen.findByRole('heading', { name: 'Limpieza general' });
    fireEvent.click(within(tarjeta('Limpieza general')).getByRole('button', { name: /Editar precio y duración/ }));
    const panel = await screen.findByRole('dialog', { name: 'Editar Limpieza general' });
    fireEvent.change(within(panel).getByLabelText('Precio base (RD$, sin ITBIS)'), { target: { value: '2000' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar' }));
    expect(await within(panel).findByRole('alert')).toHaveTextContent('Hay reservas pendientes con este servicio');
    expect(screen.getByRole('dialog', { name: 'Editar Limpieza general' })).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('button', { name: 'Cancelar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Descartar cambios' }));

    fireEvent.click(within(tarjeta('Limpieza general')).getByRole('button', { name: /Dejar de ofrecer/ }));
    const dialogo = await screen.findByRole('dialog', { name: '¿Dejar de ofrecer este servicio?' });
    expect(api.peticiones.some((p) => p.metodo === 'DELETE')).toBe(false);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(api.peticiones.some((p) => p.metodo === 'DELETE')).toBe(false);
  });

  it('si el catálogo falla muestra el error con Reintentar, no ceros ni tarjetas vacías', async () => {
    sesionEmpresa();
    api = apiServicios({ 'GET /empresa/servicios': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    abrir(<ServicesCatalogView />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Falla temporal|No fue posible/);
    expect(screen.queryByText('Servicios ofrecidos')).not.toBeInTheDocument();
    api.restaurar();
    api = apiServicios();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { name: 'Limpieza general' })).toBeInTheDocument();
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
    // El nombre sale en la tabla «Por categoría» y como etiqueta del gráfico «Bruto por categoría».
    expect((await screen.findAllByText('Lavado de alfombras')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/con el nombre que tenía la categoría al reservarse/)).toBeInTheDocument();
  });
});
