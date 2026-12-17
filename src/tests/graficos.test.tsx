import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GraficoBarras } from '@/components/ui/graficos/GraficoBarras';
import { GraficoLinea } from '@/components/ui/graficos/GraficoLinea';
import { Dona } from '@/components/ui/graficos/Dona';
import { Anillo } from '@/components/ui/graficos/Anillo';
import { FilasAlerta } from '@/components/ui/graficos/FilasAlerta';
import { ParticipacionCategoria } from '@/components/ui/graficos/ParticipacionCategoria';
import { Mosaicos } from '@/components/ui/Mosaicos';
import { kRD } from '@/utils/formato';
import { UserRoundX, Bell } from 'lucide-react';

describe('GraficoBarras', () => {
  it('renderiza con datos por defecto', () => {
    const data = [
      { etiqueta: 'A', valor: 10 },
      { etiqueta: 'B', valor: 20 },
      { etiqueta: 'C', valor: 15 },
    ];
    render(<GraficoBarras datos={data} />);
    const svg = screen.getByRole('img', { name: /Gráfico de barras/i });
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('viewBox', '0 0 640 228');
  });

  it('calcula correctamente las barras con valores grandes', () => {
    const data = [
      { etiqueta: 'Profunda', valor: 50500 },
      { etiqueta: 'Express', valor: 11400 },
      { etiqueta: 'Mudanza', valor: 5200 },
    ];
    render(<GraficoBarras datos={data} formato={kRD} />);
    const svg = screen.getByRole('img', { name: /Gráfico de barras/i });
    expect(svg).toBeInTheDocument();

    // Verificar etiquetas de barras
    expect(screen.getByText('Profunda')).toBeInTheDocument();
    expect(screen.getByText('Express')).toBeInTheDocument();
    expect(screen.getByText('Mudanza')).toBeInTheDocument();

    // Verificar rects con rx="6"
    const rects = svg.querySelectorAll('rect');
    expect(rects).toHaveLength(3);
    rects.forEach((rect) => {
      expect(rect).toHaveAttribute('rx', '6');
    });

    // Verificar etiquetas de eje con formato kRD
    expect(screen.getByText('RD$0')).toBeInTheDocument();
  });

  it('renderiza altura personalizada', () => {
    const data = [{ etiqueta: 'Test', valor: 10 }];
    const { container } = render(<GraficoBarras datos={data} alto={150} />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 640 178'); // 150 + 28
  });

  it('resalta barra específica', () => {
    const data = [
      { etiqueta: 'A', valor: 10 },
      { etiqueta: 'B', valor: 20 },
    ];
    const { container } = render(<GraficoBarras datos={data} resaltar={1} />);
    const svg = container.querySelector('svg');
    const rects = svg?.querySelectorAll('rect');
    expect(rects?.[1]).toHaveAttribute('fill', '#FF7F51');
  });
});

describe('GraficoLinea', () => {
  it('renderiza con datos por defecto', () => {
    const data = [
      { etiqueta: 'A', valor: 10 },
      { etiqueta: 'B', valor: 15 },
    ];
    render(<GraficoLinea datos={data} />);
    const svg = screen.getByRole('img', { name: /Gráfico de línea/i });
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('viewBox', '0 0 640 214');
  });

  it('calcula correctamente los puntos con formato', () => {
    const data = [
      { etiqueta: 'oct', valor: 4.4 },
      { etiqueta: 'nov', valor: 4.6 },
      { etiqueta: 'dic', valor: 4.5 },
    ];
    render(<GraficoLinea datos={data} max={5} formato={(v) => v.toFixed(1)} />);
    const svg = screen.getByRole('img', { name: /Gráfico de línea/i });
    expect(svg).toHaveAttribute('viewBox', '0 0 640 214');

    // Verificar ejes
    expect(screen.getByText('0.0')).toBeInTheDocument();
    expect(screen.getByText('2.5')).toBeInTheDocument();
    expect(screen.getByText('5.0')).toBeInTheDocument();

    // Verificar etiquetas de meses
    expect(screen.getByText('oct')).toBeInTheDocument();
    expect(screen.getByText('nov')).toBeInTheDocument();
    expect(screen.getByText('dic')).toBeInTheDocument();
  });

  it('usa max proporcionado', () => {
    const data = [{ etiqueta: 'A', valor: 50 }];
    render(<GraficoLinea datos={data} max={100} formato={(v) => String(v)} />);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });
});

describe('Dona', () => {
  it('renderiza con segmentos', () => {
    const segmentos = [
      { etiqueta: 'Completada', valor: 7, color: '#2E7D4F' },
      { etiqueta: 'Confirmada', valor: 5, color: '#2F5E8C' },
      { etiqueta: 'Cancelada', valor: 1, color: '#B8304A' },
    ];
    render(<Dona segmentos={segmentos} />);
    const svg = screen.getByRole('img', { name: 'Distribución' });
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute('viewBox', '0 0 140 140');

    // Verificar texto total
    expect(screen.getByText('13')).toBeInTheDocument();
    expect(screen.getByText('en total')).toBeInTheDocument();

    // Verificar etiquetas
    expect(screen.getByText('Completada')).toBeInTheDocument();
    expect(screen.getByText('Confirmada')).toBeInTheDocument();
    expect(screen.getByText('Cancelada')).toBeInTheDocument();

    // Verificar círculos
    const circles = svg.querySelectorAll('circle');
    expect(circles).toHaveLength(3);
  });

  it('calcula porcentajes correctamente con colors', () => {
    const segmentos = [
      { etiqueta: 'A', valor: 1, color: '#111111' },
      { etiqueta: 'B', valor: 1, color: '#222222' },
      { etiqueta: 'C', valor: 1, color: '#333333' },
    ];
    render(<Dona segmentos={segmentos} />);
    // En la leyenda hay 3 elementos .li
    const legendItems = document.querySelectorAll('.legend .li');
    expect(legendItems).toHaveLength(3);
  });

  it('maneja total cero', () => {
    const segmentos = [{ etiqueta: 'Vacío', valor: 0, color: '#fff' }];
    render(<Dona segmentos={segmentos} />);
    const svg = screen.getByRole('img', { name: 'Distribución' });
    expect(svg).toBeInTheDocument();
  });
});

describe('Anillo', () => {
  it('renderiza con porcentaje', () => {
    render(<Anillo porcentaje={92} titulo="Puntualidad" subtitulo="23 de 25 a tiempo" />);
    const texto = screen.getByText('92%');
    expect(texto).toBeInTheDocument();
    expect(texto.closest('.ring')).toHaveStyle('--p: 92');
    expect(screen.getByText('Puntualidad')).toBeInTheDocument();
    expect(screen.getByText('23 de 25 a tiempo')).toBeInTheDocument();
  });

  it('renderiza guion cuando porcentaje es null', () => {
    render(<Anillo porcentaje={null} titulo="Sin datos" subtitulo="No disponible" />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('usa 0 como valor por defecto', () => {
    const { container } = render(<Anillo titulo="Test" subtitulo="Sub" />);
    const ring = container.querySelector('.ring');
    expect(ring).toHaveStyle('--p: 0');
  });
});

describe('FilasAlerta', () => {
  it('renderiza filas con enlaces', () => {
    const filas = [
      {
        texto: 'Reservas sin personal',
        cantidad: 2,
        tono: 'bad' as const,
        ruta: '/alertas/sin-personal',
        icono: <UserRoundX className="i14" />,
      },
      {
        texto: 'Avisos sin leer',
        cantidad: 3,
        tono: 'info' as const,
        ruta: '/alertas/avisos',
        icono: <Bell className="i14" />,
      },
    ];
    render(
      <MemoryRouter>
        <FilasAlerta filas={filas} />
      </MemoryRouter>
    );

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(2);

    expect(links[0]).toHaveAttribute('href', '/alertas/sin-personal');
    expect(links[1]).toHaveAttribute('href', '/alertas/avisos');

    expect(screen.getByText('Reservas sin personal')).toBeInTheDocument();
    expect(screen.getByText('Avisos sin leer')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('aplica clases de tono correctamente', () => {
    const filas = [
      { texto: 'Error', cantidad: 1, tono: 'bad' as const, ruta: '/', icono: <Bell className="i14" /> },
      { texto: 'Advertencia', cantidad: 2, tono: 'warn' as const, ruta: '/', icono: <Bell className="i14" /> },
      { texto: 'Info', cantidad: 3, tono: 'info' as const, ruta: '/', icono: <Bell className="i14" /> },
    ];
    render(
      <MemoryRouter>
        <FilasAlerta filas={filas} />
      </MemoryRouter>
    );
    const links = screen.getAllByRole('link');
    expect(links[0]).toHaveClass('bad');
    expect(links[1]).toHaveClass('warn');
    expect(links[2]).toHaveClass('info');
  });
});

describe('ParticipacionCategoria', () => {
  const lista = [
    { id: 'a', name: 'Limpieza Profunda', completed: 5 },
    { id: 'b', name: 'Limpieza Express', completed: 2 },
    { id: 'c', name: 'Limpieza por Mudanza', completed: 0 },
  ];

  it('muestra el total, el porcentaje de cada categoría y la líder', () => {
    const { container } = render(<ParticipacionCategoria lista={lista} />);
    expect(container.querySelector('.cs-c')).toHaveTextContent('7completados');
    expect(Array.from(container.querySelectorAll('.cs-r .pc')).map((e) => e.textContent)).toEqual(['71%', '29%', '0%']);
    expect(container.querySelector('.cs-n')).toHaveTextContent('Limpieza Profunda concentra 71% de los servicios del mes.');
    expect(container.querySelectorAll('svg circle[stroke-dasharray]')).toHaveLength(2);
  });

  it('usa los colores del diseño en orden y no pinta arcos de categorías sin servicios', () => {
    const { container } = render(<ParticipacionCategoria lista={lista} />);
    const trazos = Array.from(container.querySelectorAll('svg circle[stroke-dasharray]')).map((c) => c.getAttribute('stroke'));
    expect(trazos).toEqual(['#720026', '#FF7F51']);
  });

  it('sin servicios muestra 0 y no hay frase de categoría líder', () => {
    const { container } = render(<ParticipacionCategoria lista={lista.map((c) => ({ ...c, completed: 0 }))} />);
    expect(container.querySelector('.cs-c')).toHaveTextContent('0completados');
    expect(container.querySelector('.cs-n')).toBeNull();
  });
});

describe('Mosaicos · estados de carga y error', () => {
  const base = { icono: <UserRoundX />, color: 'tang' as const, etiqueta: 'Reservas por asignar' };

  it('cargando pinta un esqueleto y conserva la etiqueta', () => {
    const { container } = render(
      <MemoryRouter>
        <Mosaicos items={[{ ...base, valor: 3, cargando: true, ruta: '/empresa/agenda' }]} />
      </MemoryRouter>
    );
    expect(container.querySelectorAll('.skel').length).toBeGreaterThan(0);
    expect(screen.getByText('Reservas por asignar')).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
  });

  it('con error muestra «—» y «Reintentar» llama a alReintentar', () => {
    const alReintentar = vi.fn();
    render(
      <MemoryRouter>
        <Mosaicos items={[{ ...base, valor: 3, error: true, alReintentar, ruta: '/empresa/agenda' }]} />
      </MemoryRouter>
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('3')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(alReintentar).toHaveBeenCalledTimes(1);
  });
});
