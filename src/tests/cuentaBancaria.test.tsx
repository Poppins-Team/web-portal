/**
 * PW-54 y PW-55: la API ya no devuelve el número de cuenta, solo `numeroCuentaEnmascarado`.
 * Guardar el perfil sin tocar la cuenta nunca debe mandar `numeroCuenta` (ni `null`): borraría la
 * cuenta bancaria de la empresa. Peticiones y respuestas se validan contra el contrato.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { CompanyProfileView } from '@/features/company-profile/CompanyProfileView';
import { useAuthStore } from '@/store/authStore';
import { instalarApiFalsa, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;

function sesionCertificada() {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      id: uuid(1),
      name: 'Laura Martínez',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
    } as never,
  });
}

function perfil(cuenta: string | null, extra: Record<string, unknown> = {}) {
  return ejemplo('GET', '/empresa/perfil', {
    estado: 'certificada',
    nombreComercial: 'Limpieza Brillante',
    descripcion: 'Limpieza residencial en Santo Domingo',
    telefonoContacto: '809-555-0100',
    banco: 'Banco Popular',
    numeroCuentaEnmascarado: cuenta,
    ...extra,
  });
}

const patches = () => api!.peticiones.filter((p: PeticionRegistrada) => p.metodo === 'PATCH');

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

describe('PW-54 · Guardar el perfil sin tocar la cuenta no envía numeroCuenta', () => {
  it('muestra la cuenta enmascarada y el PATCH no lleva numeroCuenta (ni null)', async () => {
    sesionCertificada();
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('•••• 1234'),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
      'PATCH /empresa/perfil': perfil('•••• 1234', { telefonoContacto: '809-555-0199' }),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );
    expect(await screen.findByText('•••• 1234')).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue('Limpieza Brillante'), { target: { value: 'Limpieza Brillante Plus' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => expect(patches()).toHaveLength(1));
    const cuerpo = patches()[0].cuerpo as Record<string, unknown>;
    expect(cuerpo.nombreComercial).toBe('Limpieza Brillante Plus');
    expect('numeroCuenta' in cuerpo).toBe(false);
    expect(screen.getByText('•••• 1234')).toBeInTheDocument();
  });

  it('con "Cambiar cuenta" abierto pero vacío tampoco se envía numeroCuenta', async () => {
    sesionCertificada();
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil(null),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
      'PATCH /empresa/perfil': perfil(null),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );
    expect(await screen.findByText('Sin cuenta registrada')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar cuenta/i }));
    // Y4: el formulario solo envía lo que cambió; se cambia el teléfono para que haya un guardado.
    fireEvent.change(screen.getByDisplayValue('809-555-0100'), { target: { value: '809-555-0199' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => expect(patches()).toHaveLength(1));
    expect(patches()[0].cuerpo).toEqual({ telefonoContacto: '809-555-0199' });
  });
});

describe('PW-55 · Cambiar la cuenta envía solo el valor nuevo', () => {
  it('manda numeroCuenta con el valor escrito y la pantalla vuelve a mostrar la enmascarada', async () => {
    sesionCertificada();
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('•••• 1234'),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
      'PATCH /empresa/perfil': perfil('•••• 6789'),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );
    expect(await screen.findByText('•••• 1234')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cambiar cuenta/i }));
    const campo = screen.getByPlaceholderText('Escribe la cuenta nueva') as HTMLInputElement;
    expect(campo.value).toBe('');
    fireEvent.change(campo, { target: { value: '0012-3456-6789' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await waitFor(() => expect(patches()).toHaveLength(1));
    expect((patches()[0].cuerpo as Record<string, unknown>).numeroCuenta).toBe('0012-3456-6789');
    expect(await screen.findByText('•••• 6789')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Escribe la cuenta nueva')).not.toBeInTheDocument();
  });

  it('una cuenta fuera de ^[0-9-]{4,34}$ no se envía', async () => {
    sesionCertificada();
    api = instalarApiFalsa({
      'GET /empresa/perfil': perfil('•••• 1234'),
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
    });
    render(
      <MemoryRouter>
        <CompanyProfileView />
      </MemoryRouter>
    );
    await screen.findByText('•••• 1234');
    fireEvent.click(screen.getByRole('button', { name: /Cambiar cuenta/i }));
    fireEvent.change(screen.getByPlaceholderText('Escribe la cuenta nueva'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }));

    await new Promise((r) => setTimeout(r, 50));
    expect(patches()).toHaveLength(0);
  });
});
