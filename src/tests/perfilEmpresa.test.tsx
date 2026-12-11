/**
 * PW-43 y PW-44 (ORDEN-ALAN-WEB-4, X4): verificación de la empresa pendiente (observaciones del rechazo y
 * reenvío de los tres documentos) y zonas de cobertura (alta, edición y el 409 de zona con personal).
 * Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { CompanyProfileView } from '@/features/company-profile/CompanyProfileView';
import { useAuthStore } from '@/store/authStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function sesion(estado: 'pendiente' | 'certificada') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado },
    } as never,
  });
}

const perfil = (estado: string) => ejemplo('GET', '/empresa/perfil', { estado, nombreComercial: 'Limpieza Brillante', logoUrl: null });
const pdf = (nombre: string) => new File(['%PDF-1.4'], nombre, { type: 'application/pdf' });

describe('PW-43 · Empresa rechazada ve las observaciones y reenvía los documentos', () => {
  it('muestra el rechazo, exige los tres archivos y envía rnc, poliza y representante_legal', async () => {
    sesion('pendiente');
    const rechazo = {
      idVerificacion: uuid(50),
      estado: 'rechazada',
      observaciones: 'La póliza está vencida. Sube la renovación.',
      fechaEnvio: '2026-12-01T14:00:00.000Z',
      fechaDecision: '2026-12-03T10:00:00.000Z',
      documentos: ['rnc', 'poliza', 'representante_legal'],
    };
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('pendiente'),
      'GET /empresa/verificacion': ejemplo('GET', '/empresa/verificacion', { estado: 'pendiente', historial: [rechazo] }),
      'POST /empresa/verificacion/documentos': ejemplo('POST', '/empresa/verificacion/documentos', {
        estado: 'pendiente',
        historial: [
          { ...rechazo, idVerificacion: uuid(51), estado: 'pendiente', observaciones: null, fechaEnvio: '2026-12-09T15:00:00.000Z', fechaDecision: null },
          rechazo,
        ],
      }),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );

    const seccion = await screen.findByRole('region', { name: 'Verificación' });
    expect(within(seccion).getByRole('status')).toHaveTextContent('Observaciones: La póliza está vencida. Sube la renovación.');
    // D-30: con la empresa pendiente no se piden las zonas ni se ofrece editar el perfil o el logo.
    expect(api.peticiones.some((p) => p.ruta === '/empresa/zonas')).toBe(false);
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /logo/ })).not.toBeInTheDocument();

    const enviar = within(seccion).getByRole('button', { name: 'Reenviar documentos' });
    fireEvent.change(within(seccion).getByLabelText('Certificado RNC'), { target: { files: [pdf('rnc.pdf')] } });
    fireEvent.change(within(seccion).getByLabelText('Póliza de seguro'), { target: { files: [pdf('poliza.pdf')] } });
    expect(enviar).toBeDisabled();
    fireEvent.change(within(seccion).getByLabelText('Documento del representante legal'), { target: { files: [pdf('rep.pdf')] } });
    fireEvent.click(enviar);

    await waitFor(() => expect(within(seccion).getByRole('status')).toHaveTextContent('Estamos revisando los documentos'));
    const envio = api.peticiones.find((p) => p.metodo === 'POST')!;
    expect((envio.formData?.get('rnc') as File).name).toBe('rnc.pdf');
    expect((envio.formData?.get('poliza') as File).name).toBe('poliza.pdf');
    expect((envio.formData?.get('representante_legal') as File).name).toBe('rep.pdf');
    expect(within(seccion).getAllByTestId('envio')).toHaveLength(2);
    expect(within(seccion).queryByRole('button', { name: 'Reenviar documentos' })).not.toBeInTheDocument();
  });
});

describe('PW-44 y PW-56 · Zonas: solo sectores de la lista, cambio de sector y el 409 al borrar', () => {
  const S_PIANTINI = uuid(70);
  const S_NACO = uuid(71);
  const S_BELLA = uuid(72);
  const CATALOGO = [
    { idSector: S_BELLA, nombre: 'Bella Vista', provincia: 'Distrito Nacional' },
    { idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' },
    { idSector: S_PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional' },
    { idSector: uuid(73), nombre: 'Los Jardines', provincia: 'Santiago' },
  ];

  it('agrega una zona escogiendo un sector (envía solo idSector), vincula una zona escrita a mano y no borra con personal', async () => {
    sesion('certificada');
    const zonas: { idZona: string; zona: string; provincia: string; personal: number; idSector: string | null }[] = [
      { idZona: uuid(60), zona: 'Piantini', provincia: 'Distrito Nacional', personal: 2, idSector: S_PIANTINI },
      { idZona: uuid(62), zona: 'Bella vista (escrita)', provincia: 'Distrito Nacional', personal: 0, idSector: null },
    ];
    const deCatalogo = (id: string) => CATALOGO.find((c) => c.idSector === id)!;
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': () => zonas.map((z) => ({ ...z })),
      // El servidor filtra; la prueba imita ese filtro para ver qué consulta llega.
      'GET /catalogo/sectores': (p: PeticionRegistrada) => ({
        elementos: CATALOGO.filter(
          (c) =>
            (!p.consulta.q || c.nombre.toLowerCase().includes(p.consulta.q.toLowerCase())) &&
            (!p.consulta.provincia || c.provincia === p.consulta.provincia)
        ),
      }),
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
      [`DELETE /empresa/zonas/${uuid(60)}`]: new ErrorFalso(
        409,
        'zone_has_staff',
        'La zona tiene personal asignado: muévalo a otra zona antes de borrarla'
      ),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );
    const seccion = await screen.findByRole('region', { name: 'Zonas de cobertura' });
    expect(await within(seccion).findByText('Piantini')).toBeInTheDocument();
    const agregar = within(seccion).getByRole('form', { name: 'Agregar zona' });

    // No hay texto libre: la zona nueva solo se escoge de la lista; sin escoger, no se puede agregar.
    expect(within(agregar).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(agregar).getByRole('button', { name: 'Agregar zona' })).toBeDisabled();
    const lista = await within(agregar).findByRole('list', { name: 'Sectores encontrados' });
    expect(within(lista).getByRole('button', { name: /Piantini · Distrito Nacional \(ya agregado\)/ })).toBeDisabled();
    expect(within(agregar).getByRole('combobox', { name: 'Provincia del sector' })).toHaveTextContent('Santiago');

    fireEvent.change(within(agregar).getByLabelText('Zona nueva'), { target: { value: 'nac' } });
    await waitFor(() => expect(api!.ultima().consulta).toEqual({ q: 'nac' }));
    fireEvent.click(await within(agregar).findByRole('button', { name: 'Naco · Distrito Nacional' }));
    expect(within(agregar).getByText('Naco · Distrito Nacional')).toBeInTheDocument();
    fireEvent.click(within(agregar).getByRole('button', { name: 'Agregar zona' }));
    expect(await within(seccion).findByText('Naco')).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toEqual({ idSector: S_NACO });

    // La zona de antes de la lista se vincula a un sector.
    const escrita = within(seccion).getAllByTestId('zona')[1];
    expect(escrita).toHaveTextContent('Escrita a mano');
    fireEvent.click(within(escrita).getByRole('button', { name: 'Escoger sector' }));
    fireEvent.change(within(seccion).getByLabelText('Sector nuevo para Bella vista (escrita)'), { target: { value: 'bella' } });
    fireEvent.click(await within(seccion).findByRole('button', { name: 'Bella Vista · Distrito Nacional' }));
    expect(await within(seccion).findByText('Bella Vista')).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ idSector: S_BELLA });

    const piantini = within(seccion).getAllByTestId('zona')[0];
    fireEvent.click(within(piantini).getByRole('button', { name: 'Borrar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar zona' }));
    // Y4: el 409 `zone_has_staff` se explica con palabras simples.
    expect(await screen.findByRole('alert')).toHaveTextContent('esta zona tiene personal asignado. Pasa a esas personas a otra zona');
    expect(within(seccion).getByText('Piantini')).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'DELETE')).toHaveLength(1);
  });
});
