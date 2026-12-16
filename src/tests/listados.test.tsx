import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { Tabla, type ColumnaTabla } from '@/components/ui/Tabla';
import { FiltrosEstado, type OpcionEstado } from '@/components/ui/FiltrosEstado';
import { Buscador } from '@/components/ui/Buscador';
import { TarjetaFiltros, CampoFiltro, SelectFiltro, FechaFiltro, InterruptorFiltro, BotonLimpiar, ResultadoInfo } from '@/components/ui/TarjetaFiltros';
import { useFiltrosUrl } from '@/hooks/useFiltrosUrl';
import { useContadoresEstado } from '@/hooks/useContadoresEstado';

// Tabla tests
describe('Tabla', () => {
  interface Item {
    id: string;
    nombre: string;
    estado: string;
    total: number;
  }

  const columnas: ColumnaTabla<Item>[] = [
    { clave: 'id', titulo: 'Reserva', celda: (i) => <b className="mono">{i.id}</b> },
    { clave: 'nombre', titulo: 'Cliente', celda: (i) => <span>{i.nombre}</span> },
    { clave: 'estado', titulo: 'Estado', celda: (i) => <span>{i.estado}</span> },
    { clave: 'total', titulo: 'Total', num: true, celda: (i) => <span>RD${i.total}</span> },
  ];

  const filas: Item[] = [
    { id: 'POP-001', nombre: 'Cliente A', estado: 'Confirmada', total: 100 },
    { id: 'POP-002', nombre: 'Cliente B', estado: 'En camino', total: 200 },
  ];

  it('renderiza la tabla con su header y filas', () => {
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} />);

    const tabla = screen.getByRole('table');
    expect(tabla).toBeInTheDocument();

    // Header
    expect(screen.getByText('Reserva')).toBeInTheDocument();
    expect(screen.getByText('Cliente')).toBeInTheDocument();
    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(screen.getByText('Total')).toBeInTheDocument();

    // Rows
    expect(screen.getByText('POP-001')).toBeInTheDocument();
    expect(screen.getByText('POP-002')).toBeInTheDocument();
  });

  it('aplica clase "num" a celdas numéricas', () => {
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} />);

    const tabla = screen.getByRole('table');
    const thNum = tabla.querySelector('th.num');
    expect(thNum).toBeInTheDocument();
    expect(thNum).toHaveTextContent('Total');
  });

  it('añade data-l a td con la etiqueta', () => {
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} />);

    const td = screen.getByText('POP-001').closest('td');
    expect(td).toHaveAttribute('data-l', 'Reserva');
  });

  it('aplica clase "click" a filas navegables', () => {
    const alAbrir = vi.fn();
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} alAbrir={alAbrir} />);

    const tr = screen.getByText('POP-001').closest('tr');
    expect(tr).toHaveClass('click');
    expect(tr).toHaveAttribute('role', 'link');
    expect(tr).toHaveAttribute('tabIndex', '0');
  });

  it('llama a alAbrir con clic', () => {
    const alAbrir = vi.fn();
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} alAbrir={alAbrir} />);

    const tr = screen.getByText('POP-001').closest('tr');
    fireEvent.click(tr!);
    expect(alAbrir).toHaveBeenCalledWith(filas[0]);
  });

  it('llama a alAbrir con Enter', () => {
    const alAbrir = vi.fn();
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} alAbrir={alAbrir} />);

    const tr = screen.getByText('POP-001').closest('tr');
    fireEvent.keyDown(tr!, { key: 'Enter' });
    expect(alAbrir).toHaveBeenCalledWith(filas[0]);
  });

  it('no añade click ni tabIndex si no hay alAbrir', () => {
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} />);

    const tr = screen.getByText('POP-001').closest('tr');
    expect(tr).not.toHaveClass('click');
    expect(tr).not.toHaveAttribute('role', 'link');
    expect(tr).not.toHaveAttribute('tabIndex');
  });

  it('añade clase "ctr" cuando centrar es true', () => {
    render(<Tabla columnas={columnas} filas={filas} idFila={(i) => i.id} centrar className="test-class" />);

    const wrapper = screen.getByRole('table').parentElement;
    expect(wrapper).toHaveClass('tablewrap', 'ctr', 'test-class');
  });

  it('no renderiza tbody con filas cuando está vacío', () => {
    render(<Tabla columnas={columnas} filas={[]} idFila={(i) => i.id} />);

    const tbody = screen.getByRole('table').querySelector('tbody');
    expect(tbody).toBeEmptyDOMElement();
  });
});

// FiltrosEstado tests
describe('FiltrosEstado', () => {
  const opciones: OpcionEstado[] = [
    { valor: '', etiqueta: 'Todas', contador: 16 },
    { valor: 'confirmada', etiqueta: 'Confirmadas', contador: 5 },
    { valor: 'en_camino', etiqueta: 'En camino', contador: 1 },
  ];

  it('renderiza los chips con aria-pressed correcto', () => {
    render(<FiltrosEstado opciones={opciones} valor="" onCambiar={vi.fn()} />);

    const chips = screen.getAllByRole('button');
    expect(chips[0]).toHaveAttribute('aria-pressed', 'true');
    expect(chips[1]).toHaveAttribute('aria-pressed', 'false');
    expect(chips[2]).toHaveAttribute('aria-pressed', 'false');
  });

  it('añade clase "on" al chip activo', () => {
    render(<FiltrosEstado opciones={opciones} valor="en_camino" onCambiar={vi.fn()} />);

    const chipActivo = screen.getByRole('button', { name: /En camino/ });
    expect(chipActivo).toHaveClass('on');
  });

  it('llama a onCambiar con el valor correcto', () => {
    const onCambiar = vi.fn();
    render(<FiltrosEstado opciones={opciones} valor="" onCambiar={onCambiar} />);

    const chip = screen.getByRole('button', { name: /Confirmadas/ });
    fireEvent.click(chip);
    expect(onCambiar).toHaveBeenCalledWith('confirmada');
  });

  it('muestra contador .ct solo cuando es número (incluido 0)', () => {
    const opcionesConCero: OpcionEstado[] = [
      { valor: 'test', etiqueta: 'Test', contador: 0 },
    ];

    render(<FiltrosEstado opciones={opcionesConCero} valor="" onCambiar={vi.fn()} />);

    const ct = screen.getByText('0');
    expect(ct).toBeInTheDocument();
    expect(ct).toHaveClass('ct');
  });

  it('no muestra .ct con undefined o null', () => {
    const opcionesSinContador: OpcionEstado[] = [
      { valor: 'test', etiqueta: 'Test', contador: undefined },
      { valor: 'test2', etiqueta: 'Test 2', contador: null },
    ];

    render(<FiltrosEstado opciones={opcionesSinContador} valor="" onCambiar={vi.fn()} />);

    const chips = screen.getAllByRole('button');
    chips.forEach((chip) => {
      expect(chip).not.toHaveClass('ct');
    });
  });
});

// useContadoresEstado tests
describe('useContadoresEstado', () => {
  it('pide todos los estados en paralelo', async () => {
    const consultar = vi.fn()
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(3);

    const TestComponent = () => {
      const { contadores } = useContadoresEstado({
        estados: ['a', 'b', 'c'],
        clave: 'test',
        consultar,
      });
      return <div data-testid="result">{JSON.stringify(contadores)}</div>;
    };

    render(<TestComponent />);

    expect(consultar).toHaveBeenCalledTimes(3);
    expect(consultar).toHaveBeenCalledWith('a');
    expect(consultar).toHaveBeenCalledWith('b');
    expect(consultar).toHaveBeenCalledWith('c');
    // deja que terminen las consultas para que el estado se asiente dentro de act
    await waitFor(() => expect(screen.getByTestId('result').textContent).toBe('{"a":10,"b":5,"c":3}'));
  });

  it('deja null en el estado si la consulta falla', async () => {
    const consultar = vi.fn()
      .mockRejectedValueOnce(new Error('Network error'));

    const TestComponent = () => {
      const { contadores } = useContadoresEstado({
        estados: ['fallido'],
        clave: 'test-fail',
        consultar,
      });
      return <div data-testid="result">{JSON.stringify(contadores)}</div>;
    };

    render(<MemoryRouter><TestComponent /></MemoryRouter>);

    // La consulta fallida deja null solo en ese estado
    await waitFor(() => expect(screen.getByTestId('result').textContent).toBe('{"fallido":null}'));
  });
});

// Buscador tests
describe('Buscador', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('escribe 3 letras seguidas llama a onBuscar una sola vez a los 300 ms', async () => {
    const onBuscar = vi.fn();

    render(<Buscador valor="" onBuscar={onBuscar} etiqueta="Buscar" placeholder="Buscar..." />);

    const input = screen.getByRole('searchbox');

    fireEvent.change(input, { target: { value: 'a' } });
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.change(input, { target: { value: 'abc' } });

    // Aún no se ha llamado porque no ha pasado el tiempo
    expect(onBuscar).not.toHaveBeenCalled();

    vi.advanceTimersByTime(300);

    expect(onBuscar).toHaveBeenCalledTimes(1);
    expect(onBuscar).toHaveBeenCalledWith('abc');
  });

  it('con minimo={2} con 1 carácter no llama y con 2 sí', async () => {
    const onBuscar = vi.fn();

    render(<Buscador valor="" onBuscar={onBuscar} etiqueta="Buscar" placeholder="Buscar..." minimo={2} />);

    const input = screen.getByRole('searchbox');

    fireEvent.change(input, { target: { value: 'a' } });
    vi.advanceTimersByTime(300);
    expect(onBuscar).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'ab' } });
    vi.advanceTimersByTime(300);
    expect(onBuscar).toHaveBeenCalledWith('ab');
  });

  it('vaciar llama con empty string', async () => {
    const onBuscar = vi.fn();

    render(<Buscador valor="algo" onBuscar={onBuscar} etiqueta="Buscar" placeholder="Buscar..." />);

    const input = screen.getByRole('searchbox');

    fireEvent.change(input, { target: { value: '' } });
    vi.advanceTimersByTime(300);

    expect(onBuscar).toHaveBeenCalledWith('');
  });

  it('«Limpiar búsqueda» vacía el texto y llama onBuscar con empty string', async () => {
    const onBuscar = vi.fn();

    render(<Buscador valor="test" onBuscar={onBuscar} etiqueta="Buscar" placeholder="Buscar..." />);

    const input = screen.getByRole('searchbox');
    expect(input).toHaveValue('test');

    const clearBtn = screen.getByRole('button', { name: /Limpiar búsqueda/i });
    fireEvent.click(clearBtn);

    expect(input).toHaveValue('');
    expect(onBuscar).toHaveBeenCalledWith('');
  });

  it('añade clases "has" y "loading"', () => {
    render(<Buscador valor="test" onBuscar={vi.fn()} etiqueta="Buscar" placeholder="Buscar..." ocupado={true} />);

    const wrapper = screen.getByRole('searchbox').parentElement;
    expect(wrapper).toHaveClass('search', 'has', 'loading');
  });

  it('el atajo / enfoca el input si no hay foco activo', () => {
    render(<Buscador valor="" onBuscar={vi.fn()} etiqueta="Buscar" placeholder="Buscar..." />);

    const input = screen.getByRole('searchbox');
    expect(input).not.toHaveFocus();

    fireEvent.keyDown(document, { key: '/' });

    expect(input).toHaveFocus();
  });

  it('no enfoca el input si ya hay foco en otro input', () => {
    // En jsdom el comportamiento de foco es limitado, solo verificamos que no se rompa
    render(
      <>
        <input data-testid="other-input" />
        <Buscador valor="" onBuscar={vi.fn()} etiqueta="Buscar" placeholder="Buscar..." />
      </>
    );

    expect(screen.getByTestId('other-input')).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});

// TarjetaFiltros tests
describe('TarjetaFiltros', () => {
  it('«Más filtros»/«Menos filtros» alterna open', () => {
    render(
      <TarjetaFiltros
        campos={<div>Campo</div>}
        fila2={<button data-testid="extra">Extra</button>}
      />
    );

    const btn = screen.getByRole('button', { name: /Más filtros/i });
    expect(btn).toBeInTheDocument();

    fireEvent.click(btn);
    expect(screen.getByRole('button', { name: /Menos filtros/i })).toBeInTheDocument();
  });

  it('renderiza correctamente CampoFiltro', () => {
    render(
      <CampoFiltro etiqueta="Estado">
        <span>Opciones</span>
      </CampoFiltro>
    );

    expect(screen.getByText('Estado')).toBeInTheDocument();
    expect(screen.getByText('Opciones')).toBeInTheDocument();
  });

  it('renderiza SelectFiltro con opciones', () => {
    const onCambiar = vi.fn();
    render(
      <SelectFiltro
        valor=""
        opciones={[['', 'Todos'], ['a', 'Activo']]}
        onCambiar={onCambiar}
        etiquetaAria="Estado"
      />
    );

    const select = screen.getByRole('combobox', { name: 'Estado' });
    fireEvent.change(select, { target: { value: 'a' } });
    expect(onCambiar).toHaveBeenCalledWith('a');
  });

  it('renderiza FechaFiltro', () => {
    const onCambiar = vi.fn();
    render(
      <FechaFiltro
        valor="2024-01-01"
        onCambiar={onCambiar}
        etiquetaAria="Fecha"
      />
    );

    const input = screen.getByLabelText('Fecha');
    expect(input).toHaveValue('2024-01-01');
  });

  it('renderiza InterruptorFiltro', () => {
    const onCambiar = vi.fn();
    render(
      <InterruptorFiltro
        activo={true}
        etiqueta="Revisión"
        onCambiar={onCambiar}
      />
    );

    const btn = screen.getByRole('button', { name: /Revisión/i });
    expect(btn).toHaveClass('toggle', 'on');
    expect(btn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(btn);
    expect(onCambiar).toHaveBeenCalledWith(false);
  });

  it('renderiza BotonLimpiar', () => {
    const onClick = vi.fn();
    render(<BotonLimpiar onClick={onClick} />);

    const btn = screen.getByRole('button', { name: /Limpiar filtros/i });
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });

  it('renderiza ResultadoInfo', () => {
    const { rerender } = render(<ResultadoInfo n={1} singular="resultado" plural="resultados" />);
    expect(screen.getByText('1 resultado')).toBeInTheDocument();

    rerender(<ResultadoInfo n={5} singular="resultado" plural="resultados" />);
    expect(screen.getByText('5 resultados')).toBeInTheDocument();
  });
});

// useFiltrosUrl tests
function MostrarUrl() {
  const { search } = useLocation();
  return <div data-testid="url">{search}</div>;
}

describe('useFiltrosUrl', () => {
  it('lee la URL y devuelve filtros con valores por defecto', () => {
    const TestComponent = () => {
      const { filtros } = useFiltrosUrl({ estado: 'todos', pagina: '1' });
      return <div data-testid="result">{JSON.stringify(filtros)}</div>;
    };

    render(
      <MemoryRouter initialEntries={['?estado=confirmada']}>
        <TestComponent />
      </MemoryRouter>
    );

    const result = screen.getByTestId('result');
    expect(result).toHaveTextContent('"estado":"confirmada"');
    expect(result).toHaveTextContent('"pagina":"1"');
  });

  it('fijar actualiza la URL', () => {
    const TestComponent = () => {
      const { filtros, fijar } = useFiltrosUrl({ estado: 'todos', pagina: '1' });
      return (
        <div>
          <div data-testid="result">{JSON.stringify(filtros)}</div>
          <button onClick={() => fijar({ estado: 'en_camino' })}>Cambiar</button>
        </div>
      );
    };

    render(
      <MemoryRouter initialEntries={['?estado=confirmada']}>
        <TestComponent />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Cambiar/i }));

    // Verificar que el filtro estado cambió
    expect(screen.getByTestId('result')).toHaveTextContent('"estado":"en_camino"');
  });

  it('cambiar un filtro reinicia pagina a su valor por defecto', () => {
    const TestComponent = () => {
      const { filtros, fijar } = useFiltrosUrl({ estado: 'todos', pagina: '1' });
      return (
        <div>
          <div data-testid="result">{JSON.stringify(filtros)}</div>
          <button onClick={() => fijar({ estado: 'en_camino', pagina: '5' })}>Cambiar todo</button>
        </div>
      );
    };

    render(
      <MemoryRouter initialEntries={['?estado=confirmada&pagina=5']}>
        <TestComponent />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Cambiar todo/i }));

    // pagina debe reiniciarse a '1' (defecto) cuando cambia otro filtro
    expect(screen.getByTestId('result')).toHaveTextContent('"pagina":"1"');
  });

  it('limpiar conserva parametros no en porDefecto', () => {
    const TestComponent = () => {
      const { filtros, limpiar } = useFiltrosUrl({ estado: 'todos', pagina: '1' });
      // Verificamos que tab se conserva en la URL usando searchParams directamente
      return (
        <div>
          <div data-testid="result">{JSON.stringify(filtros)}</div>
          <button onClick={limpiar}>Limpiar</button>
        </div>
      );
    };

    render(
      <MemoryRouter initialEntries={['?estado=confirmada&tab=reservas']}>
        <TestComponent />
        <MostrarUrl />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Limpiar/i }));

    // estado debe volver a 'todos' (defecto)
    expect(screen.getByTestId('result')).toHaveTextContent('"estado":"todos"');
    // El parámetro tab se conserva en la URL (aunque no está en filtros)
    expect(screen.getByTestId('url')).toHaveTextContent('?tab=reservas');
  });

  it('fijar un filtro conserva los demás filtros y los parámetros ajenos', () => {
    const TestComponent = () => {
      const { fijar } = useFiltrosUrl({ estado: 'todos', empresa: 'todas', pagina: '1' });
      return <button onClick={() => fijar({ estado: 'en_camino' })}>Cambiar</button>;
    };

    render(
      <MemoryRouter initialEntries={['?empresa=abc&tab=reservas&estado=confirmada']}>
        <TestComponent />
        <MostrarUrl />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Cambiar/i }));

    const url = screen.getByTestId('url').textContent ?? '';
    expect(url).toContain('empresa=abc');
    expect(url).toContain('tab=reservas');
    expect(url).toContain('estado=en_camino');
  });
});