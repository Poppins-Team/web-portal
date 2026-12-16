/**
 * M01 · Selector de zonas del registro y validaciones del formulario de registro de empresa.
 * (El envío completo con archivos y la pantalla «Solicitud enviada» se prueban en vistas.test.tsx.)
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React, { useState } from 'react';
import { SelectorZonas } from '@/features/auth/componentes/SelectorZonas';
import { CompanyRegisterView } from '@/features/auth/CompanyRegisterView';
import type { Sector } from '@/types';
import { instalarApiFalsa, ErrorFalso } from './apiFalsa';
import { uuid } from './contrato';

const S_NACO = uuid(71);
const S_PIANTINI = uuid(70);
const S_GAZCUE = uuid(72);

const SECTORES = {
  'GET /catalogo/sectores': {
    elementos: [
      { idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' },
      { idSector: S_PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional' },
      { idSector: S_GAZCUE, nombre: 'Gazcue', provincia: 'Distrito Nacional' },
    ],
  },
};

const PLACEHOLDER = 'Escribe el sector: Naco, Los Mina…';
let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

/** Selector con su estado, como lo usa el formulario. */
const ConEstado: React.FC<{ inicial?: Sector[] }> = ({ inicial = [] }) => {
  const [zonas, setZonas] = useState<Sector[]>(inicial);
  return <SelectorZonas zonas={zonas} onCambiar={setZonas} />;
};

const cantidadDeChips = () => document.querySelectorAll('#reg-zonas .chip').length;

describe('M01-V04 · Selector de zonas (setupPicker)', () => {
  it('al enfocar muestra los sectores del catálogo, sin filtro', async () => {
    api = instalarApiFalsa(SECTORES);
    render(<ConEstado />);
    fireEvent.focus(screen.getByPlaceholderText(PLACEHOLDER));
    expect(await screen.findByRole('option', { name: /Naco/ })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Piantini/ })).toBeInTheDocument();
    expect(api.peticiones[0].ruta).toBe('/catalogo/sectores');
    expect(api.peticiones[0].consulta.q).toBeUndefined();
  });

  it('al escribir espera 300 ms antes de pedir la búsqueda al servidor', async () => {
    api = instalarApiFalsa(SECTORES);
    render(<ConEstado />);
    const entrada = screen.getByPlaceholderText(PLACEHOLDER);
    fireEvent.focus(entrada);
    await screen.findByRole('option', { name: /Naco/ });
    fireEvent.change(entrada, { target: { value: 'pia' } });
    expect(api.peticiones.filter((p) => p.consulta.q === 'pia')).toHaveLength(0);
    await waitFor(() => expect(api!.peticiones.filter((p) => p.consulta.q === 'pia')).toHaveLength(1));
  });

  it('elegir una opción agrega el chip, vacía el texto y no repite el sector', async () => {
    api = instalarApiFalsa(SECTORES);
    render(<ConEstado />);
    const entrada = screen.getByPlaceholderText(PLACEHOLDER) as HTMLInputElement;
    fireEvent.focus(entrada);
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Naco/ }));
    expect(cantidadDeChips()).toBe(1);
    expect(entrada.value).toBe('');
    fireEvent.focus(entrada);
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Naco/ }));
    expect(cantidadDeChips()).toBe(1);
  });

  it('con el teclado: flecha abajo mueve la opción activa y Enter la elige', async () => {
    api = instalarApiFalsa(SECTORES);
    render(<ConEstado />);
    const entrada = screen.getByPlaceholderText(PLACEHOLDER);
    fireEvent.focus(entrada);
    await screen.findByRole('option', { name: /Naco/ });
    fireEvent.keyDown(entrada, { key: 'ArrowDown' });
    fireEvent.keyDown(entrada, { key: 'Enter' });
    expect(screen.getByText(/Piantini · Distrito Nacional/)).toBeInTheDocument();
    expect(cantidadDeChips()).toBe(1);
  });

  it('el botón «Quitar» de un chip lo elimina (M01-A06)', () => {
    api = instalarApiFalsa(SECTORES);
    render(<ConEstado inicial={[{ id: S_NACO, name: 'Naco', province: 'Distrito Nacional' }]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Naco' }));
    expect(cantidadDeChips()).toBe(0);
  });

  it('sin resultados muestra «Ese sector no está en la lista.»', async () => {
    api = instalarApiFalsa({ 'GET /catalogo/sectores': { elementos: [] } });
    render(<ConEstado />);
    fireEvent.focus(screen.getByPlaceholderText(PLACEHOLDER));
    expect(await screen.findByText('Ese sector no está en la lista.')).toBeInTheDocument();
  });

  it('si la consulta falla muestra el error y «Reintentar» vuelve a pedir', async () => {
    api = instalarApiFalsa({ 'GET /catalogo/sectores': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    render(<ConEstado />);
    fireEvent.focus(screen.getByPlaceholderText(PLACEHOLDER));
    fireEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/catalogo/sectores')).toHaveLength(2));
  });
});

describe('M01-V04 · Validaciones del registro de empresa', () => {
  const irARegistro = () =>
    render(
      <MemoryRouter>
        <CompanyRegisterView />
      </MemoryRouter>
    );
  const escribir = (etiqueta: RegExp | string, valor: string) =>
    fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });

  async function llenarTodo(cambios: Partial<Record<string, string>> = {}) {
    const valores: Record<string, string> = {
      'Razón social': 'Limpieza Brillante SRL',
      'Nombre comercial': 'Limpieza Brillante',
      RNC: '131234567',
      'Correo empresarial': 'info@brillante.do',
      Teléfono: '809-555-0100',
      'Dirección fiscal': 'Calle Principal 10, Santo Domingo',
      Nombres: 'Laura',
      Apellidos: 'Martínez',
      'Correo de acceso': 'laura@brillante.do',
      Contraseña: 'Contrasena123',
      'Repite la contraseña': 'Contrasena123',
      ...cambios,
    };
    Object.entries(valores).forEach(([etiqueta, valor]) => escribir(etiqueta, valor));
    fireEvent.focus(screen.getByPlaceholderText(PLACEHOLDER));
    fireEvent.mouseDown(await screen.findByRole('option', { name: /Naco/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Acepto/i }));
  }

  const enviar = () => fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
  const cajaDe = (etiqueta: string) => screen.getByLabelText(etiqueta).closest('.inpw');
  const hayPost = () => api!.peticiones.some((p) => p.metodo === 'POST');
  const AVISO = 'Revisa los campos marcados. El RNC lleva 9 u 11 dígitos, sin guiones.';

  it('un RNC de 8 dígitos marca el campo, muestra el aviso y no llama a la API', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    await llenarTodo({ RNC: '13123456' });
    enviar();
    expect(await screen.findByText(AVISO)).toBeInTheDocument();
    expect(cajaDe('RNC')).toHaveClass('err');
    expect(hayPost()).toBe(false);
  });

  it('un teléfono inválido marca el campo y no llama a la API', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    await llenarTodo({ Teléfono: 'abc' });
    enviar();
    expect(await screen.findByText(AVISO)).toBeInTheDocument();
    expect(cajaDe('Teléfono')).toHaveClass('err');
    expect(hayPost()).toBe(false);
  });

  it('campos vacíos se marcan con error', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    fireEvent.click(screen.getByRole('checkbox', { name: /Acepto/i }));
    enviar();
    expect(await screen.findByText(AVISO)).toBeInTheDocument();
    expect(cajaDe('Razón social')).toHaveClass('err');
    expect(screen.getByText('Agrega al menos una zona.')).toBeInTheDocument();
  });

  it('las reglas de la contraseña se marcan en vivo', () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    const regla = (r: string) => document.querySelector(`[data-r="${r}"]`)!;
    expect(regla('len')).not.toHaveClass('ok');
    escribir('Contraseña', 'abc12345');
    expect(regla('len')).toHaveClass('ok');
    expect(regla('mix')).toHaveClass('ok');
    expect(regla('eq')).not.toHaveClass('ok');
    escribir('Repite la contraseña', 'abc12345');
    expect(regla('eq')).toHaveClass('ok');
  });

  it('el ojo alterna el tipo del campo de contraseña (M01-A05)', () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    const campo = screen.getByLabelText('Contraseña');
    expect(campo).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(campo).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(campo).toHaveAttribute('type', 'password');
  });

  it('sin los tres documentos no se llama a la API y se muestra el error del repositorio', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    await llenarTodo();
    enviar();
    expect(await screen.findByText(/Debes adjuntar los tres documentos obligatorios/)).toBeInTheDocument();
    expect(hayPost()).toBe(false);
  });
});
