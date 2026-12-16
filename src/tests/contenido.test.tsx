import { describe, it, expect, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PageHead } from '@/components/ui/PageHead';
import { Tarjeta, ListaDatos, Mono } from '@/components/ui/Tarjeta';
import { Mosaicos, Conteos } from '@/components/ui/Mosaicos';
import { Pestanas } from '@/components/ui/Pestanas';
import { Persona, Resaltado } from '@/components/ui/Persona';
import { Estrellas } from '@/components/ui/Estrellas';
import { BotonVolver } from '@/components/ui/BotonVolver';
import { useUIStore } from '@/store/uiStore';
import { Landmark } from 'lucide-react';
import React from 'react';

describe('PageHead', () => {
  afterEach(() => {
    useUIStore.setState({ paginaConEncabezado: false });
  });

  it('renderiza título y subtítulo', () => {
    render(<PageHead titulo="Título de página" subtitulo="Subtítulo de la página" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Título de página');
    expect(screen.getByText('Subtítulo de la página')).toBeInTheDocument();
    expect(useUIStore.getState().paginaConEncabezado).toBe(true);
  });

  it('renderiza sin subtítulo opcional', () => {
    render(<PageHead titulo="Título solo" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Título solo');
  });

  it('marca la página con encabezado al montar y lo quita al desmontar', () => {
    const { unmount } = render(<PageHead titulo="Test" />);
    expect(useUIStore.getState().paginaConEncabezado).toBe(true);

    unmount();
    expect(useUIStore.getState().paginaConEncabezado).toBe(false);
  });

  it('renderiza hijos en el contenedor de la derecha', () => {
    render(
      <PageHead titulo="Título">
        <button>Acción 1</button>
        <button>Acción 2</button>
      </PageHead>
    );
    expect(screen.getByText('Acción 1')).toBeInTheDocument();
    expect(screen.getByText('Acción 2')).toBeInTheDocument();
  });
});

describe('Tarjeta', () => {
  it('renderiza con título y descripción', () => {
    render(
      <Tarjeta titulo="Título de tarjeta" descripcion="Descripción corta" />
    );
    expect(screen.getByText('Título de tarjeta')).toBeInTheDocument();
    expect(screen.getByText('Descripción corta')).toBeInTheDocument();
  });

  it('renderiza icono cuando se proporciona', () => {
    render(<Tarjeta titulo="Con icono" icono={<Landmark data-testid="icono" />} />);
    expect(screen.getByTestId('icono')).toBeInTheDocument();
  });

  it('renderiza derecha opcional', () => {
    render(
      <Tarjeta titulo="Título">
        <div>Contenido de tarjeta</div>
      </Tarjeta>
    );
    expect(screen.getByText('Contenido de tarjeta')).toBeInTheDocument();
  });

  it('aplica clase flush cuando plana es true', () => {
    const { container } = render(
      <Tarjeta titulo="Plana" plana />
    );
    const div = container.querySelector('.cb');
    expect(div).toHaveClass('flush');
  });
});

describe('ListaDatos', () => {
  it('renderiza filas correctamente', () => {
    render(
      <ListaDatos
        filas={[
          ['Nombre', 'Juan Pérez'],
          ['Edad', 30],
          ['Teléfono', '—'],
        ]}
      />
    );
    expect(screen.getByText('Nombre')).toBeInTheDocument();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('Edad')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText('Teléfono')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('muestra guion para valor null o undefined', () => {
    render(
      <ListaDatos
        filas={[
          ['Campo', null],
          ['Otro', undefined],
        ]}
      />
    );
    // Debe mostrar guion para null y undefined
    const guiones = screen.getAllByText('—');
    expect(guiones).toHaveLength(2);
  });

  it('muestra 0 correctamente', () => {
    render(
      <ListaDatos filas={[['Cero', 0]]} />
    );
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('muestra cadena vacía correctamente', () => {
    render(
      <ListaDatos filas={[['Vacío', '']]} />
    );
    expect(screen.getByText('Vacío')).toBeInTheDocument();
  });
});

describe('Mono', () => {
  it('envuelve contenido en span con clase mono', () => {
    render(<Mono>Texto monoespaciado</Mono>);
    const span = screen.getByText('Texto monoespaciado');
    expect(span.tagName.toLowerCase()).toBe('span');
    expect(span).toHaveClass('mono');
  });
});

describe('Mosaicos', () => {
  it('renderiza mosaicos con icono, valor y etiqueta', () => {
    render(
      <Mosaicos
        items={[
          { icono: <Landmark />, color: 'wine', valor: '8', etiqueta: 'Servicios hoy' },
        ]}
      />
    );
    expect(screen.getByText('Servicios hoy')).toBeInTheDocument();
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('renderiza con subtext y tono', () => {
    render(
      <Mosaicos
        items={[
          { icono: <Landmark />, color: 'ok', valor: 'RD$48,250.00', etiqueta: 'Ingresos', sub: 'RD$41,012.50 netos', tonoSub: 'ok' },
        ]}
      />
    );
    expect(screen.getByText('RD$41,012.50 netos')).toBeInTheDocument();
  });

  it('renderiza con div cuando no tiene ruta', () => {
    render(
      <Mosaicos
        items={[
          { icono: <Landmark />, color: 'wine', valor: '8', etiqueta: 'Sin ruta' },
        ]}
      />
    );
    const div = screen.getByText('Sin ruta').closest('div');
    expect(div?.tagName.toLowerCase()).toBe('div');
  });

  it('renderiza con Link cuando tiene ruta', () => {
    render(
      <MemoryRouter>
        <Mosaicos
          items={[
            { icono: <Landmark />, color: 'wine', valor: '8', etiqueta: 'Servicios', ruta: '/servicios' },
          ]}
        />
      </MemoryRouter>
    );
    const link = screen.getByText('Servicios').closest('a');
    expect(link).toHaveAttribute('href', '/servicios');
  });
});

describe('Conteos', () => {
  it('renderiza conteos con valor y etiqueta', () => {
    render(
      <Conteos
        items={[
          { valor: '5', etiqueta: 'Confirmadas' },
          { valor: '1', etiqueta: 'Requieren revisión' },
        ]}
      />
    );
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Confirmadas')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('Requieren revisión')).toBeInTheDocument();
  });

  it('aplica tono por defecto wine si no se especifica', () => {
    const { container } = render(
      <Conteos items={[{ valor: '7', etiqueta: 'Completadas' }]} />
    );
    const mini = container.querySelector('.mini');
    expect(mini?.querySelector('.v')?.className).toContain('t-wine');
  });

  it('aplica tono específico', () => {
    const { container } = render(
      <Conteos items={[{ valor: '1', etiqueta: 'Error', tono: 'bad' }]} />
    );
    const mini = container.querySelector('.mini');
    expect(mini?.querySelector('.v')?.className).toContain('t-bad');
  });
});

describe('Pestanas', () => {
  it('renderiza pestañas con icono, etiqueta y contador', () => {
    const icono = <Landmark />;
    render(
      <MemoryRouter>
        <Pestanas
          items={[
            { clave: 'general', etiqueta: 'General', icono, contador: 0 },
            { clave: 'reservas', etiqueta: 'Reservas', icono, contador: 12 },
          ]}
          activa="general"
        />
      </MemoryRouter>
    );
    expect(screen.getByText('General')).toBeInTheDocument();
    expect(screen.getByText('Reservas')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
  });

  it('marca pestaña activa', () => {
    const icono = <Landmark />;
    const { container } = render(
      <MemoryRouter>
        <Pestanas
          items={[
            { clave: 'general', etiqueta: 'General', icono },
            { clave: 'otros', etiqueta: 'Otros', icono },
          ]}
          activa="general"
        />
      </MemoryRouter>
    );
    const tab = container.querySelector('.tab.on');
    expect(tab).toHaveTextContent('General');
  });

  it('no muestra contador cuando es null', () => {
    const icono = <Landmark />;
    render(
      <MemoryRouter>
        <Pestanas
          items={[
            { clave: 'general', etiqueta: 'General', icono, contador: null },
          ]}
          activa="general"
        />
      </MemoryRouter>
    );
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });
});

describe('Persona', () => {
  it('renderiza avatar con iniciales', () => {
    render(<Persona nombre="Juan Pérez" />);
    expect(screen.getByText('JP')).toBeInTheDocument();
  });

  it('renderiza nombre y subtítulo', () => {
    render(<Persona nombre="Ana López" subtitulo="Profesora" />);
    expect(screen.getByText('Ana López')).toBeInTheDocument();
    expect(screen.getByText('Profesora')).toBeInTheDocument();
  });

  it('resalta texto coincidente sin distinguir tildes', () => {
    const { container } = render(
      <Persona nombre="María Báez" resaltar="maria" />
    );
    const mark = container.querySelector('mark');
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveTextContent('María');
  });
});

describe('Resaltado', () => {
  it('resalta texto coincidente', () => {
    const { container } = render(
      <Resaltado texto="María Báez" buscado="maria" />
    );
    const mark = container.querySelector('mark');
    expect(mark).toBeInTheDocument();
    expect(mark).toHaveTextContent('María');
  });

  it('retorna texto sin mark si no hay coincidencia', () => {
    const { container } = render(
      <Resaltado texto="Juan Pérez" buscado="ana" />
    );
    const mark = container.querySelector('mark');
    expect(mark).not.toBeInTheDocument();
  });
});

describe('Estrellas', () => {
  it('renderiza 5 estrellas', () => {
    const { container } = render(<Estrellas valor={4.5} />);
    const estrellas = container.querySelectorAll('.stars svg');
    expect(estrellas).toHaveLength(5);
  });

  it('marca las estrellas vacías con clase e', () => {
    const { container } = render(<Estrellas valor={3} />);
    const estrellasVacias = container.querySelectorAll('.stars svg.e');
    expect(estrellasVacias).toHaveLength(2);
  });

  it('marca las estrellas completas', () => {
    const { container } = render(<Estrellas valor={4} />);
    const estrellas = container.querySelectorAll('.stars svg');
    const estrellasCompletas = Array.from(estrellas).filter(s => !s.classList.contains('e'));
    expect(estrellasCompletas).toHaveLength(4);
  });

  it('tiene aria-label correcto', () => {
    render(<Estrellas valor={4} />);
    expect(screen.getByLabelText('4 de 5')).toBeInTheDocument();
  });
});

describe('BotonVolver', () => {
  it('renderiza con ruta y texto por defecto en MemoryRouter', () => {
    render(
      <MemoryRouter>
        <BotonVolver ruta="/dashboard" />
      </MemoryRouter>
    );
    const link = screen.getByText('Volver').closest('a');
    expect(link).toHaveAttribute('href', '/dashboard');
  });

  it('renderiza con texto personalizado en MemoryRouter', () => {
    render(
      <MemoryRouter>
        <BotonVolver ruta="/volver" texto="Regresar" />
      </MemoryRouter>
    );
    expect(screen.getByText('Regresar')).toBeInTheDocument();
  });

  it('tiene clase de botón y flecha', () => {
    render(
      <MemoryRouter>
        <BotonVolver ruta="/salir" />
      </MemoryRouter>
    );
    const boton = screen.getByText('Volver').closest('a');
    expect(boton).toHaveClass('btn', 'sm', 'back');
  });
});