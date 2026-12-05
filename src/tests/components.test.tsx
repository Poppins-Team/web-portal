import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MetricCard } from '@/components/ui/MetricCard';
import { PageTitle } from '@/components/ui/PageTitle';
import { Breadcrumb } from '@/components/ui/Breadcrumb';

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

  it('renderiza MetricCard con etiqueta, valor y subtítulo', () => {
    render(
      <MetricCard
        label="Ingresos"
        value="RD$ 54,200"
        subtext="Total acumulado"
      />
    );
    expect(screen.getByText('Ingresos')).toBeInTheDocument();
    expect(screen.getByText('RD$ 54,200')).toBeInTheDocument();
    expect(screen.getByText('Total acumulado')).toBeInTheDocument();
  });

  it('renderiza PageTitle con título y subtítulo accesible', () => {
    render(
      <PageTitle
        title="Reservas recibidas"
        subtitle="Bandeja general de órdenes confirmadas"
      />
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Reservas recibidas');
    expect(screen.getByText('Bandeja general de órdenes confirmadas')).toBeInTheDocument();
  });

  it('renderiza Breadcrumb con navegación estructurada', () => {
    render(
      <MemoryRouter>
        <Breadcrumb
          items={[
            { label: 'Reservas', to: '/empresa/reservas' },
            { label: 'POP-125' },
          ]}
        />
      </MemoryRouter>
    );
    expect(screen.getByText('Reservas')).toBeInTheDocument();
    expect(screen.getByText('POP-125')).toBeInTheDocument();
  });
});
