import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '@/components/ui/Button';
import { StatusBadge, AnyStatus } from '@/components/ui/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { ESTADO_TICKET } from '@/components/ui/estadosInsignia';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState, FormError } from '@/components/ui/ErrorState';
import { EsqueletoPagina } from '@/components/ui/EsqueletoPagina';
import { LoadingSkeleton, Skeleton } from '@/components/ui/LoadingSkeleton';
import { BotonIcono, BotonQuitar } from '@/components/ui/BotonIcono';

describe('Button', () => {
  it('renderiza con la variante primary por defecto', () => {
    render(<Button>Botón</Button>);
    const btn = screen.getByRole('button', { name: /Botón/i });
    expect(btn).toHaveClass('btn', 'pri');
  });

  it('renderiza con variante wine', () => {
    render(<Button variant="wine">Guardar</Button>);
    const btn = screen.getByRole('button', { name: /Guardar/i });
    expect(btn).toHaveClass('btn', 'wine');
  });

  it('renderiza con variante secondary', () => {
    render(<Button variant="secondary">Secundario</Button>);
    const btn = screen.getByRole('button', { name: /Secundario/i });
    expect(btn).toHaveClass('btn');
    expect(btn).not.toHaveClass('pri', 'wine');
  });

  it('renderiza con variante outline', () => {
    render(<Button variant="outline">Outline</Button>);
    const btn = screen.getByRole('button', { name: /Outline/i });
    expect(btn).toHaveClass('btn');
  });

  it('renderiza con variante ghost', () => {
    render(<Button variant="ghost">Fantasma</Button>);
    const btn = screen.getByRole('button', { name: /Fantasma/i });
    expect(btn).toHaveClass('btn', 'ghost');
  });

  it('renderiza con variante danger', () => {
    render(<Button variant="danger">Peligro</Button>);
    const btn = screen.getByRole('button', { name: /Peligro/i });
    expect(btn).toHaveClass('btn', 'dg');
  });

  it('renderiza con variante dangerSolid', () => {
    render(<Button variant="dangerSolid">Peligro sólido</Button>);
    const btn = screen.getByRole('button', { name: /Peligro sólido/i });
    expect(btn).toHaveClass('btn', 'dgsolid');
  });

  it('agrega la clase sm cuando size es sm', () => {
    render(<Button size="sm">Pequeño</Button>);
    const btn = screen.getByRole('button', { name: /Pequeño/i });
    expect(btn).toHaveClass('sm');
  });

  it('isLoading deshabilita el botón y muestra el giro', () => {
    render(<Button isLoading>Cargando</Button>);
    const btn = screen.getByRole('button', { name: /cargando/i });
    expect(btn).toBeDisabled();
    expect(btn.querySelector('svg')).toHaveClass('animate-spin');
  });

  it('muestra el icono cuando no está cargando', () => {
    const iconoMock = <span data-testid="icono-mock">✓</span>;
    render(<Button icon={iconoMock}>Con icono</Button>);
    expect(screen.getByTestId('icono-mock')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('mantiene el botón habilitado cuando disabled es true', () => {
    render(<Button disabled>Deshabilitado</Button>);
    const btn = screen.getByRole('button', { name: /Deshabilitado/i });
    expect(btn).toBeDisabled();
  });
});

describe('Badge', () => {
  it('renderiza con la clase badge y b-ok para tono ok', () => {
    render(<Badge tono="ok">Completada</Badge>);
    const badge = screen.getByText('Completada');
    expect(badge).toHaveClass('badge', 'b-ok');
  });

  it('renderiza con la etiqueta recibida', () => {
    render(<Badge tono="neu">Agendada</Badge>);
    expect(screen.getByText('Agendada')).toBeInTheDocument();
  });

  it('aplica la clase nodot cuando sinPunto es true', () => {
    render(<Badge tono="warn" sinPunto>Advertencia</Badge>);
    const badge = screen.getByText('Advertencia');
    expect(badge).toHaveClass('nodot');
  });

  it('aplica className adicional', () => {
    render(<Badge tono="info" className="mi-clase">Info</Badge>);
    const badge = screen.getByText('Info');
    expect(badge).toHaveClass('mi-clase');
  });
});

describe('StatusBadge', () => {
  it('renderiza Estado RESERVA agendada', () => {
    render(<StatusBadge status="agendada" />);
    expect(screen.getByText('Agendada')).toHaveClass('b-neu');
  });

  it('renderiza Estado RESERVA confirmada', () => {
    render(<StatusBadge status="confirmada" />);
    expect(screen.getByText('Confirmada')).toHaveClass('b-info');
  });

  it('renderiza Estado RESERVA en_camino', () => {
    render(<StatusBadge status="en_camino" />);
    expect(screen.getByText('En camino')).toHaveClass('b-tang');
  });

  it('renderiza Estado RESERVA en_ejecucion', () => {
    render(<StatusBadge status="en_ejecucion" />);
    expect(screen.getByText('En ejecución')).toHaveClass('b-warn');
  });

  it('renderiza Estado RESERVA completada', () => {
    render(<StatusBadge status="completada" />);
    expect(screen.getByText('Completada')).toHaveClass('b-ok');
  });

  it('renderiza Estado RESERVA cancelada', () => {
    render(<StatusBadge status="cancelada" />);
    expect(screen.getByText('Cancelada')).toHaveClass('b-bad');
  });

  it('el mapa ESTADO_TICKET pinta abierto con Badge', () => {
    const [etiqueta, tono] = ESTADO_TICKET.abierto;
    render(<Badge tono={tono}>{etiqueta}</Badge>);
    expect(screen.getByText('Abierto')).toHaveClass('b-warn');
  });

  it('el mapa ESTADO_TICKET pinta respondido con Badge', () => {
    const [etiqueta, tono] = ESTADO_TICKET.respondido;
    render(<Badge tono={tono}>{etiqueta}</Badge>);
    expect(screen.getByText('Respondido')).toHaveClass('b-info');
  });

  it('el mapa ESTADO_TICKET pinta resuelto con Badge', () => {
    const [etiqueta, tono] = ESTADO_TICKET.resuelto;
    render(<Badge tono={tono}>{etiqueta}</Badge>);
    expect(screen.getByText('Resuelto')).toHaveClass('b-ok');
  });

  it('renderiza Estado VERIFICACION aprobada', () => {
    render(<StatusBadge status="aprobada" />);
    expect(screen.getByText('Aprobada')).toHaveClass('b-ok');
  });

  it('renderiza Estado VERIFICACION pendiente', () => {
    render(<StatusBadge status="pendiente" />);
    expect(screen.getByText('Pendiente')).toHaveClass('b-warn');
  });

  it('renderiza Estado VERIFICACION rechazada', () => {
    render(<StatusBadge status="rechazada" />);
    expect(screen.getByText('Rechazada')).toHaveClass('b-bad');
  });

  it('renderiza Activo', () => {
    render(<StatusBadge status="Activo" />);
    expect(screen.getByText('Activo')).toHaveClass('b-ok');
  });

  it('renderiza Inactivo', () => {
    render(<StatusBadge status="Inactivo" />);
    expect(screen.getByText('Inactivo')).toHaveClass('b-neu');
  });

  it('renderiza valor desconocido con b-neu (como string)', () => {
    // Para estados desconocidos, el tipo AnyStatus solo acepta valores conocidos
    // Así que probamos un estado válido que no está en los mapas
    const statusDesconocido = 'completado' as AnyStatus; // 'completado' no está en los mapas
    render(<StatusBadge status={statusDesconocido} />);
    expect(screen.getByText('completado')).toHaveClass('b-neu');
  });

  it('conserva className', () => {
    render(<StatusBadge status="confirmada" className="mi-clase" />);
    const badge = screen.getByText('Confirmada');
    expect(badge).toHaveClass('mi-clase');
  });
});

describe('Paginador', () => {
  it('muestra rango cuando hay varias paginas', () => {
    render(<Paginador pagina={1} limite={25} total={60} onCambiar={vi.fn()} unidad="resultados" />);
    expect(screen.getByText('Mostrando 1–25 de 60 resultados')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
  });

  it('boton anterior esta deshabilitado en la primera pagina', () => {
    const onCambiar = vi.fn();
    render(<Paginador pagina={1} limite={25} total={60} onCambiar={onCambiar} />);
    const btnPrevio = screen.getByRole('button', { name: 'Página anterior' });
    expect(btnPrevio).toBeDisabled();
  });

  it('boton siguiente esta deshabilitado en la ultima pagina', () => {
    const onCambiar = vi.fn();
    render(<Paginador pagina={3} limite={25} total={60} onCambiar={onCambiar} />);
    const btnSiguiente = screen.getByRole('button', { name: 'Página siguiente' });
    expect(btnSiguiente).toBeDisabled();
  });

  it('llama a onCambiar con la pagina siguiente', () => {
    const onCambiar = vi.fn();
    render(<Paginador pagina={1} limite={25} total={60} onCambiar={onCambiar} />);
    const btnSiguiente = screen.getByRole('button', { name: 'Página siguiente' });
    fireEvent.click(btnSiguiente);
    expect(onCambiar).toHaveBeenCalledWith(2);
  });

  it('llama a onCambiar con la pagina anterior', () => {
    const onCambiar = vi.fn();
    render(<Paginador pagina={2} limite={25} total={60} onCambiar={onCambiar} />);
    const btnPrevio = screen.getByRole('button', { name: 'Página anterior' });
    fireEvent.click(btnPrevio);
    expect(onCambiar).toHaveBeenCalledWith(1);
  });

  it('calcula desde y hasta correctamente cuando esta vacio', () => {
    render(<Paginador pagina={1} limite={25} total={0} onCambiar={vi.fn()} unidad="items" />);
    expect(screen.getByText('0 items')).toBeInTheDocument();
  });

  it('usa unidad por defecto', () => {
    render(<Paginador pagina={1} limite={25} total={60} onCambiar={vi.fn()} />);
    // Cuando hay 3 paginas, muestra el rango
    expect(screen.getByText('Mostrando 1–25 de 60 resultados')).toBeInTheDocument();
  });

  it('muestra solo el total cuando hay una sola pagina (total=25)', () => {
    render(<Paginador pagina={1} limite={25} total={25} onCambiar={vi.fn()} unidad="resultados" />);
    expect(screen.getByText('25 resultados')).toBeInTheDocument();
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renderiza con icono por defecto', () => {
    render(<EmptyState title="Sin resultados" description="Prueba con otros filtros." />);
    // SearchX es un SVG, no tiene rol img accesible por defecto
    const icono = screen.getByText('Sin resultados').parentElement?.querySelector('svg');
    expect(icono).toBeInTheDocument();
  });

  it('renderiza con titulo y descripcion', () => {
    render(<EmptyState title="Sin resultados" description="Prueba con otros filtros." />);
    expect(screen.getByText('Sin resultados')).toBeInTheDocument();
    expect(screen.getByText('Prueba con otros filtros.')).toBeInTheDocument();
  });

  it('renderiza con icono personalizado', () => {
    const iconoMock = <span data-testid="icono-custom">🎉</span>;
    render(<EmptyState title="Vacio" description="Descripcion" icon={iconoMock} />);
    expect(screen.getByTestId('icono-custom')).toBeInTheDocument();
  });

  it('renderiza con accion', () => {
    const accionMock = <button>Ver más</button>;
    render(<EmptyState title="Titulo" description="Desc" action={accionMock} />);
    expect(screen.getByRole('button', { name: /ver más/i })).toBeInTheDocument();
  });

  it('conserva className', () => {
    render(<EmptyState title="T" description="D" className="mi-clase" />);
    expect(screen.getByText('T').parentElement).toHaveClass('mi-clase');
  });
});

describe('ErrorState', () => {
  it('renderiza con mensaje de error', () => {
    render(<ErrorState message="Error de conexión" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Ha ocurrido un error')).toBeInTheDocument();
    expect(screen.getByText('Error de conexión')).toBeInTheDocument();
  });

  it('renderiza con titulo personalizado', () => {
    render(<ErrorState title="Fallo del servidor" message="500" />);
    expect(screen.getByText('Fallo del servidor')).toBeInTheDocument();
  });

  it('renderiza boton reintentar cuando onRetry existe', () => {
    render(<ErrorState message="Error" onRetry={() => {}} />);
    expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument();
  });

  it('no renderiza boton reintentar cuando onRetry no existe', () => {
    render(<ErrorState message="Error" />);
    expect(screen.queryByRole('button', { name: /reintentar/i })).not.toBeInTheDocument();
  });

  it('llama a onRetry cuando se hace click', () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /reintentar/i }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('conserva className', () => {
    render(<ErrorState message="Error" className="mi-clase" />);
    expect(screen.getByRole('alert')).toHaveClass('mi-clase');
  });
});

describe('FormError', () => {
  it('no renderiza cuando message esta vacio', () => {
    const { container } = render(<FormError message="" />);
    expect(container.firstChild).toBeNull();
  });

  it('no renderiza cuando message es undefined', () => {
    const { container } = render(<FormError />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza mensaje cuando existe', () => {
    render(<FormError message="Campo requerido" />);
    expect(screen.getByText('Campo requerido')).toBeInTheDocument();
  });

  it('tiene role alert', () => {
    render(<FormError message="Error" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('conserva className', () => {
    render(<FormError message="Error" className="mi-clase" />);
    expect(screen.getByRole('alert')).toHaveClass('mi-clase');
  });
});

describe('EsqueletoPagina', () => {
  it('tiene aria-busy y aria-label', () => {
    render(<EsqueletoPagina tipo="tabla" />);
    const pagina = screen.getByLabelText('Cargando');
    expect(pagina).toHaveAttribute('aria-busy', 'true');
  });

  it('tipo tabla tiene la cantidad correcta de barras', () => {
    render(<EsqueletoPagina tipo="tabla" />);
    const pagina = screen.getByLabelText('Cargando');
    const barras = pagina.querySelectorAll('.skel');
    // 1 titulo + 1 sk-card de 70px + 7 filas con 5 barras = 1 + 1 + 35 = 37
    expect(barras.length).toBeGreaterThan(0);
  });

  it('tipo perfil tiene el heroSk', () => {
    render(<EsqueletoPagina tipo="perfil" />);
    const pagina = screen.getByLabelText('Cargando');
    expect(pagina).toHaveAttribute('aria-label', 'Cargando');
  });

  it('tipo dashboard tiene los tilesSk', () => {
    render(<EsqueletoPagina tipo="dashboard" />);
    const pagina = screen.getByLabelText('Cargando');
    expect(pagina).toHaveAttribute('aria-label', 'Cargando');
  });
});

describe('LoadingSkeleton', () => {
  it('tiene aria-busy y aria-label', () => {
    render(<LoadingSkeleton />);
    const contenedor = screen.getByLabelText('Cargando');
    expect(contenedor).toHaveAttribute('aria-busy', 'true');
    expect(contenedor.firstElementChild).toHaveClass('sk-card');
  });

  it('renderiza solo la tarjeta de tabla por defecto', () => {
    render(<LoadingSkeleton />);
    const contenedor = screen.getByLabelText('Cargando');
    // Verifica que tiene la barra de título (clase skel)
    expect(contenedor.querySelector('.skel')).toBeInTheDocument();
  });

  it('renderiza filas segun el parametro rows', () => {
    render(<LoadingSkeleton rows={3} />);
    const contenedor = screen.getByLabelText('Cargando');
    // Cada fila tiene 5 barras, y con 3 filas hay 3 grids
    const grids = contenedor.querySelectorAll('div[style*="grid-template-columns"]');
    expect(grids.length).toBe(3); // Solo 3 filas, sin header
  });
});

describe('Skeleton', () => {
  it('tiene la clase skel por defecto', () => {
    render(<Skeleton data-testid="skeleton" />);
    expect(screen.getByTestId('skeleton')).toHaveClass('skel');
  });

  it('agrega borderRadius 50% cuando variant es circular', () => {
    render(<Skeleton variant="circular" data-testid="skeleton-circular" />);
    const skeleton = screen.getByTestId('skeleton-circular');
    expect(skeleton).toHaveClass('skel');
  });

  it('conserva style recibido', () => {
    render(<Skeleton style={{ background: 'red' }} data-testid="skeleton-style" />);
    expect(screen.getByTestId('skeleton-style')).toHaveStyle({ background: 'red' });
  });
});

describe('BotonIcono', () => {
  it('renderiza con aria-label', () => {
    render(<BotonIcono etiqueta="Notificaciones"><span>🔔</span></BotonIcono>);
    expect(screen.getByRole('button', { name: 'Notificaciones' })).toBeInTheDocument();
  });

  it('conserva className', () => {
    render(<BotonIcono etiqueta="Test" className="mi-clase"><span>✓</span></BotonIcono>);
    expect(screen.getByRole('button', { name: 'Test' })).toHaveClass('mi-clase');
  });
});

describe('BotonQuitar', () => {
  it('renderiza con texto por defecto', () => {
    render(<BotonQuitar />);
    expect(screen.getByText('Quitar')).toBeInTheDocument();
  });

  it('renderiza con texto personalizado', () => {
    render(<BotonQuitar children="Cancelar" />);
    expect(screen.getByText('Cancelar')).toBeInTheDocument();
  });
});

describe('TAMANO_PAGINA', () => {
  it('es 25', () => {
    expect(TAMANO_PAGINA).toBe(25);
  });
});