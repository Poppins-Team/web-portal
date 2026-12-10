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

describe('PW-44 · Zonas: alta, edición y el 409 al borrar una zona con personal', () => {
  it('agrega y edita zonas; borrar una zona con personal muestra el 409 y no la quita', async () => {
    sesion('certificada');
    const zonas = [{ idZona: uuid(60), zona: 'Piantini', provincia: 'Distrito Nacional', personal: 2 }];
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('certificada'),
      'GET /empresa/zonas': () => zonas.map((z) => ({ ...z })),
      'POST /empresa/zonas': (p: PeticionRegistrada) => {
        const z = { idZona: uuid(61), personal: 0, ...(p.cuerpo as { zona: string; provincia: string }) };
        zonas.push(z);
        return z;
      },
      [`PATCH /empresa/zonas/${uuid(61)}`]: (p: PeticionRegistrada) => {
        Object.assign(zonas[1], p.cuerpo);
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

    fireEvent.change(within(seccion).getByLabelText('Zona nueva'), { target: { value: 'Naco' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Agregar zona' }));
    expect(await within(seccion).findByText('Naco')).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.metodo === 'POST')!.cuerpo).toEqual({ zona: 'Naco', provincia: 'Distrito Nacional' });

    const naco = within(seccion).getAllByTestId('zona')[1];
    fireEvent.click(within(naco).getByRole('button', { name: 'Editar' }));
    fireEvent.change(within(seccion).getByLabelText('Nombre de la zona'), { target: { value: 'Naco Norte' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar' }));
    expect(await within(seccion).findByText('Naco Norte')).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ zona: 'Naco Norte' });

    const piantini = within(seccion).getAllByTestId('zona')[0];
    fireEvent.click(within(piantini).getByRole('button', { name: 'Borrar' }));
    fireEvent.click(screen.getByRole('button', { name: 'Borrar zona' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('La zona tiene personal asignado: muévalo a otra zona antes de borrarla');
    expect(within(seccion).getByText('Piantini')).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'DELETE')).toHaveLength(1);
  });
});
