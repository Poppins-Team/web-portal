import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ToastContainer } from '@/components/ui/Toast';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { DatePicker } from '@/components/ui/DatePicker';
import { useUIStore } from '@/store/uiStore';
import * as React from 'react';

describe('ToastContainer', () => {
  beforeEach(() => {
    // Clear store before each test
    const currentToasts = [...useUIStore.getState().toasts];
    currentToasts.forEach(t => useUIStore.getState().removeToast(t.id));
  });

  it('no renderiza nada cuando no hay avisos', () => {
    render(<ToastContainer />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('renderiza aviso de éxito con clase toast', () => {
    useUIStore.getState().addToast({ title: 'Guardamos los cambios.', type: 'success' });
    render(<ToastContainer />);

    const toast = screen.getByText('Guardamos los cambios.');
    expect(toast).toBeInTheDocument();
    const toastDiv = toast.closest('div.toast');
    expect(toastDiv).toBeInTheDocument();
    expect(toastDiv?.classList.contains('err')).toBe(false);
    expect(toastDiv?.classList.contains('warn')).toBe(false);
  });

  it('renderiza aviso de error con clase toast err', () => {
    useUIStore.getState().addToast({ title: 'Revisa el RNC.', type: 'error' });
    render(<ToastContainer />);

    const toast = screen.getByText('Revisa el RNC.');
    expect(toast).toBeInTheDocument();
    const toastDiv = toast.closest('div.toast');
    expect(toastDiv).toBeInTheDocument();
    expect(toastDiv?.classList.contains('err')).toBe(true);
  });

  it('renderiza aviso de warning con clase toast warn', () => {
    useUIStore.getState().addToast({ title: 'Esa zona ya está en tu lista.', type: 'warning' });
    render(<ToastContainer />);

    const toast = screen.getByText('Esa zona ya está en tu lista.');
    expect(toast).toBeInTheDocument();
    const toastDiv = toast.closest('div.toast');
    expect(toastDiv).toBeInTheDocument();
    expect(toastDiv?.classList.contains('warn')).toBe(true);
  });

  it('renderiza aviso con descripción', () => {
    useUIStore.getState().addToast({
      title: 'Guardamos los cambios.',
      description: 'Los datos se han guardado correctamente.',
      type: 'success',
    });
    render(<ToastContainer />);

    expect(screen.getByText('Guardamos los cambios. Los datos se han guardado correctamente.')).toBeInTheDocument();
  });

  it('el aviso se quita a los 3800 ms', () => {
    vi.useFakeTimers();

    // Clear all existing toasts first and add new one
    const currentToasts = [...useUIStore.getState().toasts];
    currentToasts.forEach(t => useUIStore.getState().removeToast(t.id));

    useUIStore.getState().addToast({ title: 'Test toast', type: 'success' });
    render(<ToastContainer />);

    expect(screen.getByText('Test toast')).toBeInTheDocument();

    // Verify store has the toast
    expect(useUIStore.getState().toasts.length).toBe(1);

    // Fast-forward setTimeout to remove the toast
    act(() => {
      vi.advanceTimersByTime(3800);
    });

    // The toast should be removed from the store
    expect(useUIStore.getState().toasts.length).toBe(0);
  });

  it('tiene role region con aria-label Notificaciones', () => {
    useUIStore.getState().addToast({ title: 'Test', type: 'success' });
    render(<ToastContainer />);

    expect(screen.getByRole('region', { name: /Notificaciones/i })).toBeInTheDocument();
  });
});

describe('Input', () => {
  it('renderiza con label y clase field', () => {
    render(<Input label="Nombre" />);
    const input = screen.getByLabelText('Nombre');
    expect(input).toBeInTheDocument();
    expect(input.closest('.field')).toBeInTheDocument();
  });

  it('renderiza con clase inp', () => {
    render(<Input label="Nombre" />);
    const input = screen.getByLabelText('Nombre');
    expect(input.className).toContain('inp');
  });

  it('renderiza con error y clase ferr', () => {
    render(<Input label="Nombre" error="Campo requerido" />);
    const error = screen.getByText('Campo requerido');
    expect(error.closest('.ferr')).toBeInTheDocument();
  });

  it('renderiza con helperText y clase help', () => {
    render(<Input label="Nombre" helperText="Ingresa tu nombre" />);
    const helper = screen.getByText('Ingresa tu nombre');
    expect(helper.className).toContain('help');
  });

  it('usa htmlFor correcto en el label', () => {
    render(<Input label="Nombre de usuario" />);
    const input = screen.getByLabelText('Nombre de usuario');
    // The label's htmlFor matches the input's id
    expect(input.id).toBe('input-nombre-de-usuario');
  });

  it('renderiza sin label cuando no se proporciona', () => {
    render(<Input placeholder="Nombre" />);
    const input = screen.getByPlaceholderText('Nombre');
    expect(input).toBeInTheDocument();
    expect(input.closest('.field')).toBeInTheDocument();
  });
});

describe('Select', () => {
  const opciones = [
    { value: '1', label: 'Opción 1' },
    { value: '2', label: 'Opción 2' },
  ];

  it('renderiza Select con clase inp', () => {
    render(<Select label="Tipo" options={opciones} />);
    const select = screen.getByLabelText('Tipo');
    expect(select).toBeInTheDocument();
    expect(select.className).toContain('inp');
  });

  it('renderiza opciones', () => {
    render(<Select label="Tipo" options={opciones} />);
    expect(screen.getByText('Opción 1')).toBeInTheDocument();
    expect(screen.getByText('Opción 2')).toBeInTheDocument();
  });

  it('renderiza con error', () => {
    render(<Select label="Tipo" options={opciones} error="Selección requerida" />);
    const error = screen.getByText('Selección requerida');
    expect(error.closest('.ferr')).toBeInTheDocument();
  });

  it('renderiza con helperText', () => {
    render(<Select label="Tipo" options={opciones} helperText="Elige un tipo" />);
    const helper = screen.getByText('Elige un tipo');
    expect(helper.className).toContain('help');
  });
});

describe('DatePicker', () => {
  it('renderiza DatePicker con tipo date', () => {
    render(<DatePicker label="Fecha" />);
    const input = screen.getByLabelText('Fecha');
    expect(input).toBeInTheDocument();
    expect(input.getAttribute('type')).toBe('date');
    expect(input.className).toContain('inp');
  });

  it('renderiza con error', () => {
    render(<DatePicker label="Fecha" error="Fecha requerida" />);
    const error = screen.getByText('Fecha requerida');
    expect(error.closest('.ferr')).toBeInTheDocument();
  });

  it('renderiza con helperText', () => {
    render(<DatePicker label="Fecha" helperText="Selecciona una fecha" />);
    const helper = screen.getByText('Selecciona una fecha');
    expect(helper.className).toContain('help');
  });
});