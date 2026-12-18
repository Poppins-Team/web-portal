/**
 * M15 · Configuración (administrador): Parámetros de cobro (V01), Sectores (V02) y SLA de soporte (V03) con sus paneles P06 a P09.
 * Reemplaza a PW-55 (Backoffice → Catálogo → Sectores), que probaba la pestaña de Catálogo y el panel de detalle de antes; los casos de
 * lista del servidor, alta, edición, desactivar y eliminar con motivo siguen cubiertos aquí. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { AdminConfiguracionPage } from '@/features/admin/configuracion/AdminConfiguracionPage';
import { AdminCatalogPage } from '@/features/admin/pages/AdminCatalogPage';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const NACO = uuid(90);
const PIANTINI = uuid(91);
const JARDINES = uuid(92);
const NUEVO = uuid(93);
const MOTIVO = 'Lo piden las empresas de la zona';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => useUIStore.setState({ toasts: [] }));
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);
const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

function Marco() {
  const { pathname, search } = useLocation();
  return (
    <>
      <Outlet />
      <output data-testid="url">{pathname + search}</output>
    </>
  );
}

function abrir(ruta: string) {
  const router = createMemoryRouter(
    [
      {
        element: <Marco />,
        children: [
          { path: '/admin/configuracion', element: <AdminConfiguracionPage /> },
          { path: '/admin/servicios', element: <AdminCatalogPage /> },
        ],
      },
    ],
    { initialEntries: [ruta] }
  );
  render(<RouterProvider router={router} />);
  return router;
}
const urlActual = () => screen.getByTestId('url').textContent ?? '';

interface SectorFalso {
  idSector: string;
  nombre: string;
  provincia: string;
  activo: boolean;
  fechaCreacion: string;
}

const CONFIG = {
  comisionPorDefecto: 15,
  itbis: 18,
  penalidadConfirmada: 15,
  penalidadEnCamino: 30,
  toleranciaPuntualidadMinutos: 15,
  slaHoras: { alta: 4, media: 24, baja: null },
  fechaActualizacion: '2026-11-27T14:00:00.000Z',
};

/** Configuración y catálogo de sectores en memoria: el filtro y la paginación los hace el «servidor», nunca el navegador. */
function apiConfiguracion(opciones: { enUso?: string[]; rechazarConfig?: boolean } = {}) {
  const config = { ...CONFIG, slaHoras: { ...CONFIG.slaHoras } };
  const sectores: SectorFalso[] = [
    { idSector: NACO, nombre: 'Naco', provincia: 'Distrito Nacional', activo: true, fechaCreacion: '2026-11-01T10:00:00.000Z' },
    { idSector: PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional', activo: true, fechaCreacion: '2026-11-02T10:00:00.000Z' },
    { idSector: JARDINES, nombre: 'Los Jardines', provincia: 'Santiago', activo: false, fechaCreacion: '2026-11-03T10:00:00.000Z' },
  ];
  const buscar = (id: string) => sectores.find((s) => s.idSector === id)!;
  const repetido = (nombre: string, provincia: string, salvo?: string) =>
    sectores.some((s) => s.idSector !== salvo && s.nombre.toLowerCase() === nombre.toLowerCase() && s.provincia === provincia);
  const REPETIDO = new ErrorFalso(409, 'sector_name_taken', 'Ya existe un sector con ese nombre en esa provincia');
  const EN_USO = new ErrorFalso(409, 'has_history', 'El sector está en uso');

  const porId: Record<string, (p: PeticionRegistrada) => unknown> = {};
  for (const id of [NACO, PIANTINI, JARDINES, NUEVO]) {
    porId[`PATCH /admin/sectores/${id}`] = (p) => {
      const cambios: Partial<SectorFalso> & { motivo?: string } = { ...(p.cuerpo as object) };
      delete cambios.motivo;
      const s = buscar(id);
      if (cambios.nombre && repetido(cambios.nombre, cambios.provincia ?? s.provincia, id)) return REPETIDO;
      Object.assign(s, cambios);
      return s;
    };
    porId[`DELETE /admin/sectores/${id}`] = () => {
      if (opciones.enUso?.includes(id)) return EN_USO;
      sectores.splice(sectores.indexOf(buscar(id)), 1);
      return undefined;
    };
  }

  const servidor = instalarApiFalsa({
    'GET /admin/configuracion': () => ejemplo('GET', '/admin/configuracion', config),
    'PATCH /admin/configuracion': (p: PeticionRegistrada) => {
      if (opciones.rechazarConfig) return new ErrorFalso(403, 'forbidden', 'Sin permiso');
      const cuerpo = p.cuerpo as Partial<typeof CONFIG>;
      Object.assign(config, cuerpo, { fechaActualizacion: '2026-12-18T15:00:00.000Z' });
      return ejemplo('PATCH', '/admin/configuracion', config);
    },
    'GET /catalogo/sectores': () => ({
      elementos: sectores.filter((s) => s.activo).map(({ idSector, nombre, provincia }) => ({ idSector, nombre, provincia })),
    }),
    'GET /admin/sectores': (p: PeticionRegistrada) => {
      const { q, provincia, activo, pagina = '1', limite = '25' } = p.consulta;
      const filtrados = sectores.filter(
        (s) =>
          (!q || s.nombre.toLowerCase().includes(q.toLowerCase())) &&
          (!provincia || s.provincia === provincia) &&
          (!activo || String(s.activo) === activo)
      );
      const desde = (Number(pagina) - 1) * Number(limite);
      return { elementos: filtrados.slice(desde, desde + Number(limite)), pagina: Number(pagina), limite: Number(limite), total: filtrados.length };
    },
    'POST /admin/sectores': (p: PeticionRegistrada) => {
      const { nombre, provincia } = p.cuerpo as { nombre: string; provincia: string };
      if (repetido(nombre, provincia)) return REPETIDO;
      const nuevo = { idSector: NUEVO, nombre, provincia, activo: true, fechaCreacion: '2026-12-10T10:00:00.000Z' };
      sectores.push(nuevo);
      return nuevo;
    },
    'GET /admin/categorias': [],
    'GET /admin/servicios-adicionales': [],
    ...porId,
  });
  return servidor;
}

const filas = () =>
  screen
    .queryAllByRole('row')
    .slice(1)
    .map((f) => within(f).getAllByRole('cell')[0].textContent);
const consultasLista = () => peticiones('GET', '/admin/sectores').map((p) => p.consulta);
const campo = (etiqueta: string) => screen.getByLabelText(etiqueta) as HTMLInputElement;
const guardar = () => screen.getByRole('button', { name: 'Guardar cambios' });

describe('M15-V01 · Parámetros de cobro', () => {
  it('muestra los valores del servidor, «Guardar cambios» espera cambios y confirma con la nota de la bitácora antes de enviar (sin motivo)', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion();
    abrir('/admin/configuracion');
    await waitFor(() => expect(campo('Comisión general (%)').value).toBe('15'));
    expect(campo('ITBIS (%)').value).toBe('18');
    expect(campo('Reserva confirmada (%)').value).toBe('15');
    expect(campo('Con el personal en camino (%)').value).toBe('30');
    expect(campo('Tolerancia de puntualidad (minutos)').value).toBe('15');
    expect(screen.getByText(/Última actualización/)).toBeInTheDocument();
    expect(guardar()).toBeDisabled();

    fireEvent.change(campo('Comisión general (%)'), { target: { value: '12.5' } });
    fireEvent.change(campo('Con el personal en camino (%)'), { target: { value: '25' } });
    expect(guardar()).toBeEnabled();
    expect(screen.getByText('Cambios sin guardar')).toHaveClass('on');

    fireEvent.click(guardar());
    const dialogo = await screen.findByRole('dialog', { name: '¿Guardar los parámetros de cobro?' });
    expect(within(dialogo).getByText(/Este cambio queda registrado en la bitácora\./)).toBeInTheDocument();
    expect(within(dialogo).queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(peticiones('PATCH', '/admin/configuracion')).toHaveLength(1));
    // Solo viajan los parámetros de esta pestaña, y el contrato de la operación no lleva `motivo`.
    expect(peticiones('PATCH', '/admin/configuracion')[0].cuerpo).toEqual({
      comisionPorDefecto: 12.5,
      itbis: 18,
      penalidadConfirmada: 15,
      penalidadEnCamino: 25,
      toleranciaPuntualidadMinutos: 15,
    });
    await waitFor(() => expect(avisos()).toContain('Parámetros guardados.'));
    await waitFor(() => expect(guardar()).toBeDisabled());
    expect(campo('Comisión general (%)').value).toBe('12.5');
  });

  it('cancelar la confirmación no envía nada; un valor fuera del contrato se marca y no abre la confirmación', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion();
    abrir('/admin/configuracion');
    await waitFor(() => expect(campo('ITBIS (%)').value).toBe('18'));

    fireEvent.change(campo('ITBIS (%)'), { target: { value: '180' } });
    fireEvent.click(guardar());
    expect(await screen.findByText('Escribe un número entre 0 y 100.')).toBeInTheDocument();
    expect(campo('ITBIS (%)')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.change(campo('ITBIS (%)'), { target: { value: '16' } });
    fireEvent.change(campo('Tolerancia de puntualidad (minutos)'), { target: { value: '7.5' } });
    fireEvent.click(guardar());
    expect(await screen.findByText('Escribe un número entero entre 0 y 1440.')).toBeInTheDocument();

    fireEvent.change(campo('Tolerancia de puntualidad (minutos)'), { target: { value: '10' } });
    fireEvent.click(guardar());
    const dialogo = await screen.findByRole('dialog', { name: '¿Guardar los parámetros de cobro?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(peticiones('PATCH')).toHaveLength(0);
  });

  it('si el servidor rechaza el guardado, lo dice y conserva lo escrito', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion({ rechazarConfig: true });
    abrir('/admin/configuracion');
    await waitFor(() => expect(campo('ITBIS (%)').value).toBe('18'));
    fireEvent.change(campo('ITBIS (%)'), { target: { value: '16' } });
    fireEvent.click(guardar());
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(avisos()).toContain('Tu nivel de acceso no permite esta acción.'));
    expect(campo('ITBIS (%)').value).toBe('16');
    expect(guardar()).toBeEnabled();
  });

  it('sin edit_settings (operaciones) los campos se ven pero no hay botón de guardar', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/configuracion');
    await waitFor(() => expect(campo('Comisión general (%)').value).toBe('15'));
    expect(campo('Comisión general (%)')).toHaveAttribute('readonly');
    expect(screen.getByText('Solo lectura')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });
});

describe('M15-V03 · SLA de soporte', () => {
  it('vacío es «sin SLA» (null); guarda solo slaHoras y con la misma confirmación', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sla');
    await waitFor(() => expect(campo('Prioridad alta').value).toBe('4'));
    expect(campo('Prioridad media').value).toBe('24');
    expect(campo('Prioridad baja').value).toBe('');
    expect(campo('Prioridad baja')).toHaveAttribute('placeholder', 'Sin SLA');

    fireEvent.change(campo('Prioridad alta'), { target: { value: '' } });
    fireEvent.change(campo('Prioridad baja'), { target: { value: '72' } });
    fireEvent.click(guardar());
    const dialogo = await screen.findByRole('dialog', { name: '¿Guardar el SLA de soporte?' });
    expect(within(dialogo).getByText(/Este cambio queda registrado en la bitácora\./)).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(peticiones('PATCH', '/admin/configuracion')).toHaveLength(1));
    expect(peticiones('PATCH', '/admin/configuracion')[0].cuerpo).toEqual({ slaHoras: { alta: null, media: 24, baja: 72 } });
    await waitFor(() => expect(avisos()).toContain('SLA guardado.'));
  });

  it('horas fuera del contrato (más de 8760 o 0) se marcan y no se envían', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sla');
    await waitFor(() => expect(campo('Prioridad alta').value).toBe('4'));
    fireEvent.change(campo('Prioridad alta'), { target: { value: '9000' } });
    fireEvent.change(campo('Prioridad media'), { target: { value: '0' } });
    fireEvent.click(guardar());
    expect(await screen.findAllByText('Escribe las horas (hasta 8760) o déjalo vacío.')).toHaveLength(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);
  });
});

describe('M15-V02 · Sectores: lista, permisos y paneles', () => {
  it('lista del servidor con chips y cantidad reales; búsqueda, provincia y estado viajan en la consulta y en la URL', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toEqual(['Naco', 'Piantini', 'Los Jardines']));
    expect(screen.getByRole('tab', { name: /Sectores/ })).toHaveTextContent('3');
    await waitFor(() => expect(screen.getByRole('button', { name: /Activos/ })).toHaveTextContent('2'));
    expect(screen.getByRole('button', { name: /Desactivados/ })).toHaveTextContent('1');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar sectores' }), { target: { value: 'pian' } });
    await waitFor(() => expect(filas()).toEqual(['Piantini']));
    expect(urlActual()).toContain('q=pian');
    expect(consultasLista()[consultasLista().length - 1]).toMatchObject({ q: 'pian' });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar sectores' }), { target: { value: '' } });
    await waitFor(() => expect(filas()).toHaveLength(3));
    // Las provincias salen de la lista pública (solo sectores activos), sin filtrar en el navegador.
    const provincia = screen.getByRole('combobox', { name: 'Provincia' });
    expect(within(provincia).getAllByRole('option').map((o) => o.textContent)).toEqual(['Todas las provincias', 'Distrito Nacional']);
    fireEvent.change(provincia, { target: { value: 'Distrito Nacional' } });
    await waitFor(() => expect(filas()).toEqual(['Naco', 'Piantini']));

    fireEvent.click(screen.getByRole('button', { name: /Desactivados/ }));
    expect(await screen.findByText('No encontramos sectores')).toBeInTheDocument();
    expect(consultasLista()[consultasLista().length - 1]).toMatchObject({ provincia: 'Distrito Nacional', activo: 'false' });
    expect(urlActual()).toContain('provincia=Distrito+Nacional');
  });

  it('sin manage_sectors (soporte y finanzas) no hay pestaña Sectores ni se pide la lista, aunque la URL la pida', async () => {
    for (const nivel of ['soporte', 'finanzas'] as const) {
      sesionAdmin(nivel);
      api = apiConfiguracion();
      abrir('/admin/configuracion?tab=sectores');
      await waitFor(() => expect(campo('Comisión general (%)').value).toBe('15'));
      expect(screen.queryByRole('tab', { name: /Sectores/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Nuevo sector/ })).not.toBeInTheDocument();
      expect(api.peticiones.some((p) => p.ruta.startsWith('/admin/sectores'))).toBe(false);
      cleanup();
      api.restaurar();
      api = null;
    }
  });

  it('el enlace viejo de Catálogo (?tab=sectores) lleva a Configuración y Catálogo ya no tiene la pestaña', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/servicios?tab=sectores');
    await waitFor(() => expect(urlActual()).toBe('/admin/configuracion?tab=sectores'));
    await waitFor(() => expect(filas()).toHaveLength(3));
    cleanup();

    abrir('/admin/servicios');
    await screen.findByRole('tab', { name: /Categorías/ });
    expect(screen.queryByRole('tab', { name: /Sectores/ })).not.toBeInTheDocument();
  });

  it('crear: el 409 de nombre repetido marca el nombre, y al crear el sector aparece en la lista (P06)', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo sector' }));
    const panel = await screen.findByRole('dialog', { name: 'Nuevo sector' });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear sector' }));
    expect(within(panel).getByLabelText('Nombre del sector')).toHaveClass('err');
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(panel).getByLabelText('Nombre del sector'), { target: { value: 'naco' } });
    fireEvent.change(within(panel).getByLabelText('Provincia'), { target: { value: 'Distrito Nacional' } });
    fireEvent.change(within(panel).getByLabelText(/Motivo/), { target: { value: MOTIVO } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear sector' }));
    await waitFor(() => expect(avisos()).toContain('Ese sector ya existe en esa provincia.'));
    expect(within(panel).getByLabelText('Nombre del sector')).toHaveClass('err');

    fireEvent.change(within(panel).getByLabelText('Nombre del sector'), { target: { value: 'Naco Norte' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear sector' }));
    await waitFor(() => expect(filas()).toContain('Naco Norte'));
    const posts = peticiones('POST');
    expect(posts[posts.length - 1].cuerpo).toEqual({ nombre: 'Naco Norte', provincia: 'Distrito Nacional', motivo: MOTIVO });
    expect(avisos()).toContain('Creamos el sector.');
    expect(screen.queryByRole('dialog', { name: 'Nuevo sector' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Sectores/ })).toHaveTextContent('4');
  });

  it('editar (P07): envía solo lo cambiado con motivo, trae el interruptor Activo y el 409 se muestra', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Editar' }));
    const panel = await screen.findByRole('dialog', { name: 'Editar Naco' });
    expect(within(panel).getByLabelText('Nombre del sector')).toHaveValue('Naco');
    expect(within(panel).getByLabelText(/Activo: aparece en la lista pública/)).toBeChecked();

    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar sector' }));
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.change(within(panel).getByLabelText(/Motivo/), { target: { value: 'Corrección del nombre' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar sector' }));
    expect(await within(panel).findByText(/No cambiaste nada/)).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(panel).getByLabelText('Nombre del sector'), { target: { value: 'Piantini' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar sector' }));
    await waitFor(() => expect(avisos()).toContain('Ese sector ya existe en esa provincia.'));

    fireEvent.change(within(panel).getByLabelText('Nombre del sector'), { target: { value: 'Naco Sur' } });
    fireEvent.click(within(panel).getByLabelText(/Activo: aparece/));
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar sector' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Editar Naco' })).not.toBeInTheDocument());
    const patches = peticiones('PATCH', '/admin/sectores');
    expect(patches[patches.length - 1].cuerpo).toEqual({ nombre: 'Naco Sur', activo: false, motivo: 'Corrección del nombre' });
    await waitFor(() => expect(filas()).toContain('Naco Sur'));
    expect(avisos()).toContain('Guardamos el sector.');
  });

  it('desactivar y reactivar piden el motivo en un diálogo (P08) y lo envían', async () => {
    sesionAdmin('operaciones');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Desactivar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    expect(dialogo).toHaveTextContent('Vas a desactivar Naco: sale de la lista pública, pero las zonas y direcciones que lo usan se mantienen');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await within(dialogo).findByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: 'Sector absorbido por Piantini' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(peticiones('PATCH', '/admin/sectores')).toHaveLength(1));
    expect(peticiones('PATCH', '/admin/sectores')[0].cuerpo).toEqual({ activo: false, motivo: 'Sector absorbido por Piantini' });
    await waitFor(() => expect(avisos()).toContain('Naco quedó desactivado.'));
    await waitFor(() => expect(within(screen.getAllByRole('row')[1]).getByText('Desactivado')).toBeInTheDocument());

    fireEvent.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Reactivar' }));
    const otro = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    expect(otro).toHaveTextContent('Vas a reactivar Naco');
    fireEvent.change(within(otro).getByLabelText(/Motivo/), { target: { value: 'Vuelve a operar' } });
    fireEvent.click(within(otro).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(avisos()).toContain('Naco vuelve a la lista.'));
    expect(peticiones('PATCH', '/admin/sectores')[1].cuerpo).toEqual({ activo: true, motivo: 'Vuelve a operar' });
  });

  it('eliminar un sector que nadie usa pide el motivo y lo borra', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion();
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(within(screen.getAllByRole('row')[3]).getByRole('button', { name: 'Eliminar' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    expect(dialogo).toHaveTextContent('Vas a eliminar Los Jardines');
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: 'Duplicado de otro sector' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(filas()).toEqual(['Naco', 'Piantini']));
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: 'Duplicado de otro sector' });
    expect(avisos()).toContain('Eliminamos Los Jardines.');
  });

  it('eliminar uno en uso (409 has_history) explica por qué no se puede y ofrece desactivarlo con el mismo motivo (P09)', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion({ enUso: [NACO] });
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(within(screen.getAllByRole('row')[1]).getByRole('button', { name: 'Eliminar' }));
    const motivo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    fireEvent.change(within(motivo).getByLabelText(/Motivo/), { target: { value: 'Ya no se usa en la ciudad' } });
    fireEvent.click(within(motivo).getByRole('button', { name: 'Guardar con este motivo' }));

    const enUso = await screen.findByRole('dialog', { name: 'Naco está en uso' });
    expect(enUso).toHaveTextContent('Hay zonas de empresas o direcciones de hogares en este sector, así que no se puede borrar.');
    expect(filas()).toHaveLength(3);
    fireEvent.click(within(enUso).getByRole('button', { name: 'Desactivarlo' }));
    await waitFor(() => expect(avisos()).toContain('Naco quedó desactivado.'));
    expect(peticiones('PATCH', '/admin/sectores')[0].cuerpo).toEqual({ activo: false, motivo: 'Ya no se usa en la ciudad' });
    await waitFor(() => expect(within(screen.getAllByRole('row')[1]).getByText('Desactivado')).toBeInTheDocument());
  });

  it('uno desactivado y en uso solo se explica («Entendido»): no hay nada más que desactivar', async () => {
    sesionAdmin('superadmin');
    api = apiConfiguracion({ enUso: [JARDINES] });
    abrir('/admin/configuracion?tab=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));
    fireEvent.click(within(screen.getAllByRole('row')[3]).getByRole('button', { name: 'Eliminar' }));
    const motivo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    fireEvent.change(within(motivo).getByLabelText(/Motivo/), { target: { value: 'Limpieza del catálogo' } });
    fireEvent.click(within(motivo).getByRole('button', { name: 'Guardar con este motivo' }));
    const enUso = await screen.findByRole('dialog', { name: 'Los Jardines está en uso' });
    fireEvent.click(within(enUso).getByRole('button', { name: 'Entendido' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(peticiones('PATCH', '/admin/sectores')).toHaveLength(0);
  });
});
