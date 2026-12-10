/**
 * PW-45 y PW-46 (ORDEN-ALAN-WEB-4, X5): foto del personal en su ficha; reenvío de documentos con las
 * observaciones del rechazo e invitación de responsables (DEC-10). Además, el diálogo de DEC-05 con las
 * reservas que impiden eliminar. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { StaffListView } from '@/features/staff/StaffListView';
import { UsuariosPortalView } from '@/features/staff/UsuariosPortalView';
import { useAuthStore } from '@/store/authStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ID = uuid(70);
const ZONA = uuid(71);
let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function sesion() {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
      versionPoliticaVigente: '1.2',
    } as never,
  });
}

const base = {
  idPersonal: ID,
  nombres: 'Ana',
  apellidos: 'Pérez',
  correo: 'ana@brillante.do',
  fotoUrl: null,
  zona: { idZona: ZONA, nombre: 'Naco' },
  estadoCuenta: 'activa',
  estadoVerificacion: 'rechazada',
  estadoDisponibilidad: 'disponible',
  asignable: false,
  fechaCreacion: '2026-11-20T12:00:00.000Z',
};
const rechazo = {
  idVerificacion: uuid(72),
  estado: 'rechazada',
  observaciones: 'La cédula está borrosa; sube una foto nítida.',
  fechaEnvio: '2026-11-20T12:00:00.000Z',
  fechaDecision: '2026-11-22T09:00:00.000Z',
  documentos: ['cedula', 'antecedentes_penales'],
};

/** API del personal con estado: la ficha devuelve lo último que se guardó. */
function apiPersonal(extra: Record<string, Respuesta> = {}) {
  let ficha: Record<string, unknown> = { ...base, categorias: [], horarios: [], verificaciones: [rechazo] };
  const actualizar = (cambios: Record<string, unknown>) => {
    ficha = { ...ficha, ...cambios };
    return ficha;
  };
  return {
    'GET /empresa/personal': () => [{ ...base, fotoUrl: ficha.fotoUrl, estadoVerificacion: ficha.estadoVerificacion }],
    [`GET /empresa/personal/${ID}`]: () => ficha,
    'GET /empresa/zonas': [{ idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional', personal: 1 }],
    'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
    'GET /empresa/servicios': ejemplo('GET', '/empresa/servicios'),
    [`PUT /empresa/personal/${ID}/foto`]: () => actualizar({ fotoUrl: 'https://cdn.poppins.do/personal/ana.jpg' }),
    [`POST /empresa/personal/${ID}/documentos`]: () =>
      actualizar({
        estadoVerificacion: 'pendiente',
        verificaciones: [
          { ...rechazo, idVerificacion: uuid(73), estado: 'pendiente', observaciones: null, fechaEnvio: '2026-12-09T15:00:00.000Z', fechaDecision: null },
          rechazo,
        ],
      }),
    ...extra,
  };
}

async function abrirFicha() {
  render(
    <MemoryRouter>
      <StaffListView />
    </MemoryRouter>
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Ver ficha' }));
  return within(await screen.findByRole('dialog'));
}

describe('PW-45 · Foto del personal: subida y vista en la ficha', () => {
  it('sube un JPG con el campo "foto" y la ficha y la lista muestran la foto nueva', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    const ficha = await abrirFicha();
    expect(await ficha.findByLabelText('Sin foto')).toBeInTheDocument();

    const archivo = new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' });
    fireEvent.change(ficha.getByLabelText('Archivo de la foto'), { target: { files: [archivo] } });

    expect(await ficha.findByRole('img', { name: 'Foto de Ana Pérez' })).toHaveAttribute('src', 'https://cdn.poppins.do/personal/ana.jpg');
    const subida = api.peticiones.find((p) => p.metodo === 'PUT')!;
    expect(subida.ruta).toBe(`/empresa/personal/${ID}/foto`);
    expect((subida.formData?.get('foto') as File).name).toBe('ana.jpg');
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/empresa/personal')).toHaveLength(2));
  });

  it('una imagen GIF no llega a la API', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    const ficha = await abrirFicha();
    await ficha.findByLabelText('Sin foto');
    fireEvent.change(ficha.getByLabelText('Archivo de la foto'), { target: { files: [new File(['gif'], 'a.gif', { type: 'image/gif' })] } });
    await new Promise((r) => setTimeout(r, 30));
    expect(api.peticiones.some((p) => p.metodo === 'PUT')).toBe(false);
  });
});

describe('PW-46 · Reenvío de documentos del personal e invitación de responsables (DEC-10)', () => {
  it('la ficha muestra las observaciones del rechazo y reenvía cédula y antecedentes', async () => {
    sesion();
    api = instalarApiFalsa(apiPersonal());
    const ficha = await abrirFicha();
    expect(await ficha.findByRole('status')).toHaveTextContent('La cédula está borrosa; sube una foto nítida.');

    const form = within(ficha.getByRole('form', { name: 'Reenviar documentos del personal' }));
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    fireEvent.change(form.getByLabelText('Cédula de identidad'), { target: { files: [pdf('cedula.pdf')] } });
    fireEvent.change(form.getByLabelText('Antecedentes penales'), { target: { files: [pdf('antecedentes.pdf')] } });
    fireEvent.click(form.getByRole('button', { name: 'Reenviar documentos' }));

    await waitFor(() => expect(ficha.getAllByTestId('verificacion')).toHaveLength(2));
    const envio = api.peticiones.find((p) => p.metodo === 'POST')!;
    expect(envio.ruta).toBe(`/empresa/personal/${ID}/documentos`);
    expect((envio.formData?.get('cedula') as File).name).toBe('cedula.pdf');
    expect((envio.formData?.get('antecedentes_penales') as File).name).toBe('antecedentes.pdf');
    expect(ficha.queryByRole('status')).not.toBeInTheDocument();
  });

  it('"Usuarios del portal" lista los responsables e invita uno con la versión vigente de la política', async () => {
    sesion();
    const responsables: Record<string, unknown>[] = [
      { idResponsable: uuid(80), nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', telefono: null, estado: 'activo', fechaInvitacion: '2026-10-01T12:00:00.000Z', fechaActivacion: '2026-10-01T12:30:00.000Z' },
    ];
    api = instalarApiFalsa({
      'GET /empresa/responsables': () => responsables,
      'POST /empresa/responsables': (p: PeticionRegistrada) => {
        const b = p.cuerpo as { nombres: string; apellidos: string; correo: string };
        const nuevo = { idResponsable: uuid(81), nombres: b.nombres, apellidos: b.apellidos, correo: b.correo, telefono: null, estado: 'invitado', fechaInvitacion: '2026-12-09T15:00:00.000Z', fechaActivacion: null };
        responsables.push(nuevo);
        return nuevo;
      },
    });
    render(
      <MemoryRouter>
        <UsuariosPortalView />
      </MemoryRouter>
    );
    expect(await screen.findAllByTestId('responsable')).toHaveLength(1);
    const form = within(screen.getByRole('region', { name: 'Invitar responsable' }));
    fireEvent.change(form.getByLabelText('Nombres'), { target: { value: 'Pedro' } });
    fireEvent.change(form.getByLabelText('Apellidos'), { target: { value: 'Gómez' } });
    fireEvent.change(form.getByLabelText('Correo'), { target: { value: 'pedro@brillante.do' } });
    fireEvent.change(form.getByLabelText('Contraseña inicial'), { target: { value: 'soloLetras' } });
    fireEvent.click(form.getByRole('checkbox'));
    fireEvent.click(form.getByRole('button', { name: 'Invitar' }));
    expect(form.getByRole('alert')).toHaveTextContent('letras y números');
    expect(api.peticiones.some((p) => p.metodo === 'POST')).toBe(false);

    fireEvent.change(form.getByLabelText('Contraseña inicial'), { target: { value: 'Brillante2026' } });
    fireEvent.click(form.getByRole('button', { name: 'Invitar' }));
    await waitFor(() => expect(screen.getAllByTestId('responsable')).toHaveLength(2));
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toEqual({
      nombres: 'Pedro',
      apellidos: 'Gómez',
      correo: 'pedro@brillante.do',
      contrasena: 'Brillante2026',
      versionPolitica: '1.2',
    });
    expect(screen.getAllByTestId('responsable')[1]).toHaveTextContent('Invitado');
  });
});

describe('DEC-05 · Eliminar personal con reservas asignadas', () => {
  it('el 409 staff_has_assignments muestra la lista de reservas y no cierra la ficha', async () => {
    sesion();
    api = instalarApiFalsa(
      apiPersonal({
        [`DELETE /empresa/personal/${ID}`]: new ErrorFalso(409, 'staff_has_assignments', 'El personal tiene reservas asignadas: reasígnelas o cancélelas antes', {
          reservas: [
            { codigo: 'POP-3001', estado: 'confirmada', fecha: '2026-12-12T13:00:00.000Z' },
            { codigo: 'POP-3002', estado: 'agendada', fecha: '2026-12-15T14:00:00.000Z' },
          ],
        }),
      })
    );
    const ficha = await abrirFicha();
    fireEvent.click(await ficha.findByRole('button', { name: 'Eliminar' }));
    const confirmacion = within(screen.getByRole('dialog', { name: 'Eliminar a Ana Pérez' }));
    expect(confirmacion.getByText(/No se puede deshacer/)).toBeInTheDocument();
    fireEvent.click(confirmacion.getByRole('button', { name: 'Eliminar' }));
    const lista = await confirmacion.findByTestId('reservas-asignadas');
    expect(lista).toHaveTextContent('Tiene 2 reservas asignadas');
    expect(lista).toHaveTextContent('POP-3001 · Confirmada');
    expect(lista).toHaveTextContent('POP-3002 · Agendada');
    expect(screen.getByRole('button', { name: 'Ir a Reservas' })).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'DELETE')).toHaveLength(1);
  });
});
