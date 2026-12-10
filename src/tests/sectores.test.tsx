/**
 * PW-55 (ORDEN-ALAN-WEB-5, Y2): Backoffice → Catálogo → Sectores. Lista del servidor con búsqueda, provincia y
 * estado; crear, editar, desactivar y eliminar con motivo. Rutas publicadas en el backend 665f222; todas las
 * peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminCatalogPage } from '@/features/admin/pages/AdminCatalogPage';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const NACO = uuid(90);
const PIANTINI = uuid(91);
const JARDINES = uuid(92);
const NUEVO = uuid(93);

interface SectorFalso {
  idSector: string;
  nombre: string;
  provincia: string;
  activo: boolean;
  fechaCreacion: string;
}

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

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <AdminCatalogPage />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

/** Catálogo de sectores en memoria: el filtro lo hace el "servidor", nunca el navegador. */
function apiSectores() {
  const sectores: SectorFalso[] = [
    { idSector: NACO, nombre: 'Naco', provincia: 'Distrito Nacional', activo: true, fechaCreacion: '2026-11-01T10:00:00.000Z' },
    { idSector: PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional', activo: true, fechaCreacion: '2026-11-02T10:00:00.000Z' },
    { idSector: JARDINES, nombre: 'Los Jardines', provincia: 'Santiago', activo: false, fechaCreacion: '2026-11-03T10:00:00.000Z' },
  ];
  const buscar = (id: string) => sectores.find((s) => s.idSector === id)!;
  const repetido = (nombre: string, provincia: string, salvo?: string) =>
    sectores.some((s) => s.idSector !== salvo && s.nombre.toLowerCase() === nombre.toLowerCase() && s.provincia === provincia);
  const REPETIDO = new ErrorFalso(409, 'sector_name_taken', 'Ya existe un sector con ese nombre en esa provincia');

  const porId: Record<string, (p: PeticionRegistrada) => unknown> = {};
  for (const id of [NACO, PIANTINI, JARDINES, NUEVO]) {
    porId[`GET /admin/sectores/${id}`] = () => buscar(id);
    porId[`PATCH /admin/sectores/${id}`] = (p) => {
      const cambios: Partial<SectorFalso> & { motivo?: string } = { ...(p.cuerpo as object) };
      delete cambios.motivo;
      const s = buscar(id);
      if (cambios.nombre && repetido(cambios.nombre, cambios.provincia ?? s.provincia, id)) return REPETIDO;
      Object.assign(s, cambios);
      return s;
    };
  }

  return instalarApiFalsa({
    'GET /admin/categorias': [],
    'GET /admin/servicios-adicionales': [],
    'GET /catalogo/sectores': () => ({
      elementos: sectores.filter((s) => s.activo).map(({ idSector, nombre, provincia }) => ({ idSector, nombre, provincia })),
    }),
    'GET /admin/sectores': (p: PeticionRegistrada) => {
      const { q, provincia, activo } = p.consulta;
      const elementos = sectores.filter(
        (s) =>
          (!q || s.nombre.toLowerCase().includes(q.toLowerCase())) &&
          (!provincia || s.provincia === provincia) &&
          (!activo || String(s.activo) === activo)
      );
      return { elementos, pagina: 1, limite: 25, total: elementos.length };
    },
    'POST /admin/sectores': (p: PeticionRegistrada) => {
      const { nombre, provincia } = p.cuerpo as { nombre: string; provincia: string };
      if (repetido(nombre, provincia)) return REPETIDO;
      const nuevo = { idSector: NUEVO, nombre, provincia, activo: true, fechaCreacion: '2026-12-10T10:00:00.000Z' };
      sectores.push(nuevo);
      return nuevo;
    },
    ...porId,
  });
}

const filas = () => screen.queryAllByTestId('sector').map((f) => within(f).getAllByRole('cell')[0].textContent);
const consultasLista = () => api!.peticiones.filter((p) => p.metodo === 'GET' && p.ruta === '/admin/sectores').map((p) => p.consulta);

describe('PW-55 · Backoffice → Catálogo → Sectores', () => {
  it('la pestaña Sectores lista del servidor; búsqueda, provincia y estado viajan en la consulta y en la URL', async () => {
    sesionAdmin('operaciones');
    api = apiSectores();
    abrir('/admin/servicios');
    fireEvent.click(await screen.findByRole('button', { name: 'Sectores' }));
    expect(screen.getByTestId('url')).toHaveTextContent('vista=sectores');
    await waitFor(() => expect(filas()).toEqual(['Naco', 'Piantini', 'Los Jardines']));

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar sectores' }), { target: { value: 'pian' } });
    await waitFor(() => expect(filas()).toEqual(['Piantini']));
    expect(screen.getByTestId('url')).toHaveTextContent('q=pian');
    expect(consultasLista()[consultasLista().length - 1]).toMatchObject({ q: 'pian' });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar sectores' }), { target: { value: '' } });
    await waitFor(() => expect(filas()).toHaveLength(3));
    // Las provincias salen de la lista pública (solo sectores activos), sin filtrar en el navegador.
    const provincia = screen.getByRole('combobox', { name: 'Provincia' });
    expect(within(provincia).getAllByRole('option').map((o) => o.textContent)).toEqual(['Todas', 'Distrito Nacional']);
    fireEvent.change(provincia, { target: { value: 'Distrito Nacional' } });
    await waitFor(() => expect(filas()).toEqual(['Naco', 'Piantini']));

    fireEvent.change(screen.getByRole('combobox', { name: 'Estado' }), { target: { value: 'false' } });
    expect(await screen.findByText('Ningún sector con estos filtros.')).toBeInTheDocument();
    const ultima = consultasLista()[consultasLista().length - 1];
    expect(ultima).toMatchObject({ provincia: 'Distrito Nacional', activo: 'false' });
    expect(screen.getByTestId('url')).toHaveTextContent('provincia=Distrito+Nacional');
  });

  it('crear: valida antes de enviar, el 409 de nombre repetido sale junto al nombre y al crear abre el sector', async () => {
    sesionAdmin('operaciones');
    api = apiSectores();
    abrir('/admin/servicios?vista=sectores');
    await waitFor(() => expect(filas()).toHaveLength(3));

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo sector' }));
    const form = screen.getByRole('form', { name: 'Nuevo sector' });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear sector' }));
    expect(within(form).getByLabelText('Nombre del sector')).toHaveAttribute('aria-invalid', 'true');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(within(form).getByLabelText('Nombre del sector'), { target: { value: 'naco' } });
    fireEvent.change(within(form).getByLabelText('Provincia'), { target: { value: 'Distrito Nacional' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Lo piden las empresas de la zona' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear sector' }));
    await waitFor(() =>
      expect(within(form).getByLabelText('Nombre del sector')).toHaveAccessibleDescription('Ya hay un sector con ese nombre en esa provincia.')
    );

    fireEvent.change(within(form).getByLabelText('Nombre del sector'), { target: { value: 'Naco Norte' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear sector' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(`id=${NUEVO}`));
    const posts = api.peticiones.filter((p) => p.metodo === 'POST');
    expect(posts[posts.length - 1].cuerpo).toEqual({ nombre: 'Naco Norte', provincia: 'Distrito Nacional', motivo: 'Lo piden las empresas de la zona' });
    await waitFor(() => expect(filas()).toContain('Naco Norte'));
    expect(screen.queryByRole('form', { name: 'Nuevo sector' })).not.toBeInTheDocument();
  });

  it('editar envía solo lo cambiado con motivo; desactivar confirma, pide motivo y deja el sector desactivado', async () => {
    sesionAdmin('operaciones');
    api = apiSectores();
    abrir(`/admin/servicios?vista=sectores&id=${NACO}`);
    expect(await screen.findByRole('button', { name: 'Editar' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    const form = screen.getByRole('form', { name: 'Editar Naco' });
    fireEvent.change(within(form).getByLabelText('Nombre del sector'), { target: { value: 'Piantini' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Corrección del nombre' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() =>
      expect(within(form).getByLabelText('Nombre del sector')).toHaveAccessibleDescription('Ya hay un sector con ese nombre en esa provincia.')
    );
    fireEvent.change(within(form).getByLabelText('Nombre del sector'), { target: { value: 'Naco Sur' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Editar Naco' })).not.toBeInTheDocument());
    const patches = () => api!.peticiones.filter((p) => p.metodo === 'PATCH');
    expect(patches()[1].cuerpo).toEqual({ nombre: 'Naco Sur', motivo: 'Corrección del nombre' });
    await waitFor(() => expect(filas()).toContain('Naco Sur'));

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }));
    const dialogo = screen.getByRole('dialog', { name: 'Desactivar Naco Sur' });
    expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('deja de salir en la lista que ven las empresas');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(patches()).toHaveLength(2);
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: 'Sector absorbido por Naco' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(await screen.findByRole('button', { name: 'Reactivar' })).toBeInTheDocument();
    expect(patches()[2].cuerpo).toEqual({ activo: false, motivo: 'Sector absorbido por Naco' });
    await waitFor(() => expect(within(screen.getAllByTestId('sector')[0]).getByText('Desactivado')).toBeInTheDocument());
  });

  it('sin manage_sectors (soporte y finanzas) no hay pestaña Sectores ni se pide la lista, aunque la URL la pida', async () => {
    for (const nivel of ['soporte', 'finanzas'] as const) {
      sesionAdmin(nivel);
      api = apiSectores();
      abrir('/admin/servicios?vista=sectores');
      await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/categorias')).toBe(true));
      expect(screen.queryByRole('button', { name: 'Sectores' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: '+ Nuevo sector' })).not.toBeInTheDocument();
      expect(api.peticiones.some((p) => p.ruta.startsWith('/admin/sectores'))).toBe(false);
      cleanup();
      api.restaurar();
      api = null;
    }
  });
});
