/**
 * M02-V01 · Dashboard del administrador: cada número sale de la API (la API falsa valida peticiones y respuestas
 * contra el contrato), cada mosaico y alerta aparece solo si el nivel tiene la capacidad de `GET /yo`, y un bloque
 * que falla no tumba a los demás.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import type { AdminRole } from '@/features/admin/types';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T15:00:00Z'));
});

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  vi.useRealTimers();
});

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir() {
  return render(
    <MemoryRouter initialEntries={['/admin/dashboard']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <AdminDashboardPage />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const reporte = (tipo: string, extra: Record<string, unknown>) => ejemplo('GET', '/admin/reportes/{tipo}', { tipo, ...extra });

const reporteReservas = () =>
  reporte('reservas', {
    filas: [
      { clave: 'agendada', cantidad: 14 },
      { clave: 'confirmada', cantidad: 38 },
      { clave: 'en_camino', cantidad: 3 },
      { clave: 'en_ejecucion', cantidad: 4 },
      { clave: 'completada', cantidad: 212 },
      { clave: 'cancelada', cantidad: 19 },
    ],
  });

const reporteIngresos = () =>
  reporte('ingresos', {
    totales: { pagos: 12, brutoCentavos: 6960000, reembolsadoCentavos: 0, comisionCentavos: 1028400, netoCentavos: 5931600 },
  });

/** Una API con todo lo que el dashboard puede pedir; `sobre` pisa rutas concretas. */
function apiAdmin(sobre: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/reportes/reservas': reporteReservas(),
    'GET /admin/empresas': (p: PeticionRegistrada) =>
      ejemploPagina('GET', '/admin/empresas', {}, p.consulta.estado === 'pendiente' ? 1 : 3),
    'GET /admin/reportes/ingresos': reporteIngresos(),
    'GET /admin/reservas': (p: PeticionRegistrada) =>
      p.consulta.requiereRevision === 'true'
        ? ejemploPagina('GET', '/admin/reservas', {}, 1)
        : {
            ...ejemploPagina('GET', '/admin/reservas', {}, 290),
            elementos: [
              {
                ...ejemploPagina<Record<string, unknown>>('GET', '/admin/reservas').elementos[0],
                idReserva: uuid(301),
                codigo: 'POP-2135',
                estado: 'confirmada',
                empresa: 'RanDynamics',
                fechaHora: '2026-12-18T10:00:00-04:00',
                totalCentavos: 220000,
              },
              {
                ...ejemploPagina<Record<string, unknown>>('GET', '/admin/reservas').elementos[0],
                idReserva: uuid(302),
                codigo: 'POP-2133',
                estado: 'completada',
                empresa: 'Limpieza Brillante',
                fechaHora: '2026-12-14T16:00:00-04:00',
                totalCentavos: 450000,
              },
            ],
          },
    'GET /admin/verificaciones': ejemploPagina('GET', '/admin/verificaciones', {}, 3),
    'GET /admin/tickets': (p: PeticionRegistrada) =>
      ejemploPagina('GET', '/admin/tickets', {}, p.consulta.sla === 'vencido' ? 1 : 3),
    'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', {}, 1),
    'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 2),
    ...sobre,
  });
}

const mosaico = (etiqueta: string) => screen.getByText(etiqueta, { selector: '.tl' }).closest('.tile') as HTMLElement;
const fila = (texto: string) => screen.getByText(texto, { selector: '.arowi > span' }).closest('a') as HTMLElement;
const rutasPedidas = () => new Set(api!.peticiones.map((p) => p.ruta));

describe('M02-V01 · Dashboard del administrador', () => {
  it('el superadministrador ve los seis mosaicos con datos reales y cada uno lleva a su pantalla', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir();
    expect(await screen.findByText('Lunes, 14 de diciembre de 2026 · Bienvenido, Ana')).toBeInTheDocument();
    await waitFor(() => expect(mosaico('Reservas totales')).toHaveTextContent('290'));

    expect(mosaico('Reservas totales')).toHaveTextContent('38 confirmadas en 12 meses');
    expect(mosaico('Reservas totales')).toHaveAttribute('href', '/admin/reservas');
    await waitFor(() => expect(mosaico('Requieren revisión')).toHaveTextContent('1'));
    expect(mosaico('Requieren revisión')).toHaveAttribute('href', '/admin/reservas?requiereRevision=true');
    await waitFor(() => expect(mosaico('Empresas certificadas')).toHaveTextContent('3'));
    expect(mosaico('Empresas certificadas')).toHaveTextContent('1 pendiente de certificar');
    expect(mosaico('Empresas certificadas')).toHaveAttribute('href', '/admin/empresas');
    await waitFor(() => expect(mosaico('Verificaciones pendientes')).toHaveTextContent('3'));
    expect(mosaico('Verificaciones pendientes')).toHaveAttribute('href', '/admin/verificaciones?estado=pendiente');
    await waitFor(() => expect(mosaico('Tickets abiertos')).toHaveTextContent('3'));
    expect(mosaico('Tickets abiertos')).toHaveTextContent('1 con SLA vencido');
    expect(mosaico('Tickets abiertos')).toHaveAttribute('href', '/admin/soporte?estado=abierto');
    await waitFor(() => expect(mosaico('Ingreso bruto del mes')).toHaveTextContent('RD$69,600.00'));
    expect(mosaico('Ingreso bruto del mes')).toHaveTextContent('RD$10,284.00 de comisión');
    expect(mosaico('Ingreso bruto del mes')).toHaveAttribute('href', '/admin/pagos');

    fireEvent.click(mosaico('Requieren revisión'));
    expect(await screen.findByTestId('url')).toHaveTextContent('/admin/reservas?requiereRevision=true');
  });

  it('pide cada dato con su filtro: el rango del mes, el de 12 meses y limite=1 en los totales', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir();
    await waitFor(() => expect(mosaico('Ingreso bruto del mes')).toHaveTextContent('RD$69,600.00'));
    const pedido = (ruta: string, filtro?: (p: PeticionRegistrada) => boolean) =>
      api!.peticiones.find((p) => p.ruta === ruta && (filtro?.(p) ?? true))!;

    expect(pedido('/admin/reportes/ingresos').consulta).toMatchObject({ desde: '2026-12-01', hasta: '2026-12-14' });
    expect(pedido('/admin/reportes/reservas').consulta).toMatchObject({ desde: '2025-12-15', hasta: '2026-12-14' });
    expect(pedido('/admin/reservas', (p) => p.consulta.requiereRevision === 'true').consulta.limite).toBe('1');
    expect(pedido('/admin/empresas', (p) => p.consulta.estado === 'certificada').consulta.limite).toBe('1');
    expect(pedido('/admin/empresas', (p) => p.consulta.estado === 'pendiente').consulta.limite).toBe('1');
    expect(rutasPedidas().has('/admin/reportes/empresas')).toBe(false);
    expect(pedido('/admin/verificaciones').consulta).toMatchObject({ estado: 'pendiente', limite: '1' });
    expect(pedido('/admin/tickets', (p) => p.consulta.sla === 'vencido').consulta.limite).toBe('1');
    expect(pedido('/admin/tickets', (p) => p.consulta.estado === 'abierto').consulta.limite).toBe('1');
    expect(pedido('/admin/resenas').consulta).toMatchObject({ estadoModeracion: 'reportada', limite: '1' });
    expect(pedido('/admin/reembolsos/pendientes').consulta.limite).toBe('1');
    expect(pedido('/admin/reservas', (p) => p.consulta.requiereRevision === undefined && p.consulta.limite === '6')).toBeDefined();
  });

  it('el panel de alertas trae sus seis filas con cantidad y enlace', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir();
    await waitFor(() => expect(fila('Reembolsos pendientes')).toHaveTextContent('2'));
    expect(fila('Reservas que requieren revisión')).toHaveTextContent('1');
    expect(fila('Reservas que requieren revisión')).toHaveAttribute('href', '/admin/reservas?requiereRevision=true');
    expect(fila('Tickets con SLA vencido')).toHaveTextContent('1');
    expect(fila('Tickets con SLA vencido')).toHaveAttribute('href', '/admin/soporte?sla=vencido');
    expect(fila('Verificaciones pendientes')).toHaveTextContent('3');
    expect(fila('Reseñas reportadas')).toHaveTextContent('1');
    expect(fila('Reseñas reportadas')).toHaveAttribute('href', '/admin/resenas?estadoModeracion=reportada');
    expect(fila('Empresas pendientes de certificar')).toHaveTextContent('1');
    expect(fila('Reembolsos pendientes')).toHaveAttribute('href', '/admin/pagos?vista=pendientes');
  });

  it('el gráfico y la dona salen del reporte de reservas de 12 meses', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir();
    const barras = await screen.findByRole('img', { name: 'Gráfico de barras' });
    expect(within(barras).getByText('Completada: 212', { selector: 'title' })).toBeInTheDocument();
    expect(barras.querySelectorAll('rect[fill="#FF7F51"]')).toHaveLength(1);
    const dona = screen.getByRole('img', { name: 'Distribución' });
    expect(dona).toHaveTextContent('290');
    expect(dona).toHaveTextContent('en total');
    const leyenda = Array.from(document.querySelectorAll('.legend .li')).map((li) => li.textContent);
    expect(leyenda).toEqual(['Agendada5%', 'Confirmada13%', 'En camino1%', 'En ejecución1%', 'Completada73%', 'Cancelada7%']);
  });

  it('últimas reservas: código, empresa, fecha corta con hora, estado y total; el clic abre el detalle', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir();
    const tarjeta = (await screen.findByText('Últimas reservas')).closest('section') as HTMLElement;
    const tabla = await within(tarjeta).findByRole('table');
    expect(Array.from(tabla.querySelectorAll('th')).map((th) => th.textContent)).toEqual([
      'Reserva',
      'Empresa',
      'Fecha',
      'Estado',
      'Total',
    ]);
    const filas = tabla.querySelectorAll('tbody tr');
    expect(filas[0]).toHaveTextContent('POP-2135');
    expect(filas[0]).toHaveTextContent('RanDynamics');
    expect(filas[0]).toHaveTextContent('18 dic · 10:00 a. m.');
    expect(filas[0]).toHaveTextContent('Confirmada');
    expect(filas[0]).toHaveTextContent('RD$2,200.00');
    expect(tarjeta.querySelector('.tfoot')).toHaveTextContent('2 reservas');
    fireEvent.click(filas[1]);
    expect(await screen.findByTestId('url')).toHaveTextContent(`/admin/reservas/${uuid(302)}`);
  });

  it('sin reservas muestra «Todavía no hay reservas»', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin({ 'GET /admin/reservas': { ...ejemploPagina('GET', '/admin/reservas', {}, 0), elementos: [] } });
    abrir();
    expect(await screen.findByText('Todavía no hay reservas')).toBeInTheDocument();
  });

  it('soporte no ve verificaciones ni reembolsos y no se consultan', async () => {
    sesionAdmin('soporte');
    api = apiAdmin();
    abrir();
    await waitFor(() => expect(mosaico('Tickets abiertos')).toHaveTextContent('3'));
    await waitFor(() => expect(mosaico('Ingreso bruto del mes')).toHaveTextContent('RD$69,600.00'));
    expect(screen.queryByText('Verificaciones pendientes')).not.toBeInTheDocument();
    expect(screen.queryByText('Reembolsos pendientes')).not.toBeInTheDocument();
    expect(fila('Reseñas reportadas')).toBeInTheDocument();
    expect(rutasPedidas().has('/admin/verificaciones')).toBe(false);
    expect(rutasPedidas().has('/admin/reembolsos/pendientes')).toBe(false);
  });

  it('finanzas no ve tickets ni reseñas y no se consultan; sí ve reembolsos pendientes', async () => {
    sesionAdmin('finanzas');
    api = apiAdmin();
    abrir();
    await waitFor(() => expect(fila('Reembolsos pendientes')).toHaveTextContent('2'));
    expect(screen.queryByText('Tickets abiertos')).not.toBeInTheDocument();
    expect(screen.queryByText('Tickets con SLA vencido')).not.toBeInTheDocument();
    expect(screen.queryByText('Reseñas reportadas')).not.toBeInTheDocument();
    expect(screen.queryByText('Verificaciones pendientes')).not.toBeInTheDocument();
    expect(rutasPedidas().has('/admin/tickets')).toBe(false);
    expect(rutasPedidas().has('/admin/resenas')).toBe(false);
    expect(rutasPedidas().has('/admin/verificaciones')).toBe(false);
  });

  it.each<[AdminRole, string[]]>([
    ['superadmin', ['Reservas totales', 'Requieren revisión', 'Empresas certificadas', 'Verificaciones pendientes', 'Tickets abiertos', 'Ingreso bruto del mes']],
    ['operaciones', ['Reservas totales', 'Requieren revisión', 'Empresas certificadas', 'Verificaciones pendientes', 'Tickets abiertos', 'Ingreso bruto del mes']],
    ['soporte', ['Reservas totales', 'Requieren revisión', 'Empresas certificadas', 'Tickets abiertos', 'Ingreso bruto del mes']],
    ['finanzas', ['Reservas totales', 'Requieren revisión', 'Empresas certificadas', 'Ingreso bruto del mes']],
  ])('el nivel %s ve exactamente sus mosaicos', async (nivel, esperados) => {
    sesionAdmin(nivel);
    api = apiAdmin();
    abrir();
    await waitFor(() => expect(mosaico('Reservas totales')).toHaveTextContent('290'));
    const vistos = Array.from(document.querySelectorAll('.tile .tl')).map((e) => e.textContent);
    expect(vistos).toEqual(esperados);
  });

  it('si falla un listado solo su mosaico muestra el error y «Reintentar» lo recupera', async () => {
    sesionAdmin('superadmin');
    let listo = false;
    api = apiAdmin({
      'GET /admin/verificaciones': () => (listo ? ejemploPagina('GET', '/admin/verificaciones', {}, 3) : new ErrorFalso(500, 'error_interno', 'Falla temporal')),
    });
    abrir();
    await waitFor(() => expect(within(mosaico('Verificaciones pendientes')).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument());
    expect(mosaico('Verificaciones pendientes')).toHaveTextContent('—');
    await waitFor(() => expect(mosaico('Reservas totales')).toHaveTextContent('290'));
    expect(mosaico('Tickets abiertos')).toHaveTextContent('3');
    expect(fila('Verificaciones pendientes')).toHaveTextContent('—');

    listo = true;
    fireEvent.click(within(mosaico('Verificaciones pendientes')).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(mosaico('Verificaciones pendientes')).toHaveTextContent('3'));
  });

  it('si falla el reporte de reservas, el mosaico, el gráfico y la dona muestran el error y no ceros', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin({ 'GET /admin/reportes/reservas': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    abrir();
    const tarjeta = (await screen.findByText('Reservas por estado')).closest('section') as HTMLElement;
    expect(await within(tarjeta).findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    const dona = (screen.getByText('Estado de la operación').closest('section')) as HTMLElement;
    expect(within(dona).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Gráfico de barras' })).not.toBeInTheDocument();
    expect(mosaico('Reservas totales')).toHaveTextContent('—');
    await waitFor(() => expect(mosaico('Empresas certificadas')).toHaveTextContent('3'));
  });

  it('nunca hay más de tres consultas en vuelo a la vez', async () => {
    sesionAdmin('superadmin');
    let enVuelo = 0;
    let maximo = 0;
    api = apiAdmin();
    const base = globalThis.fetch;
    globalThis.fetch = (async (...argumentos: Parameters<typeof fetch>) => {
      enVuelo += 1;
      maximo = Math.max(maximo, enVuelo);
      await new Promise((r) => setTimeout(r, 15));
      try {
        return await base(...argumentos);
      } finally {
        enVuelo -= 1;
      }
    }) as typeof fetch;
    abrir();
    await waitFor(() => expect(fila('Reembolsos pendientes')).toHaveTextContent('2'), { timeout: 3000 });
    expect(maximo).toBeGreaterThan(1);
    expect(maximo).toBeLessThanOrEqual(3);
  });
});
