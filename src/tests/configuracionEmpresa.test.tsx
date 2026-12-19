/**
 * M15 · Configuración de la empresa: Perfil (V04, P01), Cuenta para liquidaciones (V05, P03), Verificación (V06) y Zonas (V07, P02).
 * Reemplaza a PW-43 y PW-44/56 (perfilEmpresa.test.tsx) y a PW-54/55 (cuentaBancaria.test.tsx), que probaban la pantalla de perfil de
 * antes; sus casos (reenvío de documentos, zonas con sector de la lista y 409, la cuenta no viaja si no se toca) siguen cubiertos aquí.
 * Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { ConfiguracionEmpresaPage } from '@/features/configuracion/ConfiguracionEmpresaPage';
import { RedirigirConservandoBusqueda } from '@/app/RedirigirConservandoBusqueda';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => useUIStore.setState({ toasts: [] }));
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);
const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p: PeticionRegistrada) => p.metodo === metodo && p.ruta.includes(parte));

function sesion(estado: 'pendiente' | 'certificada' | 'suspendida') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Laura Martínez',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado },
    } as never,
  });
}

function Marco() {
  const { pathname, search } = useLocation();
  return (
    <>
      <Outlet />
      <div data-testid="url">{pathname + search}</div>
    </>
  );
}

function abrir(ruta = '/empresa/configuracion') {
  const router = createMemoryRouter(
    [
      {
        element: <Marco />,
        children: [
          { path: '/empresa/configuracion', element: <ConfiguracionEmpresaPage /> },
          { path: '/empresa/perfil', element: <RedirigirConservandoBusqueda a="/empresa/configuracion" /> },
        ],
      },
    ],
    { initialEntries: [ruta] }
  );
  render(<RouterProvider router={router} />);
}
const urlActual = () => screen.getByTestId('url').textContent ?? '';

const perfil = (estado: string, extra: Record<string, unknown> = {}) =>
  ejemplo('GET', '/empresa/perfil', {
    estado,
    nombreComercial: 'Limpieza Brillante',
    razonSocial: 'Limpieza Brillante SRL',
    rnc: '131234567',
    descripcion: 'Limpieza residencial en Santo Domingo',
    telefonoContacto: '809-555-0100',
    banco: 'Banco Popular Dominicano',
    numeroCuentaEnmascarado: '•••• 1234',
    tasaComision: 15,
    logoUrl: null,
    ...extra,
  });
const pdf = (nombre: string) => new File(['%PDF-1.4'], nombre, { type: 'application/pdf' });
const campo = (etiqueta: string | RegExp) => screen.getByLabelText(etiqueta) as HTMLInputElement;
const guardarCambios = () => screen.getByRole('button', { name: 'Guardar cambios' });

const S_PIANTINI = uuid(70);
const S_NACO = uuid(71);
const S_BELLA = uuid(72);
const CATALOGO = [
  { idSector: S_BELLA, nombre: 'Bella Vista', provincia: 'Distrito Nacional' },
  { idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' },
  { idSector: S_PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional' },
];
const filtroSectores = (p: PeticionRegistrada) => ({
  elementos: CATALOGO.filter((c) => !p.consulta.q || c.nombre.toLowerCase().includes(p.consulta.q.toLowerCase())),
});

describe('M15-V04 · Perfil de la empresa', () => {
  it('muestra el perfil y las pestañas con la cantidad real de zonas; los datos legales son de solo lectura', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [
        { idZona: uuid(60), zona: 'Piantini', provincia: 'Distrito Nacional', personal: 2, idSector: S_PIANTINI },
        { idZona: uuid(61), zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: S_NACO },
      ],
    });
    abrir();
    expect(await screen.findByDisplayValue('Limpieza Brillante')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Zonas de cobertura/ })).toHaveTextContent('2');
    expect(screen.getByText('Empresa certificada en Poppins')).toBeInTheDocument();
    for (const etiqueta of ['Correo empresarial', 'Razón social', 'RNC', 'Comisión de Poppins', 'Dirección fiscal']) {
      expect(campo(etiqueta)).toHaveAttribute('readonly');
    }
    expect(campo('Comisión de Poppins').value).toBe('15%');
    expect(guardarCambios()).toBeDisabled();
    expect(screen.getByText('37 / 2000')).toBeInTheDocument();
  });

  it('«Guardar cambios» espera cambios y envía solo lo que cambió, sin tocar la cuenta (PW-54)', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'PATCH /empresa/perfil': perfil('certificada', { telefonoContacto: '809-555-0199' }),
    });
    abrir();
    await screen.findByDisplayValue('Limpieza Brillante');

    fireEvent.change(campo(/Teléfono de contacto/), { target: { value: '809-555-0199' } });
    expect(screen.getByText('Cambios sin guardar')).toHaveClass('on');
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    // La cuenta no viaja (ni como null): borraría la cuenta bancaria de la empresa.
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ telefonoContacto: '809-555-0199' });
    await waitFor(() => expect(avisos()).toContain('Los datos de la empresa se guardaron correctamente.'));
    await waitFor(() => expect(guardarCambios()).toBeDisabled());
  });

  it('valida con los límites del contrato: teléfono inválido y nombre corto no se envían; la descripción vacía va como null', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'PATCH /empresa/perfil': perfil('certificada', { descripcion: null }),
    });
    abrir();
    await screen.findByDisplayValue('Limpieza Brillante');

    fireEvent.change(campo(/Teléfono de contacto/), { target: { value: 'abc' } });
    fireEvent.change(campo(/Nombre comercial/), { target: { value: 'L' } });
    fireEvent.click(guardarCambios());
    expect(await screen.findByText(/Escribe un teléfono válido/)).toBeInTheDocument();
    expect(screen.getByText(/El nombre comercial lleva entre 2 y 200 caracteres/)).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(campo(/Teléfono de contacto/), { target: { value: '809-555-0100' } });
    fireEvent.change(campo(/Nombre comercial/), { target: { value: 'Limpieza Brillante' } });
    fireEvent.change(campo(/Descripción/), { target: { value: '' } });
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ descripcion: null });
  });

  it('P01 · «Subir logo»: valida tipo y tamaño y sube el archivo al guardar', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'PUT /empresa/perfil/logo': perfil('certificada', { logoUrl: 'https://cdn.poppins.do/logo.png' }),
    });
    abrir();
    await screen.findByDisplayValue('Limpieza Brillante');
    fireEvent.click(screen.getByRole('button', { name: 'Subir logo' }));
    const panel = await screen.findByRole('dialog', { name: 'Subir logo' });
    expect(panel).toHaveTextContent('JPG o PNG, hasta 2 MB. Se quitan los metadatos de la imagen.');
    expect(within(panel).queryByLabelText(/Motivo/)).not.toBeInTheDocument();

    fireEvent.click(within(panel).getByRole('button', { name: 'Subir' }));
    expect(avisos()).toContain('Elige la imagen.');
    const entrada = panel.querySelector('input[type=file]') as HTMLInputElement;

    fireEvent.change(entrada, { target: { files: [pdf('logo.pdf')] } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir' }));
    expect(await within(panel).findByText('El logo debe ser una imagen JPG o PNG.')).toBeInTheDocument();

    const grande = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' });
    fireEvent.change(entrada, { target: { files: [grande] } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir' }));
    expect(await within(panel).findByText('El logo pesa más de 2 MB. Elige uno más liviano.')).toBeInTheDocument();
    expect(peticiones('PUT')).toHaveLength(0);

    fireEvent.change(entrada, { target: { files: [new File(['x'], 'logo.png', { type: 'image/png' })] } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir' }));
    await waitFor(() => expect(peticiones('PUT')).toHaveLength(1));
    expect((peticiones('PUT')[0].formData?.get('logo') as File).name).toBe('logo.png');
    expect(peticiones('PUT')[0].formData?.get('motivo')).toBeNull();
    await waitFor(() => expect(avisos()).toContain('Subimos el logo.'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Subir logo' })).not.toBeInTheDocument());
    expect(screen.getByAltText('Logo de Limpieza Brillante')).toHaveAttribute('src', 'https://cdn.poppins.do/logo.png');
  });

  it('suspendida: todo se ve pero no hay botones de escritura; pendiente: igual y sin pedir las zonas (D-30)', async () => {
    sesion('suspendida');
    api = instalarApiFalsa({ 'GET /empresa/perfil': perfil('suspendida'), 'GET /empresa/zonas': [] });
    abrir();
    await screen.findByDisplayValue('Limpieza Brillante');
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subir logo' })).not.toBeInTheDocument();
    expect(campo(/Nombre comercial/)).toHaveAttribute('readonly');
    cleanup();
    api.restaurar();

    sesion('pendiente');
    api = instalarApiFalsa({ 'GET /empresa/perfil': perfil('pendiente') });
    abrir('/empresa/configuracion?tab=zonas');
    await screen.findByDisplayValue('Limpieza Brillante');
    expect(screen.queryByRole('tab', { name: /Zonas de cobertura/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Podrás editar estos datos, subir tu logo y gestionar tus zonas cuando Poppins certifique tu empresa/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta === '/empresa/zonas')).toBe(false);
  });

  it('/empresa/perfil lleva a /empresa/configuracion y conserva ?tab=', async () => {
    sesion('certificada');
    api = instalarApiFalsa({ 'GET /empresa/perfil': perfil('certificada'), 'GET /empresa/zonas': [] });
    abrir('/empresa/perfil?tab=liquidaciones');
    await waitFor(() => expect(urlActual()).toBe('/empresa/configuracion?tab=liquidaciones'));
    expect(await screen.findByText('Cuenta para liquidaciones', { selector: '.cfgsec' })).toBeInTheDocument();
  });
});

describe('M15-V05 · Cuenta para liquidaciones', () => {
  async function abrirCuenta(extra: Record<string, unknown> = {}, patch?: unknown, esperar = '•••• 1234') {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada', extra),
      'GET /empresa/zonas': [],
      ...(patch ? { 'PATCH /empresa/perfil': patch } : {}),
    });
    abrir('/empresa/configuracion?tab=liquidaciones');
    await screen.findByText(esperar);
  }

  it('muestra el banco y la cuenta enmascarada, con la nota de la comisión de Poppins', async () => {
    await abrirCuenta();
    expect(campo('Banco').value).toBe('Banco Popular Dominicano');
    expect(screen.getByText('Por seguridad solo mostramos los últimos 4 dígitos.')).toBeInTheDocument();
    expect(screen.getByText(/cobrado menos la comisión de 15%\) a esta cuenta/)).toBeInTheDocument();
  });

  it('P03 · exige que los dos números coincidan y respete el contrato; guarda banco y número sin motivo', async () => {
    await abrirCuenta({}, perfil('certificada', { banco: 'Banreservas', numeroCuentaEnmascarado: '•••• 9876' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar cuenta' }));
    const panel = await screen.findByRole('dialog', { name: 'Cambiar cuenta para liquidaciones' });
    expect(panel).toHaveTextContent('hoy: Banco Popular Dominicano •••• 1234');
    expect(within(panel).queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    fireEvent.change(within(panel).getByLabelText('Banco'), { target: { value: 'Banreservas' } });

    fireEvent.change(within(panel).getByLabelText('Número de cuenta nuevo'), { target: { value: '12' } });
    fireEvent.change(within(panel).getByLabelText('Repite el número'), { target: { value: '12' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cuenta' }));
    expect(within(panel).getByLabelText('Número de cuenta nuevo')).toHaveClass('err');
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(panel).getByLabelText('Número de cuenta nuevo'), { target: { value: '000-123456-7' } });
    fireEvent.change(within(panel).getByLabelText('Repite el número'), { target: { value: '000-123456-8' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cuenta' }));
    await waitFor(() => expect(avisos()).toContain('Los dos números no coinciden.'));
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(panel).getByLabelText('Repite el número'), { target: { value: '000-123456-7' } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cuenta' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ banco: 'Banreservas', numeroCuenta: '000-123456-7' });
    await waitFor(() => expect(avisos()).toContain('Guardamos la cuenta para liquidaciones.'));
    expect(await screen.findByText('•••• 9876')).toBeInTheDocument();
  });

  it('sin cuenta registrada lo dice; suspendida no ofrece «Cambiar cuenta»', async () => {
    await abrirCuenta({ numeroCuentaEnmascarado: null, banco: null }, undefined, 'Sin cuenta registrada');
    expect(campo('Banco').value).toBe('Sin banco registrado');
    cleanup();
    api!.restaurar();

    sesion('suspendida');
    api = instalarApiFalsa({ 'GET /empresa/perfil': perfil('suspendida'), 'GET /empresa/zonas': [] });
    abrir('/empresa/configuracion?tab=liquidaciones');
    await screen.findByText('•••• 1234');
    expect(screen.queryByRole('button', { name: 'Cambiar cuenta' })).not.toBeInTheDocument();
  });
});

describe('M15-V07 · Zonas de cobertura', () => {
  function apiZonas(opciones: { bloqueaBorrado?: boolean } = {}) {
    const zonas: { idZona: string; zona: string; provincia: string; personal: number; idSector: string | null }[] = [
      { idZona: uuid(60), zona: 'Piantini', provincia: 'Distrito Nacional', personal: 2, idSector: S_PIANTINI },
      { idZona: uuid(62), zona: 'Bella vista (escrita)', provincia: 'Distrito Nacional', personal: 0, idSector: null },
      { idZona: uuid(63), zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: S_NACO },
    ];
    const deCatalogo = (id: string) => CATALOGO.find((c) => c.idSector === id)!;
    const servidor = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': () => zonas.map((z) => ({ ...z })),
      'GET /catalogo/sectores': filtroSectores,
      'POST /empresa/zonas': (p: PeticionRegistrada) => {
        const c = deCatalogo((p.cuerpo as { idSector: string }).idSector);
        const z = { idZona: uuid(61), zona: c.nombre, provincia: c.provincia, personal: 0, idSector: c.idSector };
        zonas.push(z);
        return z;
      },
      [`PATCH /empresa/zonas/${uuid(62)}`]: (p: PeticionRegistrada) => {
        const c = deCatalogo((p.cuerpo as { idSector: string }).idSector);
        Object.assign(zonas[1], { zona: c.nombre, provincia: c.provincia, idSector: c.idSector });
        return zonas[1];
      },
      [`DELETE /empresa/zonas/${uuid(63)}`]: () => {
        if (opciones.bloqueaBorrado) return new ErrorFalso(409, 'zone_has_staff', 'La zona tiene personal asignado');
        zonas.splice(2, 1);
        return undefined;
      },
    });
    return servidor;
  }
  const tarjetas = () => screen.getAllByTestId('zona');

  async function abrirZonas(opciones = {}) {
    sesion('certificada');
    api = apiZonas(opciones);
    abrir('/empresa/configuracion?tab=zonas');
    await screen.findByText('Piantini');
  }

  it('lista las zonas con sus personas asignadas y la cantidad en la pestaña', async () => {
    await abrirZonas();
    expect(screen.getByRole('tab', { name: /Zonas de cobertura/ })).toHaveTextContent('3');
    expect(tarjetas()[0]).toHaveTextContent('Distrito Nacional · 2 personas asignadas');
    expect(tarjetas()[2]).toHaveTextContent('Sin personal asignado');
    expect(screen.getByText(/Solo verás reservas de hogares ubicados en tus zonas/)).toBeInTheDocument();
  });

  it('A05 · agregar: pide escoger un sector de la lista, avisa si ya está y envía solo idSector', async () => {
    await abrirZonas();
    fireEvent.click(screen.getByRole('button', { name: 'Agregar zona' }));
    expect(avisos()).toContain('Escoge un sector de la lista.');
    expect(peticiones('POST')).toHaveLength(0);

    const buscador = screen.getByLabelText('Buscar sector');
    fireEvent.focus(buscador);
    fireEvent.change(buscador, { target: { value: 'pian' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Piantini/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Agregar zona' }));
    expect(avisos()).toContain('Esa zona ya está en tu lista.');
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(screen.getByLabelText('Buscar sector'), { target: { value: 'bella' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Bella Vista/ }));
    expect((screen.getByLabelText('Buscar sector') as HTMLInputElement).value).toBe('Bella Vista · Distrito Nacional');
    fireEvent.click(screen.getByRole('button', { name: 'Agregar zona' }));
    await waitFor(() => expect(peticiones('POST')).toHaveLength(1));
    expect(peticiones('POST')[0].cuerpo).toEqual({ idSector: S_BELLA });
    await waitFor(() => expect(avisos()).toContain('Agregamos la zona Bella Vista.'));
    await waitFor(() => expect(tarjetas()).toHaveLength(4));
    expect(screen.getByRole('tab', { name: /Zonas de cobertura/ })).toHaveTextContent('4');
  });

  it('P02 · borrar una zona con personal abre «No se puede borrar …» y no llama a la API', async () => {
    await abrirZonas();
    fireEvent.click(within(tarjetas()[0]).getByRole('button', { name: /Borrar/ }));
    const dialogo = await screen.findByRole('dialog', { name: 'No se puede borrar Piantini · Distrito Nacional' });
    expect(dialogo).toHaveTextContent('Esta zona tiene personal asignado. Pasa a esas personas a otra zona y vuelve a intentarlo.');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Entendido' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(peticiones('DELETE')).toHaveLength(0);
  });

  it('borrar una zona sin personal confirma, borra y avisa; si el servidor dice 409 zone_has_staff, explica por qué no', async () => {
    await abrirZonas();
    fireEvent.click(within(tarjetas()[2]).getByRole('button', { name: /Borrar/ }));
    let dialogo = await screen.findByRole('dialog', { name: 'Borrar Naco · Distrito Nacional' });
    expect(dialogo).toHaveTextContent('Dejarás de recibir reservas de hogares en este sector.');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Borrar zona' }));
    await waitFor(() => expect(peticiones('DELETE')).toHaveLength(1));
    await waitFor(() => expect(avisos()).toContain('Borramos la zona.'));
    await waitFor(() => expect(tarjetas()).toHaveLength(2));
    cleanup();
    api!.restaurar();

    await abrirZonas({ bloqueaBorrado: true });
    fireEvent.click(within(tarjetas()[2]).getByRole('button', { name: /Borrar/ }));
    dialogo = await screen.findByRole('dialog', { name: 'Borrar Naco · Distrito Nacional' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Borrar zona' }));
    expect(await screen.findByRole('dialog', { name: 'No se puede borrar Naco · Distrito Nacional' })).toBeInTheDocument();
    expect(tarjetas()).toHaveLength(3);
  });

  it('una zona escrita a mano (de antes de la lista) se vincula a un sector con «Escoger sector»', async () => {
    await abrirZonas();
    const escrita = tarjetas()[1];
    expect(escrita).toHaveTextContent('Escrita a mano');
    fireEvent.click(within(escrita).getByRole('button', { name: 'Escoger sector' }));
    const buscador = within(tarjetas()[1]).getByLabelText('Buscar sector');
    fireEvent.focus(buscador);
    fireEvent.change(buscador, { target: { value: 'bella' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Bella Vista/ }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ idSector: S_BELLA });
    await waitFor(() => expect(avisos()).toContain('Guardamos la zona.'));
    expect(await screen.findByText('Bella Vista')).toBeInTheDocument();
  });

  it('suspendida: se ven las zonas pero no hay borrar ni agregar', async () => {
    sesion('suspendida');
    api = apiZonas();
    abrir('/empresa/configuracion?tab=zonas');
    await screen.findByText('Piantini');
    expect(screen.queryByRole('button', { name: /Borrar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Agregar zona' })).not.toBeInTheDocument();
  });
});

describe('M15-V06 · Verificación', () => {
  const envio = (sobre: Record<string, unknown> = {}) => ({
    idVerificacion: uuid(50),
    estado: 'aprobada',
    observaciones: null,
    fechaEnvio: '2026-12-09T20:00:00.000Z',
    fechaDecision: '2026-12-09T20:07:00.000Z',
    documentos: ['poliza', 'representante_legal', 'rnc'],
    ...sobre,
  });

  it('certificada: línea de tiempo con el envío aprobado y sus documentos como etiquetas (no hay forma de abrirlos: brecha de cobertura)', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'GET /empresa/verificacion': ejemplo('GET', '/empresa/verificacion', { estado: 'certificada', historial: [envio()] }),
    });
    abrir('/empresa/configuracion?tab=verificacion');
    const envioFila = await screen.findByTestId('envio');
    expect(within(envioFila).getByText('Aprobada')).toBeInTheDocument();
    expect(envioFila).toHaveTextContent(/Enviado .* · decidido /);
    expect(envioFila).toHaveTextContent('Póliza de seguro');
    expect(envioFila).toHaveTextContent('Representante legal');
    expect(within(envioFila).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Los documentos solo se suben mientras la empresa está pendiente.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Reenviar documentos' })).not.toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta.includes('/documentos'))).toBe(false);
  });

  it('403 company_suspended en la verificación: aviso propio y sin botón de reintento', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'GET /empresa/verificacion': () => new ErrorFalso(403, 'company_suspended', 'La empresa está suspendida: solo puede consultar'),
    });
    abrir('/empresa/configuracion?tab=verificacion');
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('La verificación no está disponible mientras tu empresa esté suspendida. Si crees que es un error, escríbenos desde Soporte.');
    expect(within(aviso).queryByRole('button')).not.toBeInTheDocument();
  });

  it('403 con otro código en la verificación: queda el error genérico con su reintento', async () => {
    sesion('certificada');
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': [],
      'GET /empresa/verificacion': () => new ErrorFalso(403, 'forbidden', 'Solo responsables'),
    });
    abrir('/empresa/configuracion?tab=verificacion');
    const aviso = await screen.findByRole('alert');
    expect(aviso).not.toHaveTextContent('La verificación no está disponible mientras tu empresa esté suspendida');
    expect(within(aviso).getByRole('button')).toBeInTheDocument();
  });

  it('PW-43 · pendiente y rechazada: muestra las observaciones, exige los tres archivos y envía rnc, poliza y representante_legal', async () => {
    sesion('pendiente');
    const rechazo = envio({ estado: 'rechazada', observaciones: 'La póliza está vencida. Sube la renovación.', fechaEnvio: '2026-12-01T14:00:00.000Z' });
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('pendiente'),
      'GET /empresa/verificacion': ejemplo('GET', '/empresa/verificacion', { estado: 'pendiente', historial: [rechazo] }),
      'POST /empresa/verificacion/documentos': ejemplo('POST', '/empresa/verificacion/documentos', {
        estado: 'pendiente',
        historial: [envio({ idVerificacion: uuid(51), estado: 'pendiente', observaciones: null, fechaEnvio: '2026-12-09T15:00:00.000Z', fechaDecision: null }), rechazo],
      }),
    });
    abrir('/empresa/configuracion?tab=verificacion');
    expect(await screen.findByRole('status')).toHaveTextContent('Observaciones: La póliza está vencida. Sube la renovación.');
    // D-30: con la empresa pendiente no se piden las zonas.
    expect(api.peticiones.some((p) => p.ruta === '/empresa/zonas')).toBe(false);

    const formulario = screen.getByRole('form', { name: 'Reenviar documentos' });
    const enviar = within(formulario).getByRole('button', { name: 'Reenviar documentos' });
    const entradas = formulario.querySelectorAll('input[type=file]');
    expect(enviar).toBeDisabled();
    fireEvent.change(entradas[0], { target: { files: [pdf('rnc.pdf')] } });
    fireEvent.change(entradas[1], { target: { files: [pdf('poliza.pdf')] } });
    expect(enviar).toBeDisabled();
    fireEvent.change(entradas[2], { target: { files: [pdf('rep.pdf')] } });
    fireEvent.click(enviar);

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Estamos revisando los documentos'));
    const post = peticiones('POST')[0];
    expect((post.formData?.get('rnc') as File).name).toBe('rnc.pdf');
    expect((post.formData?.get('poliza') as File).name).toBe('poliza.pdf');
    expect((post.formData?.get('representante_legal') as File).name).toBe('rep.pdf');
    expect(post.formData?.get('motivo')).toBeNull();
    expect(screen.getAllByTestId('envio')).toHaveLength(2);
    expect(screen.queryByRole('form', { name: 'Reenviar documentos' })).not.toBeInTheDocument();
    expect(avisos()).toContain('Enviamos tus documentos. El equipo de Poppins los revisará.');
  });
});
