/**
 * M11 · Métricas (empresa) y Reportes (administrador): V01 a V05 y acciones A01/A02. Cada petición pasa por `validarContrato`;
 * las cifras salen tal cual de la API falsa (el portal no recalcula) y el CSV se pide con `formato=csv`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminReportsPage } from '@/features/admin/pages/AdminReportsPage';
import { MetricsView } from '@/features/metrics/MetricsView';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, ErrorFalso, TextoFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  vi.restoreAllMocks();
  useUIStore.setState({ toasts: [] });
});

function Ubicacion() {
  const { pathname, search } = useLocation();
  return <div data-testid="ubicacion">{pathname + search}</div>;
}
const ubicacion = () => screen.getByTestId('ubicacion').textContent;
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

function montar(ruta: string, pagina: React.ReactElement, path: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path={path} element={pagina} />
      </Routes>
      <Ubicacion />
    </MemoryRouter>
  );
}
const montarAdmin = (ruta = '/admin/reportes') => montar(ruta, <AdminReportsPage />, '/admin/reportes');
const montarEmpresa = (ruta = '/empresa/metricas') => montar(ruta, <MetricsView />, '/empresa/metricas');

const fila = (clave: string, pagos: number, bruto: number, comision: number) => ({
  clave,
  pagos,
  brutoCentavos: bruto,
  reembolsadoCentavos: 0,
  comisionCentavos: comision,
  netoCentavos: bruto - comision,
});

function reporte(tipo: string, sobre: Record<string, unknown> = {}) {
  return ejemplo('GET', '/admin/reportes/{tipo}', {
    tipo,
    desde: '2026-12-01',
    hasta: '2026-12-14',
    porCategoria: [],
    porMetodoPago: [],
    filas: [],
    tendencia: [],
    ...sobre,
  });
}

const INGRESOS = reporte('ingresos', {
  totales: { pagos: 18, brutoCentavos: 6960000, reembolsadoCentavos: 0, comisionCentavos: 1028400, netoCentavos: 5931600 },
  porCategoria: [
    fila('Limpieza Profunda', 11, 5055000, 758250),
    fila('Limpieza Express', 5, 1145000, 171750),
  ],
  ajustes: { cargos: { cantidad: 1, montoCentavos: 60000 }, abonos: { cantidad: 1, montoCentavos: 13500 } },
});

const consultaDe = (p: PeticionRegistrada) => p.consulta;

describe('M11 · Reportes del administrador (V01 a V04)', () => {
  it('V01 · Ingresos: tarjetas, tabla por categoría centrada, gráfico sin el prefijo «Limpieza» y ajustes aparte', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'GET /admin/reportes/ingresos': INGRESOS });
    const { container } = montarAdmin('/admin/reportes?desde=2026-12-01&hasta=2026-12-14');

    expect(await screen.findByText('RD$69,600.00')).toBeInTheDocument();
    expect(screen.getAllByText('Pagos').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('RD$10,284.00')).toBeInTheDocument();
    expect(screen.getByText('RD$59,316.00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Reportes' })).toBeInTheDocument();

    expect(container.querySelector('.grid2.eq .tablewrap.ctr')).not.toBeNull();
    const tabla = container.querySelector('.tablewrap.ctr table')!;
    expect(within(tabla as HTMLElement).getByText('Limpieza Profunda')).toBeInTheDocument();
    expect(within(tabla as HTMLElement).getByText('RD$50,550.00')).toBeInTheDocument();
    const grafico = container.querySelector('svg.chart')!;
    expect(within(grafico as unknown as HTMLElement).getByText('Profunda')).toBeInTheDocument();
    expect(within(grafico as unknown as HTMLElement).getByText('RD$60k')).toBeInTheDocument();

    expect(screen.getByText('Aparte de los cobros')).toBeInTheDocument();
    expect(screen.getByText('1 por RD$600.00')).toBeInTheDocument();
    expect(screen.getByText('1 por RD$135.00')).toBeInTheDocument();
    expect(consultaDe(api.peticiones[0])).toMatchObject({ desde: '2026-12-01', hasta: '2026-12-14', formato: 'json' });
  });

  it('el desglose «Por método de pago» y el reembolso, que ya existían, no se pierden', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reportes/ingresos': reporte('ingresos', {
        totales: { pagos: 2, brutoCentavos: 100000, reembolsadoCentavos: 25000, comisionCentavos: 15000, netoCentavos: 60000 },
        porCategoria: [fila('Limpieza Express', 2, 100000, 15000)],
        porMetodoPago: [fila('tarjeta', 2, 100000, 15000)],
      }),
    });
    montarAdmin();
    expect(await screen.findByText('Por método de pago')).toBeInTheDocument();
    expect(screen.getByText('tarjeta')).toBeInTheDocument();
    expect(screen.getByText('Reembolsado: RD$250.00')).toBeInTheDocument();
  });

  it('cambiar de pestaña conserva las fechas de la URL y pide el reporte de ese tipo', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reportes/ingresos': INGRESOS,
      'GET /admin/reportes/reservas': reporte('reservas', {
        filas: [
          { clave: 'agendada', cantidad: 14 },
          { clave: 'completada', cantidad: 212 },
          { clave: 'cancelada', cantidad: 19 },
        ],
      }),
    });
    const { container } = montarAdmin('/admin/reportes?desde=2026-12-01&hasta=2026-12-14');
    await screen.findByText('RD$69,600.00');

    fireEvent.click(screen.getByRole('tab', { name: /Reservas/ }));
    expect(await screen.findByText('Reservas por estado')).toBeInTheDocument();
    expect(ubicacion()).toBe('/admin/reportes?desde=2026-12-01&hasta=2026-12-14&tab=reservas');
    const reservas = api.peticiones.filter((p) => p.ruta === '/admin/reportes/reservas');
    expect(reservas).toHaveLength(1);
    expect(consultaDe(reservas[0])).toMatchObject({ desde: '2026-12-01', hasta: '2026-12-14' });

    const detalle = container.querySelector('.tablewrap table') as HTMLElement;
    expect(within(detalle).getByText('Completada')).toHaveClass('badge', 'b-ok');
    expect(within(detalle).getByText('Agendada')).toHaveClass('b-neu');
    expect(within(detalle).getByText('Cancelada')).toHaveClass('b-bad');
    expect(within(detalle).getByText('212')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Reservas/ })).toHaveAttribute('aria-selected', 'true');
  });

  it('cambiar «Desde» actualiza la URL y vuelve a pedir el reporte con la fecha nueva', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'GET /admin/reportes/ingresos': INGRESOS });
    montarAdmin('/admin/reportes?desde=2026-12-01&hasta=2026-12-14');
    await screen.findByText('RD$69,600.00');

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-11-15' } });
    await waitFor(() => expect(api!.peticiones).toHaveLength(2));
    expect(consultaDe(api.peticiones[1])).toMatchObject({ desde: '2026-11-15', hasta: '2026-12-14' });
    expect(ubicacion()).toContain('desde=2026-11-15');
    expect(await screen.findByText('RD$69,600.00')).toBeInTheDocument();
  });

  it('un rango invertido no consulta nada y lo explica', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'GET /admin/reportes/ingresos': INGRESOS });
    montarAdmin('/admin/reportes?desde=2026-12-20&hasta=2026-12-14');
    expect(await screen.findByText('Rango de fechas no válido')).toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0);
    expect(screen.getByRole('button', { name: /Exportar CSV/ })).toBeDisabled();
  });

  it('V02 · Calificaciones: gráfico de línea con meses cortos y tabla «Por mes» con el mes en texto largo', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reportes/calificaciones': reporte('calificaciones', {
        tendencia: [
          { mes: '2026-07', resenas: 12, promedio: 4.4 },
          { mes: '2026-08', resenas: 19, promedio: 4.5 },
        ],
      }),
    });
    const { container } = montarAdmin('/admin/reportes?tab=calificaciones');
    expect(await screen.findByText('Tendencia de calificaciones')).toBeInTheDocument();
    const grafico = container.querySelector('svg.chart') as unknown as HTMLElement;
    expect(within(grafico).getByText('jul')).toBeInTheDocument();
    expect(within(grafico).getByText('5.0')).toBeInTheDocument();
    const tabla = container.querySelector('.tablewrap table') as HTMLElement;
    expect(within(tabla).getByText('julio 2026')).toBeInTheDocument();
    expect(within(tabla).getByText('4.4').tagName).toBe('B');
    expect(within(tabla).getByText('19')).toBeInTheDocument();
  });

  it('V03 · Empresas: tabla por estado con insignias de color', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reportes/empresas': reporte('empresas', {
        filas: [
          { clave: 'pendiente', cantidad: 1 },
          { clave: 'certificada', cantidad: 3 },
          { clave: 'suspendida', cantidad: 1 },
        ],
      }),
    });
    montarAdmin('/admin/reportes?tab=empresas');
    expect(await screen.findByText('Empresas por estado')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toHaveClass('b-warn');
    expect(screen.getByText('Certificada')).toHaveClass('b-ok');
    expect(screen.getByText('Suspendida')).toHaveClass('b-bad');
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('sin datos muestra el estado vacío de cada pestaña', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reportes/reservas': reporte('reservas'),
      'GET /admin/reportes/calificaciones': reporte('calificaciones'),
      'GET /admin/reportes/empresas': reporte('empresas'),
    });
    montarAdmin('/admin/reportes?tab=reservas');
    expect(await screen.findByText('Sin reservas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Calificaciones/ }));
    expect(await screen.findByText('Sin reseñas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Empresas/ }));
    expect(await screen.findByText('Sin empresas')).toBeInTheDocument();
  });

  it('si la API falla muestra el error con «Reintentar» y al reintentar carga', async () => {
    sesionAdmin('superadmin');
    let intento = 0;
    api = instalarApiFalsa({
      'GET /admin/reportes/ingresos': () => {
        intento += 1;
        return intento === 1 ? new ErrorFalso(500, 'error_interno', 'Falla temporal') : INGRESOS;
      },
    });
    montarAdmin();
    expect(await screen.findByText(/Falla temporal/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByText('RD$69,600.00')).toBeInTheDocument();
  });

  it('A02 · «Exportar CSV» pide la misma ruta con formato=csv y las fechas activas', async () => {
    sesionAdmin('superadmin');
    const crear = vi.fn(() => 'blob:prueba');
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    api = instalarApiFalsa({
      'GET /admin/reportes/ingresos': (p: PeticionRegistrada) =>
        p.consulta.formato === 'csv' ? new TextoFalso('clave,pagos\nLimpieza Profunda,11\n') : INGRESOS,
    });
    montarAdmin('/admin/reportes?desde=2026-12-01&hasta=2026-12-14');
    await screen.findByText('RD$69,600.00');

    fireEvent.click(screen.getByRole('button', { name: /Exportar CSV/ }));
    await waitFor(() => expect(crear).toHaveBeenCalled());
    const csv = api.peticiones.find((p) => p.consulta.formato === 'csv')!;
    expect(csv.ruta).toBe('/admin/reportes/ingresos');
    expect(consultaDe(csv)).toMatchObject({ desde: '2026-12-01', hasta: '2026-12-14' });
    await waitFor(() => expect(avisos()).toContain('Reporte de ingresos descargado (CSV).'));
  });
});

const METRICAS = ejemplo('GET', '/empresa/metricas', {
  ingresosBrutosCentavos: 2825000,
  ingresosNetosCentavos: 2401250,
  toleranciaPuntualidadMinutos: 20,
  reservasPagadas: 7,
  ticketPromedioCentavos: 403571,
  serviciosPorCategoria: [
    { idCategoria: uuid(1), nombre: 'Limpieza Profunda', completados: 5 },
    { idCategoria: uuid(2), nombre: 'Limpieza Express', completados: 2 },
  ],
  tendenciaCalificacion: [
    { semana: '2026-11-16', promedio: 0, resenas: 0 },
    { semana: '2026-12-07', promedio: 4.6, resenas: 5 },
    { semana: '2026-12-14', promedio: 5, resenas: 1 },
  ],
  puntualidad: { medidas: 7, aTiempo: 6, tasa: 0.857 },
  recompra: { hogares: 5, hogaresQueRepiten: 2, tasa: 0.4 },
});

describe('M11 · Métricas de la empresa (V05)', () => {
  it('muestra las cuatro tarjetas, las dos gráficas y la nota de las semanas sin reseñas', async () => {
    api = instalarApiFalsa({ 'GET /empresa/metricas': METRICAS });
    const { container } = montarEmpresa();

    expect(await screen.findByText('RD$28,250.00')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Métricas' })).toBeInTheDocument();
    expect(screen.getByText('RD$24,012.50 netos')).toBeInTheDocument();
    expect(screen.getByText('RD$4,035.71')).toBeInTheDocument();
    expect(screen.getByText('por reserva pagada')).toBeInTheDocument();
    expect(screen.getByText('86%')).toBeInTheDocument();
    expect(screen.getByText('6 de 7 a tiempo')).toBeInTheDocument();
    expect(screen.getByText('Tolerancia: 20 min')).toBeInTheDocument();
    expect(screen.getByText('40%')).toBeInTheDocument();
    expect(screen.getByText('2 de 5 hogares')).toBeInTheDocument();

    expect(screen.getByText('Catálogo de Poppins')).toBeInTheDocument();
    const barras = container.querySelectorAll('svg.chart')[0] as unknown as HTMLElement;
    expect(within(barras).getByText('Profunda')).toBeInTheDocument();
    expect(screen.getByText('6 reseñas en total')).toBeInTheDocument();
    const linea = container.querySelectorAll('svg.chart')[1] as unknown as HTMLElement;
    expect(within(linea).getByText('16 nov')).toBeInTheDocument();
    expect(within(linea).getByText('14 dic')).toBeInTheDocument();
    expect(screen.getByText('Las semanas sin reseñas se muestran en cero.')).toBeInTheDocument();
  });

  it('el periodo vive en la URL: «Semana» vuelve a consultar con otro rango', async () => {
    api = instalarApiFalsa({ 'GET /empresa/metricas': METRICAS });
    montarEmpresa();
    await screen.findByText('RD$28,250.00');
    expect(screen.getByRole('button', { name: 'Mes' })).toHaveAttribute('aria-pressed', 'true');
    const primera = consultaDe(api.peticiones[0]);

    fireEvent.click(screen.getByRole('button', { name: 'Semana' }));
    await waitFor(() => expect(api!.peticiones).toHaveLength(2));
    expect(ubicacion()).toBe('/empresa/metricas?periodo=semana');
    expect(screen.getByRole('button', { name: 'Semana' })).toHaveAttribute('aria-pressed', 'true');
    expect(consultaDe(api.peticiones[1]).desde).not.toBe(primera.desde);
    expect(await screen.findByText('RD$28,250.00')).toBeInTheDocument();
  });

  it('un periodo de la URL se respeta y uno desconocido vuelve a «Mes»', async () => {
    api = instalarApiFalsa({ 'GET /empresa/metricas': METRICAS });
    montarEmpresa('/empresa/metricas?periodo=todo');
    await screen.findByText('RD$28,250.00');
    expect(screen.getByRole('button', { name: 'Todo' })).toHaveAttribute('aria-pressed', 'true');
    expect(consultaDe(api.peticiones[0]).desde).toMatch(/^2020-01-01T/);
    cleanup();
    montarEmpresa('/empresa/metricas?periodo=raro');
    await screen.findByText('RD$28,250.00');
    expect(screen.getByRole('button', { name: 'Mes' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('sin servicios ni reseñas muestra los estados vacíos y no inventa cifras', async () => {
    api = instalarApiFalsa({
      'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas', {
        ingresosBrutosCentavos: 0,
        ingresosNetosCentavos: 0,
        reservasPagadas: 0,
        ticketPromedioCentavos: 0,
        serviciosPorCategoria: [],
        tendenciaCalificacion: [],
        puntualidad: { medidas: 0, aTiempo: 0, tasa: null },
        recompra: { hogares: 0, hogaresQueRepiten: 0, tasa: null },
      }),
    });
    montarEmpresa();
    expect(await screen.findByText('Sin servicios')).toBeInTheDocument();
    expect(screen.getByText('Sin reseñas')).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.getByText('0 reseñas en total')).toBeInTheDocument();
  });

  it('si la API falla muestra el error con «Reintentar» y no ceros', async () => {
    let intento = 0;
    api = instalarApiFalsa({
      'GET /empresa/metricas': () => {
        intento += 1;
        return intento === 1 ? new ErrorFalso(500, 'error_interno', 'Falla temporal') : METRICAS;
      },
    });
    montarEmpresa();
    expect(await screen.findByText(/Falla temporal/)).toBeInTheDocument();
    expect(screen.queryByText('RD$0.00')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByText('RD$28,250.00')).toBeInTheDocument();
  });

  it('A01 · «Exportar reporte (CSV)» pide formato=csv con el periodo activo y avisa', async () => {
    const crear = vi.fn(() => 'blob:prueba');
    Object.assign(URL, { createObjectURL: crear, revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    api = instalarApiFalsa({
      'GET /empresa/metricas': (p: PeticionRegistrada) =>
        p.consulta.formato === 'csv' ? new TextoFalso('metrica,valor\n') : METRICAS,
    });
    montarEmpresa('/empresa/metricas?periodo=trimestre');
    await screen.findByText('RD$28,250.00');

    fireEvent.click(screen.getByRole('button', { name: /Exportar reporte \(CSV\)/ }));
    await waitFor(() => expect(crear).toHaveBeenCalled());
    const csv = api.peticiones.find((p) => p.consulta.formato === 'csv')!;
    expect(csv.consulta.desde).toBeTruthy();
    await waitFor(() => expect(avisos()).toContain('Reporte de métricas exportado (CSV).'));
  });

  it('si la exportación falla avisa con un mensaje de error', async () => {
    api = instalarApiFalsa({
      'GET /empresa/metricas': (p: PeticionRegistrada) => {
        return p.consulta.formato === 'csv' ? new ErrorFalso(500, 'error_interno', 'No hay archivo') : METRICAS;
      },
    });
    montarEmpresa();
    await screen.findByText('RD$28,250.00');
    fireEvent.click(screen.getByRole('button', { name: /Exportar reporte \(CSV\)/ }));
    await waitFor(() => expect(avisos().some((t) => t.startsWith('No hay archivo'))).toBe(true));
  });
});
