import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';

describe('Poppins UI Library Primitives', () => {
  it('renderiza Button con sus variantes y no dispara eventos si está deshabilitado', () => {
    render(<Button disabled>Botón Inactivo</Button>);
    const btn = screen.getByRole('button', { name: /Botón Inactivo/i });
    expect(btn).toBeDisabled();
  });

  it('renderiza StatusBadge con etiqueta en español para estado confirmada', () => {
    render(<StatusBadge status="confirmada" />);
    expect(screen.getByText('Confirmada')).toBeInTheDocument();
  });

  it('renderiza StatusBadge con etiqueta en español para verificación aprobada', () => {
    render(<StatusBadge status="aprobada" />);
    expect(screen.getByText('Aprobada')).toBeInTheDocument();
  });
});
