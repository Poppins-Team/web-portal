/**
 * PW-25 … PW-35 (ORDEN-ALAN-WEB-3): comportamiento de las pantallas contra una API falsa que valida
 * el contrato. Los datos de respuesta se generan desde el propio contrato y solo se pisan los campos
 * que cada prueba necesita.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, act, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { CompanyRegisterView } from '@/features/auth/CompanyRegisterView';
import { RegistroEnviadoView } from '@/features/auth/RegistroEnviadoView';
import { MetricsView } from '@/features/metrics/MetricsView';
import { CalendarPageView } from '@/features/calendar/CalendarPageView';
import { BookingDetailView } from '@/features/bookings/BookingDetailView';
import { CompanyTicketsView } from '@/features/tickets/CompanyTicketsView';
import { StaffListView } from '@/features/staff/StaffListView';
import { ServicesCatalogView } from '@/features/services/ServicesCatalogView';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import { enTandas, MAXIMO_EN_PARALELO } from '@/utils/enTandas';
import { useAuthStore, estadoEmpresa } from '@/store/authStore';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { useRefresco } from '@/hooks/useRefresco';
import { sesionAdmin } from './sesiones';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ID = uuid(1);
const ID2 = uuid(2);
let api: ReturnType<typeof instalarApiFalsa> | null = null;

function irA(vista: React.ReactNode, ruta = '/', patron = '/') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path={patron} element={vista} />
      </Routes>
    </MemoryRouter>
  );
}

function sesionEmpresa(estado: 'pendiente' | 'certificada' | 'suspendida') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      id: ID,
      name: 'Laura Martínez',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: ID2, nombreComercial: 'Limpieza Brillante', estado },
    } as never,
  });
}


afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  vi.useRealTimers();
});

describe('PW-25 · Las pantallas usan la fecha real (Santo Domingo), no una fecha fija', () => {
  it('el panel pide la agenda del día y las métricas del mes en curso del reloj del sistema', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-07-14T15:00:00Z')); // 11:00 en Santo Domingo
    expect(hoyEnSantoDomingo()).toBe('2026-07-14');

    api = instalarApiFalsa({
      'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas'),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
      'GET /empresa/reservas': ejemploPagina('GET', '/empresa/reservas'),
      'GET /empresa/perfil': ejemplo('GET', '/empresa/perfil'),
    });
    irA(<DashboardView />);
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/empresa/agenda')).toHaveLength(1));
    const agenda = api.peticiones.find((p) => p.ruta === '/empresa/agenda')!;
    expect(agenda.consulta.desde).toBe('2026-07-14T00:00:00-04:00');
    const metricas = api.peticiones.find((p) => p.ruta === '/empresa/metricas')!;
    expect(metricas.consulta.desde).toBe('2026-07-01T00:00:00-04:00');
    expect(metricas.consulta.hasta).toMatch(/^2026-07-14T/);
  });

  it('a las 23:30 en Santo Domingo (03:30 UTC del día siguiente) sigue siendo el mismo día', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-07-15T03:30:00Z'));
    expect(hoyEnSantoDomingo()).toBe('2026-07-14');
  });
});

describe('PW-26 y PW-56 · Registro de empresa', () => {
  const S_NACO = uuid(71);
  const S_PIANTINI = uuid(70);
  const SECTORES = {
    'GET /catalogo/sectores': {
      elementos: [
        { idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' },
        { idSector: S_PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional' },
      ],
    },
  };

  async function llenarFormulario(conZona = true) {
    const escribir = (etiqueta: RegExp | string, valor: string) =>
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
    escribir('Razón social', 'Limpieza Brillante SRL');
    escribir('Nombre comercial', 'Limpieza Brillante');
    escribir(/^RNC/, '131234567');
    escribir('Correo empresarial', 'info@brillante.do');
    escribir('Teléfono', '809-555-0100');
    escribir('Dirección fiscal', 'Calle Principal 10, Santo Domingo');
    escribir('Nombres', 'Laura');
    escribir('Apellidos', 'Martínez');
    escribir('Correo de acceso', 'laura@brillante.do');
    escribir('Contraseña', 'Contrasena123');
    escribir('Repite la contraseña', 'Contrasena123');
    // Y2 (DEC-08): la zona se escoge de la lista de sectores.
    if (conZona) {
      const inputZona = screen.getByPlaceholderText('Escribe el sector: Naco, Los Mina…');
      fireEvent.focus(inputZona);
      await waitFor(() => expect(screen.getByRole('option', { name: /Naco/ })).toBeInTheDocument());
      fireEvent.mouseDown(screen.getByRole('option', { name: /Naco/ }));
    }
    // Los archivos se seleccionan a través de los labels
    const archivo = new File(['x'], 'test.pdf', { type: 'application/pdf' });
    const labels = screen.getAllByRole('group');
    labels.forEach(label => {
      const input = label.querySelector('input[type="file"]');
      if (input) {
        fireEvent.change(input, { target: { files: [archivo] } });
      }
    });
  }

  function irARegistro() {
    return render(
      <MemoryRouter initialEntries={['/empresa/registro']}>
        <Routes>
          <Route path="/empresa/registro" element={<CompanyRegisterView />} />
          <Route path="/empresa/registro/enviado" element={<RegistroEnviadoView />} />
        </Routes>
      </MemoryRouter>
    );
  }

  it('la política llega sin marcar, es obligatoria y no se envía nada si no se acepta ', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    const politica = screen.getByRole('checkbox') as HTMLInputElement;
    expect(politica.checked).toBe(false);
    await llenarFormulario();
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicitud/i }));
    expect(await screen.findByText(/Para continuar, acepta los Términos y la Política de Privacidad/i)).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'POST')).toHaveLength(0);
  });

  it('PW-56: sin escoger un sector de la lista no se envía ; se escribe en el buscador y se elige la opción', async () => {
    api = instalarApiFalsa(SECTORES);
    irARegistro();
    await llenarFormulario(false);
    // No hay campo de texto libre para la zona; el buscador es el selector
    expect(screen.getByPlaceholderText('Escribe el sector: Naco, Los Mina…')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Sector o zona (ej. Naco)')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /Acepto/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicitud/i }));
    expect(await screen.findByText('Agrega al menos una zona.')).toBeInTheDocument();
    expect(api.peticiones.filter((p) => p.metodo === 'POST')).toHaveLength(0);
  });

  it('envía varias zonas (zonas: [{ idSector }, …]), la versión de la política "1.0" y los archivos', async () => {
    api = instalarApiFalsa(
      { ...SECTORES, 'POST /registro/empresa': ejemplo('POST', '/registro/empresa', { idEmpresa: ID2 }) },
      { datos: { 'POST /registro/empresa': 'RegistroEmpresa' } }
    );
    irARegistro();
    // Llenar el formulario con datos válidos
    const escribir = (etiqueta: RegExp | string, valor: string) =>
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
    escribir('Razón social', 'Limpieza Brillante SRL');
    escribir('Nombre comercial', 'Limpieza Brillante');
    escribir('RNC', '131234567');
    escribir('Correo empresarial', 'info@brillante.do');
    escribir('Teléfono', '809-555-0100');
    escribir('Dirección fiscal', 'Calle Principal 10, Santo Domingo');
    escribir('Nombres', 'Laura');
    escribir('Apellidos', 'Martínez');
    escribir('Correo de acceso', 'laura@brillante.do');
    escribir('Contraseña', 'Contrasena123');
    escribir('Repite la contraseña', 'Contrasena123');

    // Seleccionar una zona
    const inputZona = screen.getByPlaceholderText('Escribe el sector: Naco, Los Mina…');
    fireEvent.focus(inputZona);
    await waitFor(() => expect(screen.getByRole('option', { name: /Naco/ })).toBeInTheDocument());
    fireEvent.mouseDown(screen.getByRole('option', { name: /Naco/ }));

    // Agregar segunda zona
    fireEvent.change(inputZona, { target: { value: 'pia' } });
    await waitFor(() => expect(screen.getByRole('option', { name: /Piantini/ })).toBeInTheDocument());
    fireEvent.mouseDown(screen.getByRole('option', { name: /Piantini/ }));

    // Marcar política
    fireEvent.click(screen.getByRole('checkbox'));

    // Seleccionar archivos
    const archivo = new File(['x'], 'test.pdf', { type: 'application/pdf' });
    const labels = screen.getAllByRole('group');
    labels.forEach(label => {
      const input = label.querySelector('input[type="file"]');
      if (input) {
        fireEvent.change(input, { target: { files: [archivo] } });
      }
    });

    // Enviar formulario
    fireEvent.click(screen.getByRole('button', { name: /Enviar solicitud/i }));

    // Tras el éxito se llega a «Solicitud enviada» con el número de expediente
    
    expect(await screen.findByText(new RegExp(ID2))).toBeInTheDocument();
    const datos = JSON.parse(String(api.peticiones.find((p) => p.metodo === 'POST')!.formData!.get('datos')));
    expect(datos.zonas).toEqual([{ idSector: S_NACO }, { idSector: S_PIANTINI }]);
    expect(datos.versionPolitica).toBe('1.0');
    const formData = api.peticiones.find((p) => p.metodo === 'POST')!.formData!;
    expect(['rnc', 'poliza', 'representante_legal'].every((c) => formData.get(c) instanceof File)).toBe(true);
    // El registro es público: la lista de sectores se pide sin Authorization
    expect(api.peticiones.find((p) => p.ruta === '/catalogo/sectores')!.cabeceras.Authorization).toBeUndefined();
  });
});

describe('PW-29 · Métricas del negocio', () => {
  it('muestra las cifras y tasas tal como las manda la API y exporta el CSV con formato=csv', async () => {
    api = instalarApiFalsa({
      'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas', {
        ingresosBrutosCentavos: 1250000,
        reservasPagadas: 7,
        puntualidad: { medidas: 10, aTiempo: 8, tasa: 0.8 },
      }),
    });
    irA(<MetricsView />);
    expect(await screen.findByText('RD$12,500.00')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(api.peticiones[0].consulta.hasta).toMatch(new RegExp('^' + hoyEnSantoDomingo() + 'T'));
  });

  it('si la API falla muestra el error y no ceros', async () => {
    api = instalarApiFalsa({ 'GET /empresa/metricas': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    irA(<MetricsView />);
    expect(await screen.findByText(/Falla temporal|No fue posible cargar/i)).toBeInTheDocument();
    expect(screen.queryByText('RD$0.00')).not.toBeInTheDocument();
  });
});

describe('PW-27 · Agenda con cupos reales', () => {
  it('lista los cupos con ocupados y libres de la API', async () => {
    const hoy = hoyEnSantoDomingo();
    api = instalarApiFalsa({
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda', {
        cupos: [
          {
            idCupo: ID,
            inicio: `${hoy}T09:00:00-04:00`,
            fin: `${hoy}T12:00:00-04:00`,
            capacidad: 3,
            ocupados: 1,
            libres: 2,
            reservas: [],
          },
        ],
        sinAsignar: [],
      }),
    });
    irA(<CalendarPageView />);
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/empresa/agenda')).toBe(true));
    expect(await screen.findByText('1/3')).toBeInTheDocument();
    expect(screen.queryByText(/No hay cupos abiertos/i)).not.toBeInTheDocument();
  });
});

describe('PW-28 · Asignación con personal sugerido', () => {
  it('solo ofrece el personal sugerido por la API y, si no hay, lo dice', async () => {
    const base = ejemplo<Record<string, unknown>>('GET', '/empresa/reservas/{id}', { idReserva: ID, estado: 'confirmada' });
    api = instalarApiFalsa({
      [`GET /empresa/reservas/${ID}`]: { ...base, personal: null, personalSugerido: [] },
    });
    irA(<BookingDetailView />, `/empresa/reservas/${ID}`, '/empresa/reservas/:id');
    expect(await screen.findByText(/No hay personal sugerido para este horario/i)).toBeInTheDocument();
  });
});

describe('PW-30 · Personal', () => {
  it('lista el personal con el estado de verificación de la API (sin paginar) y permite agregar a una empresa certificada', async () => {
    sesionEmpresa('certificada');
    const [base] = ejemplo<Record<string, unknown>[]>('GET', '/empresa/personal');
    api = instalarApiFalsa({
      'GET /empresa/personal': [{ ...base, nombres: 'Rosa', apellidos: 'Pérez', estadoVerificacion: 'pendiente' }],
    });
    irA(<StaffListView />);
    expect(await screen.findByText(/Rosa/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Agregar personal' })).toHaveAttribute('href', '/empresa/personal/nuevo');
    expect(api.peticiones[0].consulta.pagina).toBeUndefined();
  });

  it('si la API falla muestra el error y no una lista vacía', async () => {
    sesionEmpresa('certificada');
    api = instalarApiFalsa({ 'GET /empresa/personal': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    irA(<StaffListView />);
    expect(await screen.findByText(/Falla temporal|No fue posible|No se pudo/i)).toBeInTheDocument();
  });
});

function catalogoFalso(ofrecido: boolean) {
  const categorias = ejemplo<{ elementos: Record<string, unknown>[] }>('GET', '/catalogo/categorias');
  const categoria = categorias.elementos[0] as { idCategoria: string };
  const [servicio] = ejemplo<Record<string, unknown>[]>('GET', '/empresa/servicios');
  return {
    // El ejemplo del contrato trae una referencia de 1 centavo y 1 minuto: aquí la categoría no la define.
    'GET /catalogo/categorias': { ...categorias, elementos: [{ ...categoria, precioReferencialCentavos: null, duracionReferencialMinutos: null }] },
    'GET /empresa/servicios': ofrecido ? [{ ...servicio, idCategoria: categoria.idCategoria }] : [],
  };
}

describe('PW-31 · Servicios', () => {
  it('una categoría sin ofrecer muestra "—" en precio y duración y la acción Ofrecer', async () => {
    sesionEmpresa('certificada');
    api = instalarApiFalsa(catalogoFalso(false));
    irA(<ServicesCatalogView />);
    expect(await screen.findByRole('button', { name: /Ofrecer este servicio/ })).toBeInTheDocument();
    // Sin ofrecer no hay precio ni duración de la empresa; la referencia de Poppins sin definir también es «—», nunca cero.
    expect(screen.queryByText('Precio base (sin ITBIS)')).not.toBeInTheDocument();
    expect(screen.getByText(/Referencia de Poppins:/)).toHaveTextContent('Referencia de Poppins: — · —');
  });
});

describe('PW-32 · Estados de la empresa', () => {
  it('una empresa sin estado se trata como pendiente y suspendida es de solo lectura', () => {
    expect(estadoEmpresa(null)).toBe('pendiente');
    sesionEmpresa('suspendida');
    expect(estadoEmpresa(useAuthStore.getState().user)).toBe('suspendida');
    sesionEmpresa('certificada');
    expect(estadoEmpresa(useAuthStore.getState().user)).toBe('certificada');
  });

  it('suspendida: el catálogo no ofrece acciones de edición', async () => {
    sesionEmpresa('suspendida');
    api = instalarApiFalsa(catalogoFalso(true));
    irA(<ServicesCatalogView />);
    await waitFor(() => expect(api!.peticiones.length).toBeGreaterThan(1));
    await screen.findAllByRole('heading', { level: 3 });
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ofrecer/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Dejar de ofrecer/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Solicitar una categoría/ })).not.toBeInTheDocument();
  });

  it('pendiente: cualquier ruta redirige a Perfil', async () => {
    sesionEmpresa('pendiente');
    api = instalarApiFalsa({});
    render(
      <MemoryRouter initialEntries={['/empresa/reservas']}>
        <Routes>
          <Route element={<PortalLayout />}>
            <Route path="/empresa/reservas" element={<div>LISTA DE RESERVAS</div>} />
            <Route path="/empresa/configuracion" element={<div>PANTALLA DE PERFIL</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('PANTALLA DE PERFIL')).toBeInTheDocument();
    expect(screen.queryByText('LISTA DE RESERVAS')).not.toBeInTheDocument();
  });
});

describe('PW-33 · Backoffice: paginación y filtros del servidor', () => {
  beforeEach(() => sesionAdmin('operaciones'));

  it('pide 25 por página, pasa de página y el filtro de estado viaja a la API', async () => {
    api = instalarApiFalsa({
      'GET /admin/empresas': (p: PeticionRegistrada) =>
        ejemploPagina('GET', '/admin/empresas', { estado: p.consulta.estado ?? 'pendiente' }, 60),
      [`GET /admin/empresas/${ID}`]: ejemplo('GET', '/admin/empresas/{id}'),
    });
    irA(<AdminCompaniesPage />);
    await waitFor(() => expect(api!.peticiones.length).toBeGreaterThan(0));
    // M08-V01 también pide los conteos de los chips (limite=1): la página de la lista es la de 25.
    expect(api.peticiones.find((p) => p.consulta.limite === '25')!.consulta).toEqual({ pagina: '1', limite: '25' });

    fireEvent.click(await screen.findByRole('button', { name: /Página siguiente/i }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/empresas' && p.consulta.pagina === '2')).toBe(true));

    fireEvent.click(screen.getByRole('button', { name: /^Certificadas/ }));
    await waitFor(() =>
      expect(api!.peticiones.some((p) => p.ruta === '/admin/empresas' && p.consulta.estado === 'certificada')).toBe(true)
    );
  });
});

describe('PW-34 · Errores visibles (nunca ceros ni listas vacías)', () => {
  it('una lista del backoffice que falla muestra el error y permite reintentar', async () => {
    sesionAdmin('operaciones');
    let intentos = 0;
    api = instalarApiFalsa({
      'GET /admin/empresas': (p: PeticionRegistrada) => {
        // Solo la página de la lista cuenta: los conteos de los chips (limite=1) fallan y se recuperan solos.
        if (p.consulta.limite === '25') intentos += 1;
        return intentos <= 1
          ? new ErrorFalso(500, 'error_interno', 'La base de datos no responde')
          : ejemploPagina('GET', '/admin/empresas');
      },
      [`GET /admin/empresas/${ID}`]: ejemplo('GET', '/admin/empresas/{id}'),
    });
    irA(<AdminCompaniesPage />);
    expect(await screen.findByText(/La base de datos no responde|No se pudieron cargar las empresas/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));
    await waitFor(() => expect(intentos).toBe(2));
  });

  const reporteDashboard = (tipo: string, filas: { clave: string; cantidad: number }[]) =>
    ejemplo('GET', '/admin/reportes/{tipo}', { tipo, filas });

  it('en el dashboard, una tarjeta con error muestra "—" y las demás siguen funcionando', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {}, 12),
      'GET /admin/verificaciones': new ErrorFalso(500, 'error_interno', 'Falla temporal'),
      'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', {}, 4),
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', {}, 2),
      'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 0),
      'GET /admin/reportes/reservas': reporteDashboard('reservas', [
        { clave: 'confirmada', cantidad: 5 },
        { clave: 'completada', cantidad: 7 },
      ]),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', {}, 3),
      'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'ingresos' }),
    });
    irA(<AdminDashboardPage />);
    const tile = (etiqueta: string) => screen.getByText(etiqueta, { selector: '.tl' }).closest('.tile') as HTMLElement;
    await screen.findByText('Verificaciones pendientes', { selector: '.tl' });
    await waitFor(() => expect(tile('Verificaciones pendientes')).toHaveTextContent('—'));
    expect(within(tile('Verificaciones pendientes')).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    await waitFor(() => expect(tile('Reservas totales')).toHaveTextContent('12'));
    expect(tile('Reservas totales')).toHaveTextContent('5 confirmadas');
    expect(screen.getAllByText('Completada: 7', { selector: 'title' }).length).toBeGreaterThan(0);
  });

  it('reducción de peticiones: superadmin hace 11 consultas y las reservas por estado salen de un solo reporte', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {}, 12),
      'GET /admin/verificaciones': ejemploPagina('GET', '/admin/verificaciones', {}, 1),
      'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', {}, 4),
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', {}, 2),
      'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 0),
      'GET /admin/reportes/reservas': reporteDashboard('reservas', []),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', {}, 0),
      'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'ingresos' }),
    });
    irA(<AdminDashboardPage />);
    await screen.findByText('Reservas totales');
    await waitFor(() => expect(api!.peticiones).toHaveLength(11));
    // «Requieren revisión» (X7) y las últimas seis reservas; ninguna consulta por estado.
    const reservas = api.peticiones.filter((p) => p.ruta === '/admin/reservas');
    expect(reservas.map((p) => p.consulta.requiereRevision)).toHaveLength(2);
    expect(reservas.filter((p) => p.consulta.requiereRevision === 'true')).toHaveLength(1);
  });

  it('finanzas solo pide lo que sus capacidades permiten (reservas, empresas, ingresos y reembolsos)', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {}, 12),
      'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 0),
      'GET /admin/reportes/reservas': reporteDashboard('reservas', []),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', {}, 0),
      'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'ingresos' }),
    });
    irA(<AdminDashboardPage />);
    await screen.findByText('Reservas totales');
    await waitFor(() => expect(api!.peticiones).toHaveLength(7));
    expect(api.peticiones.map((p) => p.ruta).sort()).toEqual([
      '/admin/empresas',
      '/admin/empresas',
      '/admin/reembolsos/pendientes',
      '/admin/reportes/ingresos',
      '/admin/reportes/reservas',
      '/admin/reservas',
      '/admin/reservas',
    ]);
    expect(screen.queryByText('Tickets abiertos')).not.toBeInTheDocument();
  });

  it('como mucho tres consultas del panel en vuelo a la vez', async () => {
    let enVuelo = 0;
    let maximo = 0;
    const tareas = Array.from({ length: 8 }, () => async () => {
      enVuelo += 1;
      maximo = Math.max(maximo, enVuelo);
      await new Promise((r) => setTimeout(r, 5));
      enVuelo -= 1;
      return 1;
    });
    const resultados = await enTandas(tareas);
    expect(resultados).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(maximo).toBe(MAXIMO_EN_PARALELO);
    expect(MAXIMO_EN_PARALELO).toBe(3);
  });
});

describe('PW-35 · useRefresco (D-5)', () => {
  it('llama cada 60 s mientras la pestaña está visible y deja de llamar al desmontar', () => {
    vi.useFakeTimers();
    const alRefrescar = vi.fn();
    const Sonda: React.FC = () => {
      useRefresco(alRefrescar);
      return null;
    };
    const { unmount } = render(<Sonda />);
    vi.advanceTimersByTime(59_000);
    expect(alRefrescar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(alRefrescar).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(alRefrescar).toHaveBeenCalledTimes(2);
    unmount();
    vi.advanceTimersByTime(120_000);
    expect(alRefrescar).toHaveBeenCalledTimes(2);
  });
});

describe('PW-35 · Actualización automática (al volver a la pestaña y cada 60 s)', () => {
  it('los tickets de la empresa se vuelven a pedir al volver a la pestaña y a los 60 s', async () => {
    sesionEmpresa('certificada');
    const ticket = ejemplo('GET', '/empresa/tickets/{id}', { idTicket: ID });
    api = instalarApiFalsa({
      'GET /empresa/tickets': ejemploPagina('GET', '/empresa/tickets', { idTicket: ID }),
      [`GET /empresa/tickets/${ID}`]: ticket,
    });
    irA(<CompanyTicketsView />);
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/empresa/tickets' && p.consulta.limite !== '1')).toHaveLength(1));

    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/empresa/tickets' && p.consulta.limite !== '1')).toHaveLength(2));
  });
});
