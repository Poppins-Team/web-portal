/**
 * PW-54 (ORDEN-ALAN-WEB-5, Y1): patrón común de las escrituras del backoffice. Las peticiones usan las rutas de
 * sectores ya publicadas (backend 665f222) y todas pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React, { useCallback, useEffect, useState } from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { apiClient, ApiError } from '@/lib/api';
import { RESTRICCIONES } from '@/lib/api/restricciones';
import { erroresDeApi, validarCuerpo } from '@/lib/api/validarPeticion';
import { AccionAdministrativa } from '@/features/admin/gestion/AccionAdministrativa';
import { FormularioEntidad } from '@/features/admin/gestion/FormularioEntidad';
import { BotonNuevo } from '@/features/admin/gestion/BotonNuevo';
import { MOTIVO_MAX, MOTIVO_MIN } from '@/features/admin/gestion/motivo';
import { cargarContrato } from '../../scripts/cargar-contrato.mjs';
import { restriccionesDelContrato } from '../../scripts/restricciones.mjs';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const ID = uuid(70);
let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

const sector = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/sectores/{id}', {
    idSector: ID,
    nombre: 'Naco',
    provincia: 'Distrito Nacional',
    activo: true,
    fechaCreacion: '2026-12-01T10:00:00.000Z',
    ...sobre,
  });

/** Detalle mínimo con dos acciones, como el panel lateral de una entidad. */
function DetalleDePrueba() {
  const [datos, setDatos] = useState<{ nombre: string; activo: boolean } | null>(null);
  const cargar = useCallback(async () => {
    setDatos(await apiClient.get<{ nombre: string; activo: boolean }>(`/admin/sectores/${ID}`));
  }, []);
  useEffect(() => {
    void cargar();
  }, [cargar]);
  if (!datos) return <p>Cargando…</p>;
  return (
    <section aria-label="Detalle">
      <p>
        {datos.nombre} · {datos.activo ? 'Activo' : 'Desactivado'}
      </p>
      <AccionAdministrativa
        capacidad="manage_sectors"
        etiqueta="Desactivar"
        titulo="Desactivar el sector"
        consecuencias={['El sector deja de salir en la lista que ven las empresas y los hogares.']}
        ejecutar={(motivo) => apiClient.patch(`/admin/sectores/${ID}`, { activo: false, motivo })}
        exito="Sector desactivado."
        onHecho={() => void cargar()}
      />
      <AccionAdministrativa
        capacidad="manage_sectors"
        etiqueta="Eliminar"
        peligrosa
        titulo="Eliminar el sector"
        consecuencias={['El sector se borra del catálogo.']}
        ejecutar={(motivo) => apiClient.delete(`/admin/sectores/${ID}`, undefined, { motivo })}
        exito="Sector eliminado."
        onHecho={() => void cargar()}
        siTieneHistorial={{
          etiqueta: 'Desactivar en su lugar',
          ejecutar: (motivo) => apiClient.patch(`/admin/sectores/${ID}`, { activo: false, motivo }),
          exito: 'Sector desactivado.',
        }}
      />
    </section>
  );
}

function abrir(etiqueta: string) {
  fireEvent.click(screen.getByRole('button', { name: etiqueta }));
  return screen.getByRole('dialog');
}

describe('Reglas del contrato para los formularios', () => {
  it('restricciones.ts coincide con contrato/openapi.yaml (se regenera con npm run contrato:tipos)', () => {
    expect(JSON.parse(JSON.stringify(RESTRICCIONES))).toEqual(restriccionesDelContrato(cargarContrato()));
    expect([MOTIVO_MIN, MOTIVO_MAX]).toEqual([5, 500]);
  });

  it('validarCuerpo señala obligatorios, largos y campos que el servidor no acepta', () => {
    expect(validarCuerpo('POST /admin/sectores', { nombre: 'N', motivo: 'ok' })).toEqual({
      nombre: 'Usa al menos 2 caracteres.',
      provincia: 'Obligatorio.',
      motivo: 'Usa al menos 5 caracteres.',
    });
    expect(validarCuerpo('PATCH /admin/sectores/{id}', { activo: false, motivo: 'Duplicado de Naco', color: 'rojo' })).toEqual({
      color: 'El servidor no acepta este campo.',
    });
    expect(validarCuerpo('POST /admin/sectores', { nombre: 'Naco', provincia: 'Distrito Nacional', motivo: 'Lo piden' })).toEqual({});
  });

  it('erroresDeApi lee error.detalles.campos de un 400', () => {
    const err = new ApiError({ status: 400, codigo: 'validation_error', mensaje: 'x', detalles: { campos: [{ campo: 'motivo', problema: 'es obligatorio' }] } });
    expect(erroresDeApi(err)).toEqual({ motivo: 'Es obligatorio.' });
    expect(erroresDeApi(new Error('x'))).toEqual({});
  });
});

describe('PW-54 · AccionAdministrativa: motivo obligatorio, consecuencias y refresco del detalle', () => {
  it('sin motivo o con menos de 5 caracteres no envía; con motivo envía el cuerpo del esquema y refresca el detalle', async () => {
    sesionAdmin('operaciones');
    let activo = true;
    api = instalarApiFalsa({
      [`GET /admin/sectores/${ID}`]: () => sector({ activo }),
      [`PATCH /admin/sectores/${ID}`]: (p: PeticionRegistrada) => {
        activo = (p.cuerpo as { activo: boolean }).activo;
        return sector({ activo });
      },
    });
    render(<DetalleDePrueba />);
    await screen.findByText('Naco · Activo');

    const dialogo = abrir('Desactivar');
    expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('deja de salir en la lista');
    expect(within(dialogo).getByText(`0 de ${MOTIVO_MAX}`)).toBeInTheDocument();

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(within(dialogo).getByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: 'dup' } });
    expect(within(dialogo).getByText(`3 de ${MOTIVO_MAX}`)).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(within(dialogo).getByLabelText('Motivo')).toHaveAttribute('aria-invalid', 'true');
    expect(api.peticiones.filter((p) => p.metodo === 'PATCH')).toHaveLength(0);

    fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: '  Sector duplicado: se usa Naco  ' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(await screen.findByText('Naco · Desactivado')).toBeInTheDocument();
    const patch = api.peticiones.find((p) => p.metodo === 'PATCH')!;
    expect(patch.cuerpo).toEqual({ activo: false, motivo: 'Sector duplicado: se usa Naco' });
    expect(api.peticiones.filter((p) => p.metodo === 'GET')).toHaveLength(2);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('409 has_history al eliminar: ofrece desactivar en su lugar con el mismo motivo; el DELETE lleva el motivo', async () => {
    sesionAdmin('superadmin');
    let activo = true;
    api = instalarApiFalsa({
      [`GET /admin/sectores/${ID}`]: () => sector({ activo }),
      [`DELETE /admin/sectores/${ID}`]: new ErrorFalso(409, 'has_history', 'El sector tiene zonas o direcciones vinculadas'),
      [`PATCH /admin/sectores/${ID}`]: (p: PeticionRegistrada) => {
        activo = (p.cuerpo as { activo: boolean }).activo;
        return sector({ activo });
      },
    });
    render(<DetalleDePrueba />);
    await screen.findByText('Naco · Activo');
    const dialogo = abrir('Eliminar');
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: 'Creado por error' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Eliminar' }));

    const aviso = await within(dialogo).findByRole('alert');
    expect(aviso).toHaveTextContent('tiene historial');
    expect(api.peticiones.find((p) => p.metodo === 'DELETE')!.cuerpo).toEqual({ motivo: 'Creado por error' });
    fireEvent.click(within(aviso).getByRole('button', { name: 'Desactivar en su lugar' }));
    expect(await screen.findByText('Naco · Desactivado')).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ activo: false, motivo: 'Creado por error' });
  });

  it('el 400 de la API sobre el motivo queda junto al campo y un error de otro tipo en un aviso', async () => {
    sesionAdmin('operaciones');
    let intento = 0;
    api = instalarApiFalsa({
      [`GET /admin/sectores/${ID}`]: () => sector(),
      [`PATCH /admin/sectores/${ID}`]: () =>
        ++intento === 1
          ? new ErrorFalso(400, 'validation_error', 'La petición no es válida', { campos: [{ campo: 'motivo', problema: 'debe tener de 5 a 500 caracteres' }] })
          : new ErrorFalso(404, 'sector_not_found', 'El sector no existe'),
    });
    render(<DetalleDePrueba />);
    await screen.findByText('Naco · Activo');
    const dialogo = abrir('Desactivar');
    fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: 'Motivo válido' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(await within(dialogo).findByText('Debe tener de 5 a 500 caracteres.')).toBeInTheDocument();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    // El 404 usa el texto del Anexo D, como el resto del portal.
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('No encontramos lo que buscas');
  });

  it('sin la capacidad de GET /yo no aparecen las acciones ni el botón "Nuevo"', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({ [`GET /admin/sectores/${ID}`]: () => sector() });
    render(
      <>
        <BotonNuevo capacidad="manage_sectors" etiqueta="Nuevo sector" onClick={() => {}} />
        <DetalleDePrueba />
      </>
    );
    await screen.findByText('Naco · Activo');
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '+ Nuevo sector' })).not.toBeInTheDocument();
    cleanup();

    sesionAdmin('operaciones');
    render(<BotonNuevo capacidad="manage_sectors" etiqueta="Nuevo sector" onClick={() => {}} />);
    expect(screen.getByRole('button', { name: '+ Nuevo sector' })).toBeInTheDocument();
  });
});

describe('PW-54 · FormularioEntidad: reglas del contrato y errores de la API junto a cada campo', () => {
  const campos = [
    { nombre: 'nombre', etiqueta: 'Nombre' },
    { nombre: 'provincia', etiqueta: 'Provincia' },
  ];

  it('crear: valida antes de enviar, muestra el 409 de repetido junto al nombre y el 400 junto a su campo', async () => {
    sesionAdmin('operaciones');
    let intento = 0;
    let hecho: unknown = null;
    api = instalarApiFalsa({
      'POST /admin/sectores': () =>
        ++intento === 1
          ? new ErrorFalso(409, 'sector_name_taken', 'Ya existe un sector con ese nombre en esa provincia')
          : intento === 2
            ? new ErrorFalso(400, 'validation_error', 'La petición no es válida', { campos: [{ campo: 'provincia', problema: 'provincia desconocida' }] })
            : sector({ nombre: 'Naco Norte' }),
    });
    render(
      <FormularioEntidad
        titulo="Nuevo sector"
        operacion="POST /admin/sectores"
        modo="crear"
        campos={campos}
        valoresIniciales={{ nombre: '', provincia: '' }}
        erroresPorCodigo={{ sector_name_taken: { campo: 'nombre', mensaje: 'Ya hay un sector con ese nombre en esa provincia.' } }}
        enviar={(cuerpo) => apiClient.post('/admin/sectores', cuerpo)}
        onHecho={(r) => (hecho = r)}
        onCancelar={() => {}}
      />
    );
    const form = screen.getByRole('form', { name: 'Nuevo sector' });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear' }));
    expect(within(form).getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Provincia')).toHaveAccessibleDescription('Obligatorio.');
    expect(within(form).getByLabelText('Motivo')).toHaveAttribute('aria-invalid', 'true');
    expect(api.peticiones).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText('Nombre'), { target: { value: ' Naco Norte ' } });
    fireEvent.change(within(form).getByLabelText('Provincia'), { target: { value: 'Distrito Nacional' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Lo piden las empresas' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear' }));
    expect(await within(form).findByText('Ya hay un sector con ese nombre en esa provincia.')).toBeInTheDocument();
    expect(api.peticiones[0].cuerpo).toEqual({ nombre: 'Naco Norte', provincia: 'Distrito Nacional', motivo: 'Lo piden las empresas' });

    fireEvent.click(within(form).getByRole('button', { name: 'Crear' }));
    await waitFor(() => expect(within(form).getByLabelText('Provincia')).toHaveAccessibleDescription('Provincia desconocida.'));

    fireEvent.click(within(form).getByRole('button', { name: 'Crear' }));
    await waitFor(() => expect(hecho).toMatchObject({ nombre: 'Naco Norte' }));
  });

  it('editar: envía solo lo que cambió, con el motivo; sin cambios no llama a la API', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({ [`PATCH /admin/sectores/${ID}`]: (p: PeticionRegistrada) => sector({ nombre: (p.cuerpo as { nombre: string }).nombre }) });
    let hecho = false;
    render(
      <FormularioEntidad
        titulo="Editar sector"
        operacion="PATCH /admin/sectores/{id}"
        modo="editar"
        campos={[...campos, { nombre: 'fechaCreacion', etiqueta: 'Creado', soloLectura: true }]}
        valoresIniciales={{ nombre: 'Naco', provincia: 'Distrito Nacional', fechaCreacion: '1-dic-2026' }}
        enviar={(cuerpo) => apiClient.patch(`/admin/sectores/${ID}`, cuerpo)}
        onHecho={() => (hecho = true)}
        onCancelar={() => {}}
      />
    );
    const form = screen.getByRole('form', { name: 'Editar sector' });
    expect(within(form).queryByRole('textbox', { name: 'Creado' })).not.toBeInTheDocument();
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Corrige el nombre' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('No hay cambios que guardar.');
    expect(api.peticiones).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText('Nombre'), { target: { value: 'Naco (Ensanche)' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(hecho).toBe(true));
    expect(api.peticiones[0].cuerpo).toEqual({ nombre: 'Naco (Ensanche)', motivo: 'Corrige el nombre' });
  });
});

describe('Bitácora con motivo (BACKEND-3, G1)', () => {
  it('el historial del detalle muestra el motivo de la acción', async () => {
    const { HistorialBitacora } = await import('@/features/admin/components/Detalle');
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/bitacora': ejemploPaginaBitacora(),
    });
    render(<HistorialBitacora entidad="sector" idEntidad={ID} />);
    expect(await screen.findByText('Motivo: Sector duplicado: se usa Naco')).toBeInTheDocument();
    expect(api.peticiones[0].consulta).toMatchObject({ entidad: 'sector', idEntidad: ID });
  });
});

function ejemploPaginaBitacora() {
  const base = ejemplo<{ elementos: Record<string, unknown>[] }>('GET', '/admin/bitacora');
  return {
    ...base,
    elementos: [{ ...base.elementos[0], accion: 'desactivar_sector', entidad: 'sector', idEntidad: ID, motivo: 'Sector duplicado: se usa Naco' }],
    pagina: 1,
    limite: 20,
    total: 1,
  };
}
