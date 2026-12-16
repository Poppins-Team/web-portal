import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GaleriaComponentes } from '@/features/verificacion/GaleriaComponentes';
import { useUIStore } from '@/store/uiStore';

const dibujar = (ruta = '/interno/componentes') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <GaleriaComponentes />
    </MemoryRouter>
  );

afterEach(() => {
  cleanup();
  useUIStore.setState({ toasts: [], paginaConEncabezado: false });
});

describe('GaleriaComponentes (solo desarrollo)', () => {
  it('trae las nueve vistas y los paneles', () => {
    dibujar();
    for (let n = 1; n <= 9; n++) {
      expect(document.getElementById(`M00-V0${n}`)).toBeInTheDocument();
    }
    expect(document.getElementById('M00-PANELES')).toBeInTheDocument();
  });

  it('?solo=V06 deja una sola sección y es el esqueleto de tabla', () => {
    dibujar('/interno/componentes?solo=V06');
    expect(document.querySelectorAll('section[id^="M00-"]')).toHaveLength(1);
    expect(document.querySelector('#M00-V06 .sk-page')).toBeInTheDocument();
  });

  it('la barra lateral de cada rol trae todo su menú y el rótulo', () => {
    dibujar();
    expect(within(document.getElementById('M00-V01')!).getByText('PANEL EMPRESA')).toBeInTheDocument();
    expect(document.querySelectorAll('#M00-V01 a.nav')).toHaveLength(11);
    expect(within(document.getElementById('M00-V02')!).getByText('PANEL ADMINISTRADOR')).toBeInTheDocument();
    expect(document.querySelectorAll('#M00-V02 a.nav')).toHaveLength(12);
  });

  it('V05 trae los chips con sus contadores y la insignia de cada estado', () => {
    dibujar('/interno/componentes?solo=V05');
    const chips = screen.getByRole('group', { name: 'Filtrar por estado' });
    expect(within(chips).getByRole('button', { name: /Todas/ })).toHaveTextContent('16');
    expect(within(chips).getByRole('button', { name: /En camino/ })).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('.badge')).toHaveLength(12);
  });

  it('V09 pinta los tres avisos del HTML', () => {
    dibujar('/interno/componentes?solo=V09');
    expect(document.querySelectorAll('#M00-V09 .toast')).toHaveLength(3);
    expect(document.querySelector('#M00-V09 .toast.err')).toHaveTextContent('Revisa el RNC.');
    expect(document.querySelector('#M00-V09 .toast.warn')).toHaveTextContent('Esa zona ya está en tu lista.');
  });

  it('el panel de ejemplo se abre y se cierra con su botón', () => {
    dibujar('/interno/componentes?solo=P01');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir panel de ejemplo' }));
    const panel = screen.getByRole('dialog', { name: 'Panel de ejemplo' });
    expect(panel).toBeInTheDocument();
    fireEvent.click(within(panel).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('el diálogo de confirmación peligrosa lleva el título del HTML', () => {
    dibujar('/interno/componentes?solo=P03');
    fireEvent.click(screen.getByRole('button', { name: 'Abrir diálogo de confirmación peligrosa' }));
    expect(screen.getByRole('dialog', { name: '¿Eliminar la cuenta de María Báez?' })).toBeInTheDocument();
  });
});
