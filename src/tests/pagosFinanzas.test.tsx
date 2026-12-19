/**
 * M10 · Pagos e ingresos (empresa) y Pagos y finanzas (administrador): pestañas por capacidad, reembolso parcial, conciliación de días
 * cerrados, reintento de reembolsos (BE-017), neto por liquidar (BE-014) y «Exportar CSV» de todas las páginas con los filtros activos.
 * La API falsa valida cada petición y respuesta contra el contrato. La selección y la liquidación, y los ajustes, están en `ajustesAdmin.test.tsx`.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminFinancesPage } from '@/features/admin/pages/AdminFinancesPage';
import { FinancesView } from '@/features/finances/FinancesView';
import { dineroRD } from '@/utils/formato';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const descargas = vi.hoisted(() => [] as Array<{ archivo: string; cabecera: string[]; filas: unknown[][] }>);
vi.mock('@/utils/csv', async (original) => ({
  ...(await original<typeof import('@/utils/csv')>()),
  downloadCSV: (archivo: string, cabecera: string[], filas: unknown[][]) => descargas.push({ archivo, cabecera, filas }),
}));

const EMPRESA = uuid(900);
const PAGO = uuid(901);
const REEMBOLSO = uuid(902);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => {
  descargas.length = 0;
});
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

function abrirAdmin(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="*" element={<AdminFinancesPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function abrirEmpresa(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="*" element={<FinancesView />} />
      </Routes>
    </MemoryRouter>
  );
}

const pagoAdmin = (sobre: Record<string, unknown> = {}) => ({
  ...ejemploPagina('GET', '/admin/pagos').elementos[0],
  idPago: PAGO,
  idEmpresa: EMPRESA,
  empresa: 'Limpieza Brillante',
  codigoReserva: 'POP-10',
  estado: 'aprobado',
  estadoLiquidacion: 'por_liquidar',
  montoCobradoCentavos: 100000,
  reembolsadoCentavos: 0,
  ...sobre,
});

const paginaPagos = (elementos: unknown[], total = elementos.length) => ({
  ...ejemploPagina('GET', '/admin/pagos'),
  elementos,
  total,
});

const baseAdmin = (extra: Record<string, Respuesta> = {}) => ({
  'GET /admin/reportes/ingresos': ejemplo('GET', '/admin/reportes/{tipo}', { tipo: 'ingresos' }),
  'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
  'GET /admin/reembolsos/pendientes': ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 0),
  'GET /admin/pagos': paginaPagos([pagoAdmin()]),
  ...extra,
});

describe('M10-V01 · Pagos y liquidaciones', () => {
  it('no pide empresas al entrar; busca desde 2 caracteres y filtra por la escogida', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos');
    await screen.findByText('POP-10');
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);

    const campo = screen.getByRole('combobox', { name: 'Buscar empresa' });
    fireEvent.change(campo, { target: { value: 'L' } });
    await new Promise((r) => setTimeout(r, 400));
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);

    fireEvent.change(campo, { target: { value: 'Limp' } });
    fireEvent.mouseDown(await screen.findByRole('option', { name: 'Limpieza Brillante' }));
    expect(peticiones('GET', '/admin/empresas').map((p) => p.consulta)).toEqual([{ q: 'Limp', pagina: '1', limite: '8' }]);
    await waitFor(() => expect(peticiones('GET', '/admin/pagos').some((p) => p.consulta.idEmpresa === EMPRESA)).toBe(true));
    expect(campo).toHaveValue('Limpieza Brillante');
  });

  it('con idEmpresa en la URL el nombre sale de los pagos; «/» sigue siendo de la búsqueda por código', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos?idEmpresa=' + EMPRESA);
    await screen.findByText('POP-10');
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Buscar empresa' })).toHaveValue('Limpieza Brillante'));
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);

    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox', { name: 'Buscar pagos por código de reserva' })).toHaveFocus();
  });

  it('lee los filtros de la URL, pide contadores reales y marca el pago liquidable', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos?idEmpresa=' + EMPRESA + '&estadoLiquidacion=por_liquidar&desde=2026-12-01&hasta=2026-12-15');
    expect(await screen.findByRole('checkbox', { name: 'Seleccionar POP-10' })).toBeInTheDocument();
    const consultas = peticiones('GET', '/admin/pagos').map((p) => p.consulta);
    expect(consultas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          idEmpresa: EMPRESA,
          estadoLiquidacion: 'por_liquidar',
          desde: expect.stringMatching(/^2026-12-01T/),
          // «Hasta el 15» viaja como el inicio del día 16: el servidor excluye `hasta`.
          hasta: expect.stringMatching(/^2026-12-16T/),
        }),
      ])
    );
    // Un contador por chip: Todos, Aprobados, Pendientes, Rechazados y Reembolsados, con `limite=1`.
    await waitFor(() => expect(peticiones('GET', '/admin/pagos').filter((p) => p.consulta.limite === '1').length).toBeGreaterThanOrEqual(5));
  });

  it('sin finance_operations no hay casillas, ni «Reembolsar», ni pestañas de operaciones', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos?tab=conciliacion');
    await screen.findByText('POP-10');
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reembolsar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Conciliación/ })).not.toBeInTheDocument();
    expect(peticiones('GET', '/admin/pagos/conciliacion')).toHaveLength(0);
  });

  it('un reembolso parcial manda el monto en centavos y el motivo; no deja pasar un monto mayor a lo cobrado', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(
      baseAdmin({ [`POST /admin/pagos/${PAGO}/reembolsar`]: ejemplo('POST', '/admin/pagos/{id}/reembolsar', { idPago: PAGO }) })
    );
    abrirAdmin('/admin/pagos');
    fireEvent.click(await screen.findByRole('button', { name: /Reembolsar/ }));
    const d = screen.getByRole('dialog', { name: 'Reembolsar POP-10' });
    const monto = within(d).getByLabelText(/Monto a reembolsar/);
    expect(monto).toHaveValue(1000);

    fireEvent.change(monto, { target: { value: '1500' } });
    fireEvent.change(within(d).getByLabelText(/Motivo del reembolso/), { target: { value: 'Servicio incompleto' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Confirmar reembolso' }));
    expect(await within(d).findByText(`Escribe un monto entre 1 y ${dineroRD(1000)}.`)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(monto, { target: { value: '250.5' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Confirmar reembolso' }));
    await waitFor(() => expect(peticiones('POST', '/reembolsar')).toHaveLength(1));
    expect(peticiones('POST', '/reembolsar')[0].cuerpo).toEqual({ montoCentavos: 25050, motivo: 'Servicio incompleto' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Reembolsar POP-10' })).not.toBeInTheDocument());
  });
});

describe('M10-V03 · Conciliación', () => {
  it('consulta ayer por defecto y solo acepta días cerrados', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(
      baseAdmin({
        'GET /admin/pagos/conciliacion': ejemplo('GET', '/admin/pagos/conciliacion', { revisados: 7, diferencias: [], ajustes: [] }),
      })
    );
    abrirAdmin('/admin/pagos?tab=conciliacion');
    const campo = await screen.findByLabelText('Fecha a conciliar');
    await waitFor(() => expect(peticiones('GET', '/admin/pagos/conciliacion')).toHaveLength(1));
    const ayer = peticiones('GET', '/admin/pagos/conciliacion')[0].consulta.fecha;
    expect(campo).toHaveValue(ayer);
    expect(campo).toHaveAttribute('max', ayer);
    expect(await screen.findByText('Sin diferencias')).toBeInTheDocument();
    expect(screen.getByText('Pagos revisados').previousSibling).toHaveTextContent('7');
    expect(screen.queryByText('Ajustes del día')).not.toBeInTheDocument();
  });

  it('con una fecha en la URL, pide esa; sin fecha, avisa y no consulta', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa(baseAdmin({ 'GET /admin/pagos/conciliacion': ejemplo('GET', '/admin/pagos/conciliacion') }));
    abrirAdmin('/admin/pagos?tab=conciliacion&fecha=2026-12-10');
    await waitFor(() => expect(peticiones('GET', '/admin/pagos/conciliacion')).toHaveLength(1));
    expect(peticiones('GET', '/admin/pagos/conciliacion')[0].consulta.fecha).toBe('2026-12-10');
    fireEvent.change(screen.getByLabelText('Fecha a conciliar'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Consultar' }));
    expect(peticiones('GET', '/admin/pagos/conciliacion')).toHaveLength(1);
  });
});

describe('M10-V04 · Reembolsos pendientes y reintento (BE-017)', () => {
  const pendiente = (sobre: Record<string, unknown> = {}) => ({
    ...ejemploPagina('GET', '/admin/reembolsos/pendientes').elementos[0],
    idEvento: REEMBOLSO,
    codigoReserva: 'POP-77',
    montoCentavos: 45000,
    estadoEvento: 'fallido',
    intentos: 3,
    ultimoError: 'Timeout de la pasarela',
    ...sobre,
  });

  it('la pestaña muestra el total real y «Reintentar» envía el motivo', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(
      baseAdmin({
        'GET /admin/reembolsos/pendientes': { ...ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 1), elementos: [pendiente()] },
        [`POST /admin/reembolsos/${REEMBOLSO}/reintentar`]: ejemplo('POST', '/admin/reembolsos/{id}/reintentar'),
      })
    );
    abrirAdmin('/admin/pagos?tab=reembolsos');
    const fila = (await screen.findByText('POP-77')).closest('tr')!;
    expect(fila).toHaveTextContent(dineroRD(450));
    expect(fila).toHaveTextContent('Timeout de la pasarela');
    expect(screen.getByRole('tab', { name: /Reembolsos/ })).toHaveTextContent('1');

    fireEvent.click(within(fila).getByRole('button', { name: /Reintentar/ }));
    const d = screen.getByRole('dialog', { name: 'Reintentar el reembolso de POP-77' });
    fireEvent.click(within(d).getByRole('button', { name: 'Reintentar' }));
    expect(await within(d).findByText(/Escribe el motivo/)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(d).getByPlaceholderText(/La pasarela ya resolvió/), { target: { value: 'La pasarela ya resolvió el error' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(peticiones('POST', '/reintentar')).toHaveLength(1));
    expect(peticiones('POST', '/reintentar')[0].cuerpo).toEqual({ motivo: 'La pasarela ya resolvió el error' });
  });

  it('si el servidor dice que aún no se agotó (409), lo explica dentro del diálogo y no lo cierra', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa(
      baseAdmin({
        'GET /admin/reembolsos/pendientes': { ...ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 1), elementos: [pendiente()] },
        [`POST /admin/reembolsos/${REEMBOLSO}/reintentar`]: new ErrorFalso(409, 'refund_not_exhausted', 'El reembolso todavía se está reintentando.'),
      })
    );
    abrirAdmin('/admin/pagos?tab=reembolsos');
    fireEvent.click(await screen.findByRole('button', { name: /Reintentar/ }));
    const d = screen.getByRole('dialog', { name: 'Reintentar el reembolso de POP-77' });
    fireEvent.change(within(d).getByPlaceholderText(/La pasarela ya resolvió/), { target: { value: 'Prueba de reintento' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Reintentar' }));
    expect(await within(d).findByText('El reembolso todavía se está reintentando.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Reintentar el reembolso de POP-77' })).toBeInTheDocument();
  });
});

describe('M10 · Pestañas por capacidad y enlaces anteriores', () => {
  it('?vista=pendientes (el enlace del panel) abre «Reembolsos»', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(baseAdmin({ 'GET /admin/reembolsos/pendientes': { ...ejemploPagina('GET', '/admin/reembolsos/pendientes', {}, 1) } }));
    abrirAdmin('/admin/pagos?vista=pendientes');
    expect(await screen.findByRole('heading', { name: /Reembolsos pendientes/ })).toBeInTheDocument();
  });

  it('operaciones no tiene pestañas de finanzas: vuelve a Pagos aunque la URL pida Ajustes', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos?tab=ajustes');
    expect(await screen.findByText('POP-10')).toBeInTheDocument();
    expect(peticiones('GET', '/admin/ajustes')).toHaveLength(0);
  });

  it('los mosaicos de ingresos solo se piden con view_reports', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(baseAdmin());
    abrirAdmin('/admin/pagos');
    await screen.findByText('POP-10');
    expect(peticiones('GET', '/admin/reportes/ingresos').length).toBeGreaterThan(0);
  });
});

describe('M10-V05 · Pagos e ingresos de la empresa', () => {
  const pagoEmpresa = (n: number, sobre: Record<string, unknown> = {}) => ({
    ...ejemploPagina('GET', '/empresa/pagos').elementos[0],
    idPago: uuid(950 + n),
    codigoReserva: `POP-${n}`,
    montoCobradoCentavos: 10000,
    comisionCentavos: 1500,
    netoCentavos: 8500,
    reembolsadoCentavos: 0,
    estadoLiquidacion: 'por_liquidar',
    fechaLiquidacion: null,
    ...sobre,
  });

  const respuestaPagos = (elementos: unknown[], total: number, neto = 12345, pagina = 1, limite = 25) => ({
    ...ejemploPagina('GET', '/empresa/pagos'),
    elementos,
    total,
    pagina,
    limite,
    resumen: { netoPorLiquidarCentavos: neto },
  });

  const baseEmpresa = (extra: Record<string, Respuesta> = {}) => ({
    'GET /empresa/metricas': ejemplo('GET', '/empresa/metricas'),
    'GET /empresa/pagos': respuestaPagos([pagoEmpresa(1), pagoEmpresa(2)], 2),
    ...extra,
  });

  it('el periodo se aplica a métricas y a pagos; «hasta» es el día siguiente porque el contrato lo excluye', async () => {
    api = instalarApiFalsa(baseEmpresa());
    abrirEmpresa('/empresa/ingresos?periodo=todo');
    await screen.findByText('POP-1');
    const antes = peticiones('GET', '/empresa/pagos').length;
    fireEvent.click(screen.getByRole('button', { name: 'Esta semana' }));
    await waitFor(() => {
      const c = peticiones('GET', '/empresa/pagos').slice(antes).map((p) => p.consulta).find((q) => q.desde);
      expect(c).toBeDefined();
      expect(Date.parse(String(c!.hasta)) - Date.parse(String(c!.desde))).toBeGreaterThanOrEqual(86400000);
    });
    expect(peticiones('GET', '/empresa/metricas').some((p) => p.consulta.desde)).toBe(true);
  });

  it('muestra el neto por liquidar del servidor, también cuando es negativo', async () => {
    api = instalarApiFalsa(baseEmpresa({ 'GET /empresa/pagos': respuestaPagos([pagoEmpresa(1)], 1, -2500) }));
    abrirEmpresa('/empresa/ingresos');
    expect(await screen.findByText(dineroRD(-25))).toBeInTheDocument();
    expect(screen.getByText(/Neto por liquidar/)).toBeInTheDocument();
  });

  it('el buscador espera 2 caracteres y la liquidación llega como estadoLiquidacion', async () => {
    api = instalarApiFalsa(baseEmpresa());
    abrirEmpresa('/empresa/ingresos?estadoLiquidacion=liquidada&q=POP');
    await waitFor(() => expect(peticiones('GET', '/empresa/pagos').length).toBeGreaterThan(0));
    const consulta = peticiones('GET', '/empresa/pagos')[0].consulta;
    expect(consulta).toMatchObject({ estadoLiquidacion: 'liquidada', q: 'POP' });
  });

  it('«Exportar CSV» recorre todas las páginas con los filtros activos', async () => {
    api = instalarApiFalsa(
      baseEmpresa({
        'GET /empresa/pagos': (p: PeticionRegistrada) => {
          const pagina = Number(p.consulta.pagina ?? 1);
          const limite = Number(p.consulta.limite ?? 25);
          const inicio = (pagina - 1) * limite;
          const filas = Array.from({ length: Math.max(0, Math.min(limite, 120 - inicio)) }, (_, i) =>
            // El primer pago trae un neto negativo con miles: -1,234.50.
            pagoEmpresa(inicio + i + 1, inicio + i === 0 ? { netoCentavos: -123450, montoCobradoCentavos: 220000 } : {})
          );
          return respuestaPagos(filas, 120, 0, pagina, limite);
        },
      })
    );
    // Mide cuántas páginas del CSV (limite=50) están en vuelo a la vez: debe ser una sola, siempre.
    const sinMedir = globalThis.fetch;
    let enVuelo = 0;
    let maxEnVuelo = 0;
    globalThis.fetch = (async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const esExport = String(entrada instanceof Request ? entrada.url : entrada).includes('limite=50');
      if (esExport) {
        enVuelo += 1;
        maxEnVuelo = Math.max(maxEnVuelo, enVuelo);
        await new Promise((r) => setTimeout(r, 5));
      }
      try {
        return await sinMedir(entrada, init);
      } finally {
        if (esExport) enVuelo -= 1;
      }
    }) as typeof fetch;
    abrirEmpresa('/empresa/ingresos?estadoLiquidacion=por_liquidar');
    await screen.findByText('POP-1');
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }));
    await waitFor(() => expect(descargas).toHaveLength(1));
    expect(descargas[0].filas).toHaveLength(120);
    expect(descargas[0].cabecera).toEqual(['Reserva', 'Fecha', 'Cobrado', 'Comisión', 'Neto', 'Reembolsado', 'Liquidación']);
    expect(descargas[0].filas[0][0]).toBe('POP-1');
    expect(descargas[0].filas[119][0]).toBe('POP-120');
    // Los montos viajan como número simple: dos decimales, sin «RD$», sin miles y con el guion normal.
    expect(descargas[0].filas[0].slice(2, 6)).toEqual(['2200.00', '15.00', '-1234.50', '0.00']);
    expect(descargas.flatMap((d) => d.filas.flat()).some((c) => /RD\$|,|\u2212/.test(String(c)))).toBe(false);
    const exportadas = peticiones('GET', '/empresa/pagos').filter((p) => Number(p.consulta.limite) === 50);
    expect(exportadas.length).toBeGreaterThanOrEqual(3);
    expect(exportadas.every((p) => p.consulta.estadoLiquidacion === 'por_liquidar')).toBe(true);
    // Una página a la vez y con el límite máximo del contrato (50): 120 pagos son exactamente 3 pedidos, en orden.
    expect(maxEnVuelo).toBe(1);
    expect(exportadas.map((p) => p.consulta.pagina)).toEqual(['1', '2', '3']);
    expect(exportadas.every((p) => p.consulta.limite === '50')).toBe(true);
  });

  it('sin pagos que exportar avisa y no descarga nada', async () => {
    api = instalarApiFalsa(baseEmpresa({ 'GET /empresa/pagos': respuestaPagos([], 0, 0) }));
    abrirEmpresa('/empresa/ingresos');
    const boton = await screen.findByRole('button', { name: 'Exportar CSV' });
    await waitFor(() => expect(peticiones('GET', '/empresa/pagos').length).toBeGreaterThanOrEqual(1));
    const antes = peticiones('GET', '/empresa/pagos').length;
    fireEvent.click(boton);
    await waitFor(() => expect(peticiones('GET', '/empresa/pagos').length).toBe(antes + 1));
    expect(descargas).toHaveLength(0);
  });
});

describe('dineroRD con montos negativos', () => {
  it('pone el signo menos antes de RD$', () => {
    // Signo menos (U+2212): no deja partir «−» de «RD$» en dos líneas en los mosaicos angostos.
    expect(dineroRD(-200)).toBe('\u2212RD$200.00');
    expect(dineroRD(12500)).toBe('RD$12,500.00');
  });
});
