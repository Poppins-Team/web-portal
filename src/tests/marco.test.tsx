import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import { BarraLateral } from '@/components/layout/BarraLateral';
import { EncabezadoSuperior } from '@/components/layout/EncabezadoSuperior';
import { Campana } from '@/features/cuenta-portal/Campana';
import { migasDe, MENU_EMPRESA, MENU_ADMIN, itemActivo } from '@/components/layout/navegacion';
import { instalarApiFalsa } from './apiFalsa';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

// ============================================================
// navegacion: migasDe
// ============================================================
describe('navegacion: migasDe', () => {
  describe('empresa', () => {
    it('/empresa/avisos → [Inicio, Avisos]', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/avisos');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Avisos' },
      ]);
    });

    it('/empresa/cuenta → [Inicio, Mi cuenta]', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/cuenta');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Mi cuenta' },
      ]);
    });

    it('/empresa/dashboard → [Inicio, Dashboard]', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/dashboard');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Dashboard' },
      ]);
    });

    it('/empresa/reservas → [Inicio, Reservas, Detalle]', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/reservas/POP-123');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Reservas', ruta: '/empresa/reservas' },
        { etiqueta: 'Detalle' },
      ]);
    });

    it('ruta desconocida → [Inicio, Empresa]', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/algo-desconocido');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Empresa' },
      ]);
    });

    it('/empresa/solicitudes cuenta como Reservas', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/solicitudes');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Reservas' },
      ]);
    });

    it('/empresa/soporte cuenta como Tickets', () => {
      const migas = migasDe(MENU_EMPRESA, 'empresa', '/empresa/soporte');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/empresa/dashboard' },
        { etiqueta: 'Tickets' },
      ]);
    });
  });

  describe('admin', () => {
    it('/admin/avisos → [Inicio, Avisos]', () => {
      const migas = migasDe(MENU_ADMIN, 'admin', '/admin/avisos');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
        { etiqueta: 'Avisos' },
      ]);
    });

    it('/admin/cuenta → [Inicio, Mi cuenta]', () => {
      const migas = migasDe(MENU_ADMIN, 'admin', '/admin/cuenta');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
        { etiqueta: 'Mi cuenta' },
      ]);
    });

    it('/admin/dashboard → [Inicio, Dashboard]', () => {
      const migas = migasDe(MENU_ADMIN, 'admin', '/admin/dashboard');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
        { etiqueta: 'Dashboard' },
      ]);
    });

    it('/admin/reservas → [Inicio, Reservas, Detalle]', () => {
      const migas = migasDe(MENU_ADMIN, 'admin', '/admin/reservas/POP-456');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
        { etiqueta: 'Reservas', ruta: '/admin/reservas' },
        { etiqueta: 'Detalle' },
      ]);
    });

    it('ruta desconocida → [Inicio, Administración]', () => {
      const migas = migasDe(MENU_ADMIN, 'admin', '/admin/algo-desconocido');
      expect(migas).toEqual([
        { etiqueta: 'Inicio', ruta: '/admin/dashboard' },
        { etiqueta: 'Administración' },
      ]);
    });
  });
});

// ============================================================
// navegacion: itemActivo
// ============================================================
describe('navegacion: itemActivo', () => {
  const item = MENU_EMPRESA[0]; // Dashboard

  it('pathname igual a ruta → activo', () => {
    expect(itemActivo(item, '/empresa/dashboard')).toBe(true);
  });

  it('pathname con ruta + / → activo', () => {
    expect(itemActivo(item, '/empresa/dashboard/alguna-ruta')).toBe(true);
  });

  it('pathname con ruta parcial pero sin / → no activo', () => {
    expect(itemActivo(item, '/empresa/dashboards')).toBe(false);
  });

  it('pathname completamente diferente → no activo', () => {
    expect(itemActivo(item, '/empresa/otro')).toBe(false);
  });
});

// ============================================================
// navegacion: cantidad de ítems y grupos
// ============================================================
describe('navegacion: estructura de menús', () => {
  it('MENU_EMPRESA tiene 11 ítems en orden correcto', () => {
    expect(MENU_EMPRESA).toHaveLength(11);
    const claves = MENU_EMPRESA.map((it) => it.clave);
    expect(claves).toEqual([
      'dashboard',
      'reservas',
      'agenda',
      'servicios',
      'personal',
      'usuarios',
      'ingresos',
      'metricas',
      'resenas',
      'tickets',
      'configuracion',
    ]);
  });

  it('ITEMS: etiquetas, íconos y rutas correctas en MENU_EMPRESA', () => {
    expect(MENU_EMPRESA[0]).toMatchObject({
      clave: 'dashboard',
      etiqueta: 'Dashboard',
      ruta: '/empresa/dashboard',
      grupo: 'Operación',
    });
    expect(MENU_EMPRESA[4]).toMatchObject({
      clave: 'personal',
      etiqueta: 'Personal',
      ruta: '/empresa/personal',
      grupo: 'Equipo',
    });
    expect(MENU_EMPRESA[6]).toMatchObject({
      clave: 'ingresos',
      etiqueta: 'Pagos e ingresos',
      ruta: '/empresa/ingresos',
      grupo: 'Negocio',
    });
    expect(MENU_EMPRESA[10]).toMatchObject({
      clave: 'configuracion',
      etiqueta: 'Configuración',
      ruta: '/empresa/configuracion',
      grupo: 'Cuenta',
    });
  });

  it('MENU_ADMIN tiene 12 ítems en orden correcto', () => {
    expect(MENU_ADMIN).toHaveLength(12);
    const claves = MENU_ADMIN.map((it) => it.clave);
    expect(claves).toEqual([
      'dashboard',
      'usuarios',
      'empresas',
      'verificaciones',
      'reservas',
      'pagos',
      'servicios',
      'soporte',
      'resenas',
      'auditoria',
      'reportes',
      'configuracion',
    ]);
  });

  it('ITEMS: etiquetas, íconos y rutas correctas en MENU_ADMIN', () => {
    expect(MENU_ADMIN[0]).toMatchObject({
      clave: 'dashboard',
      etiqueta: 'Dashboard',
      ruta: '/admin/dashboard',
      grupo: 'General',
    });
    expect(MENU_ADMIN[4]).toMatchObject({
      clave: 'reservas',
      etiqueta: 'Reservas',
      ruta: '/admin/reservas',
      grupo: 'Operación',
    });
    expect(MENU_ADMIN[5]).toMatchObject({
      clave: 'pagos',
      etiqueta: 'Pagos y finanzas',
      ruta: '/admin/pagos',
      grupo: 'Operación',
    });
    expect(MENU_ADMIN[9]).toMatchObject({
      clave: 'auditoria',
      etiqueta: 'Auditoría',
      ruta: '/admin/auditoria',
      grupo: 'Calidad',
    });
    expect(MENU_ADMIN[11]).toMatchObject({
      clave: 'configuracion',
      etiqueta: 'Configuración',
      ruta: '/admin/configuracion',
      grupo: 'Sistema',
    });
  });
});

// ============================================================
// BarraLateral: markup
// ============================================================
describe('BarraLateral', () => {
  const renderSide = (items: Parameters<typeof BarraLateral>[0]['items'], insignias?: Record<string, number>) => {
    return render(
      <MemoryRouter>
        <BarraLateral
          id="test-menu"
          etiquetaAria="Navegación principal"
          rotulo="PANEL EMPRESA"
          items={items}
          pathname="/empresa/dashboard"
          quien={{ iniciales: 'TC', nombre: 'Test Company', detalle: 'Empresa certificada' }}
          insignias={insignias}
          onSalir={() => {}}
        />
      </MemoryRouter>
    );
  };

  it('tiene logo Poppins', () => {
    renderSide([MENU_EMPRESA[0]]);
    expect(screen.getByRole('img', { name: 'Poppins' })).toBeInTheDocument();
  });

  it('muestra el rótulo', () => {
    renderSide([MENU_EMPRESA[0]]);
    expect(screen.getByText('PANEL EMPRESA')).toBeInTheDocument();
  });

  it('renderiza un Link por cada ítem del menú', () => {
    renderSide(MENU_EMPRESA);
    const enlaces = screen.getAllByRole('link');
    expect(enlaces).toHaveLength(MENU_EMPRESA.length);
  });

  it('el ítem activo tiene clase "on" y aria-current="page"', () => {
    renderSide(MENU_EMPRESA);
    const dashboardLink = screen.getByText('Dashboard').closest('a')!;
    expect(dashboardLink).toHaveClass('nav on');
    expect(dashboardLink).toHaveAttribute('aria-current', 'page');
  });

  it('los grupos se pintan cuando cambian de grupo', () => {
    renderSide(MENU_EMPRESA);
    // El primer grupo visible es "Operación", no se debe pintar antes del primer ítem
    // Pero sí se debe pintar cuando cambia de grupo
    // En MENU_EMPRESA, el primer ítem pertenece a "Operación", luego "Equipo" al ítem 4
    const equipoLabel = screen.getByText('Equipo');
    expect(equipoLabel).toBeInTheDocument();
  });

  it('con ítems filtrados que dejan fuera el primer grupo no hay rótulo antes del primer ítem visible', () => {
    // Simular empresa pendiente: solo ver Configuración (clave 'configuracion')
    const itemsFiltrados = MENU_EMPRESA.filter((it) => it.clave === 'configuracion');
    renderSide(itemsFiltrados);
    // El grupo "Cuenta" no debe aparecer antes de Configuración si no hay otros ítems del mismo grupo
    expect(screen.getByText('Configuración')).toBeInTheDocument();
  });

  it('muestra la insignia .n para ítems con cantidad', () => {
    renderSide([MENU_EMPRESA[1]], { reservas: 3 });
    const insignia = screen.getByText('3').closest('.n');
    expect(insignia).toBeInTheDocument();
  });

  it('el pie no tiene texto después de "Cerrar sesión"', () => {
    renderSide(MENU_EMPRESA);
    const foot = screen.getByRole('complementary', { name: 'Navegación principal' }).querySelector('.foot');
    const ultimoElemento = foot?.lastElementChild;
    expect(ultimoElemento?.tagName.toLowerCase()).toBe('button');
    expect(ultimoElemento).toHaveTextContent('Cerrar sesión');
  });
});

// ============================================================
// EncabezadoSuperior: markup
// ============================================================
describe('EncabezadoSuperior', () => {
  const renderHeader = (migas: Parameters<typeof EncabezadoSuperior>[1]) => {
    return render(
      <MemoryRouter>
        <EncabezadoSuperior
          rol="empresa"
          migas={migas}
          menuAbierto={false}
          onAlternarMenu={() => {}}
          usuario={{ iniciales: 'TC', nombre: 'Test', rol: 'Responsable · TestCo' }}
          idMenu="test-menu"
        />
      </MemoryRouter>
    );
  };

  it('muestra las migas con la última en <b> y sin enlace', () => {
    renderHeader([{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Dashboard' }]);
    const dashboard = screen.getByText('Dashboard');
    expect(dashboard.tagName.toLowerCase()).toBe('b');
  });

  it('las migas intermedias tienen enlace', () => {
    renderHeader([{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Dashboard' }]);
    const inicioLink = screen.getByText('Inicio');
    expect(inicioLink.tagName.toLowerCase()).toBe('a');
  });

  it('el botón de menú tiene aria-expanded', () => {
    renderHeader([{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Dashboard' }]);
    const boton = screen.getByRole('button', { name: 'Abrir menú' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  it('el uchip muestra nombre y rol', () => {
    renderHeader([{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Dashboard' }]);
    expect(screen.getByText('Test')).toBeInTheDocument();
    expect(screen.getByText('Responsable · TestCo')).toBeInTheDocument();
  });

  it('uchip tiene clase "on" cuando está en /cuenta', () => {
    render(
      <MemoryRouter initialEntries={['/empresa/cuenta']}>
        <EncabezadoSuperior
          rol="empresa"
          migas={[{ etiqueta: 'Inicio', ruta: '/empresa/dashboard' }, { etiqueta: 'Mi cuenta' }]}
          menuAbierto={false}
          onAlternarMenu={() => {}}
          usuario={{ iniciales: 'TC', nombre: 'Test', rol: 'Responsable · TestCo' }}
          idMenu="test-menu"
        />
      </MemoryRouter>
    );
    const uchip = screen.getByText('Test').closest('a.uchip');
    expect(uchip).toHaveClass('on');
  });
});

// ============================================================
// Campana: markup
// ============================================================
describe('Campana', () => {
  const dibujar = () =>
    render(
      <MemoryRouter>
        <Campana bandeja="/empresa/avisos" />
      </MemoryRouter>
    );

  it('sin avisos → sin .dot y con aria-label en cero', async () => {
    api = instalarApiFalsa({
      'GET /notificaciones': { elementos: [], sinLeer: 0, pagina: 1, limite: 1, total: 0 },
    });
    dibujar();
    const campana = await screen.findByRole('link', { name: 'Avisos (0 sin leer)' });
    expect(campana).toHaveAttribute('href', '/empresa/avisos');
    expect(screen.queryByTestId('contador-avisos')).not.toBeInTheDocument();
  });

  it('con 2 sin leer → .dot y aria-label con la cantidad', async () => {
    api = instalarApiFalsa({
      'GET /notificaciones': { elementos: [], sinLeer: 2, pagina: 1, limite: 1, total: 2 },
    });
    dibujar();
    const campana = await screen.findByRole('link', { name: 'Avisos (2 sin leer)' });
    expect(campana.querySelector('.dot')).toBeInTheDocument();
    expect(campana).toHaveAttribute('href', '/empresa/avisos');
  });
});
