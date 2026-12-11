/**
 * PW-83 a PW-86 (ORDEN-ALAN-WEB-5, Y7.4): ajustes de dinero desde Finanzas. Crear un cargo o un abono con motivo,
 * "Anular" solo mientras no esté liquidado, la liquidación con los ajustes de cada empresa y la advertencia de saldo
 * negativo antes de confirmar, y los ajustes aparte en la conciliación. Rutas publicadas en el backend 7101aa8
 * (BACKEND-3 G8); todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminFinancesPage } from '@/features/admin/pages/AdminFinancesPage';
import { formatCurrencyRD } from '@/utils/format';
import { instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const EMPRESA = uuid(830);
const OTRA = uuid(831);
const RESERVA = uuid(832);
const AJUSTE = uuid(833);
const LIQUIDADO = uuid(834);
const PAGO_1 = uuid(835);
const PAGO_2 = uuid(836);
const PAGO_3 = uuid(837);
const ABONO = uuid(838);
const MOTIVO = 'Daño reportado por el hogar en la reserva';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="*" element={<AdminFinancesPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

const ajuste = (sobre: Record<string, unknown> = {}) =>
  ejemplo('POST', '/admin/ajustes', {
    idAjuste: AJUSTE,
    idEmpresa: EMPRESA,
    empresa: 'Limpieza Brillante',
    idReserva: null,
    codigoReserva: null,
    tipo: 'cargo',
    montoCentavos: 50000,
    motivo: MOTIVO,
    estadoLiquidacion: 'por_liquidar',
    fechaLiquidacion: null,
    anulado: false,
    fechaCreacion: '2026-12-10T10:00:00-04:00',
    ...sobre,
  });

const pagina = (elementos: unknown[]) => ({ elementos, pagina: 1, limite: 25, total: elementos.length });

function dialogo(titulo: string | RegExp) {
  return screen.getByRole('dialog', { name: titulo });
}

describe('PW-83 · Ajustes: solo con finance_adjustments; crear un cargo con motivo', () => {
  it('operaciones no ve la pestaña "Ajustes"', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({ 'GET /admin/pagos': ejemploPagina('GET', '/admin/pagos') });
    abrir('/admin/pagos?vista=ajustes');
    await waitFor(() => expect(peticiones('GET', '/admin/pagos').length).toBeGreaterThan(0));
    expect(screen.queryByText('Ajustes')).not.toBeInTheDocument();
    expect(peticiones('GET', '/admin/ajustes')).toHaveLength(0);
  });

  it('finanzas crea un cargo ligado a una reserva: la empresa se busca en el servidor y no sale sin motivo', async () => {
    sesionAdmin('finanzas');
    let creados = 0;
    api = instalarApiFalsa({
      'GET /admin/ajustes': () => pagina(creados ? [ajuste({ idReserva: RESERVA, codigoReserva: 'POP-88' })] : []),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', { idReserva: RESERVA, codigo: 'POP-88', categoria: 'Limpieza general' }),
      'POST /admin/ajustes': () => {
        creados += 1;
        return ajuste({ idReserva: RESERVA, codigoReserva: 'POP-88' });
      },
    });
    abrir('/admin/pagos?vista=ajustes');
    expect(await screen.findByText('No hay ajustes con estos filtros.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '+ Nuevo ajuste' }));
    const form = screen.getByRole('form', { name: 'Datos del ajuste' });
    fireEvent.click(within(form).getByRole('radio', { name: /Cargo/ }));
    fireEvent.change(within(form).getByLabelText('Buscar la empresa'), { target: { value: 'Brillante' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await within(form).findByRole('radio', { name: /Limpieza Brillante/ }));
    const reserva = within(form).getByLabelText('Reserva (opcional)');
    await within(reserva).findByRole('option', { name: /POP-88/ });
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idEmpresa: EMPRESA });
    fireEvent.change(reserva, { target: { value: RESERVA } });
    fireEvent.change(within(form).getByLabelText('Monto (RD$)'), { target: { value: '500' } });

    fireEvent.click(within(form).getByRole('button', { name: 'Crear ajuste' }));
    const d = dialogo('Cargo a Limpieza Brillante');
    const pasa = within(d).getByRole('list', { name: 'Qué va a pasar' });
    expect(pasa).toHaveTextContent(`Se le descuentan ${formatCurrencyRD(500)} a Limpieza Brillante en su próxima liquidación.`);
    expect(pasa).toHaveTextContent('Queda ligado a la reserva POP-88.');
    fireEvent.click(within(d).getByRole('button', { name: 'Crear ajuste' }));
    expect(await within(d).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(d).getByLabelText('Motivo'), { target: { value: MOTIVO } });
    fireEvent.click(within(d).getByRole('button', { name: 'Crear ajuste' }));
    await waitFor(() => expect(peticiones('POST', '/admin/ajustes')).toHaveLength(1));
    expect(peticiones('POST', '/admin/ajustes')[0].cuerpo).toEqual({
      idEmpresa: EMPRESA,
      idReserva: RESERVA,
      tipo: 'cargo',
      montoCentavos: 50000,
      motivo: MOTIVO,
    });
    const tabla = await screen.findByRole('table', { name: 'Ajustes' });
    expect(await within(tabla).findByText('POP-88')).toBeInTheDocument();
  });
});

describe('PW-84 · Anular solo un ajuste por liquidar', () => {
  it('sin "Anular" en uno liquidado ni en uno anulado; anular pide motivo y lo marca', async () => {
    sesionAdmin('finanzas');
    let anulado = false;
    api = instalarApiFalsa({
      'GET /admin/ajustes': () =>
        pagina([
          ajuste({ anulado }),
          ajuste({ idAjuste: LIQUIDADO, tipo: 'abono', montoCentavos: 20000, estadoLiquidacion: 'liquidada', fechaLiquidacion: '2026-12-09T10:00:00-04:00' }),
          ajuste({ idAjuste: ABONO, tipo: 'abono', montoCentavos: 1000, anulado: true }),
        ]),
      [`POST /admin/ajustes/${AJUSTE}/anular`]: () => {
        anulado = true;
        return ajuste({ anulado: true });
      },
    });
    abrir('/admin/pagos?vista=ajustes');
    const tabla = await screen.findByRole('table', { name: 'Ajustes' });
    const filas = within(tabla).getAllByRole('row').slice(1);
    expect(within(filas[0]).getByRole('button', { name: 'Anular' })).toBeInTheDocument();
    expect(within(filas[1]).queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument();
    expect(within(filas[1]).getByText(/^Liquidada/)).toBeInTheDocument();
    expect(within(filas[2]).queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument();
    expect(within(filas[2]).getByText('Anulado')).toBeInTheDocument();

    fireEvent.click(within(filas[0]).getByRole('button', { name: 'Anular' }));
    const titulo = `Anular el cargo de ${formatCurrencyRD(500)} a Limpieza Brillante`;
    const d = dialogo(titulo);
    expect(within(d).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('No se puede deshacer');
    fireEvent.change(within(d).getByLabelText('Motivo'), { target: { value: 'Se creó por error' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Anular' }));
    await waitFor(() => expect(peticiones('POST', '/anular')).toHaveLength(1));
    expect(peticiones('POST', '/anular')[0].cuerpo).toEqual({ motivo: 'Se creó por error' });
    await waitFor(() => expect(within(screen.getByRole('table', { name: 'Ajustes' })).queryByRole('button', { name: 'Anular' })).not.toBeInTheDocument());
  });
});

describe('PW-85 · Liquidación con ajustes: total por empresa y aviso de saldo negativo antes de confirmar', () => {
  const pago = (id: string, sobre: Record<string, unknown>) => ({
    ...ejemploPagina('GET', '/admin/pagos').elementos[0],
    idPago: id,
    estado: 'aprobado',
    estadoLiquidacion: 'por_liquidar',
    ...sobre,
  });

  function apiLiquidacion(extra: Record<string, Respuesta> = {}) {
    return instalarApiFalsa({
      'GET /admin/pagos': pagina([
        pago(PAGO_1, { codigoReserva: 'POP-1', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante', netoCentavos: 20000 }),
        pago(PAGO_2, { codigoReserva: 'POP-2', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante', netoCentavos: 10000 }),
        pago(PAGO_3, { codigoReserva: 'POP-3', idEmpresa: OTRA, empresa: 'Hogar Feliz', netoCentavos: 40000 }),
      ]),
      // Pendientes de cada empresa: Brillante tiene un cargo de 500; Hogar Feliz, un abono de 100.
      'GET /admin/ajustes': (p: PeticionRegistrada) =>
        pagina(
          p.consulta.idEmpresa === EMPRESA
            ? [ajuste()]
            : [ajuste({ idAjuste: ABONO, idEmpresa: OTRA, empresa: 'Hogar Feliz', tipo: 'abono', montoCentavos: 10000, motivo: 'Bono por puntualidad' })]
        ),
      ...extra,
    });
  }

  function escoger() {
    for (const codigo of ['POP-1', 'POP-2', 'POP-3']) fireEvent.click(screen.getByRole('checkbox', { name: `Seleccionar pago de ${codigo}` }));
  }

  it('antes de confirmar suma neto − cargos + abonos por empresa y advierte el saldo negativo', async () => {
    sesionAdmin('finanzas');
    api = apiLiquidacion({
      'POST /admin/liquidaciones': {
        liquidados: 3,
        ajustes: [
          ajuste({ estadoLiquidacion: 'liquidada', fechaLiquidacion: '2026-12-11T10:00:00-04:00' }),
          ajuste({ idAjuste: ABONO, idEmpresa: OTRA, empresa: 'Hogar Feliz', tipo: 'abono', montoCentavos: 10000, motivo: 'Bono por puntualidad', estadoLiquidacion: 'liquidada', fechaLiquidacion: '2026-12-11T10:00:00-04:00' }),
        ],
        empresas: [
          { idEmpresa: EMPRESA, pagos: 2, netoPagosCentavos: 30000, cargosCentavos: 50000, abonosCentavos: 0, totalCentavos: -20000 },
          { idEmpresa: OTRA, pagos: 1, netoPagosCentavos: 40000, cargosCentavos: 0, abonosCentavos: 10000, totalCentavos: 50000 },
        ],
      },
    });
    abrir('/admin/pagos');
    await screen.findByRole('checkbox', { name: 'Seleccionar pago de POP-1' });
    escoger();
    fireEvent.click(screen.getByRole('button', { name: 'Liquidar seleccionados (3)' }));

    const d = dialogo('Liquidar 3 pagos');
    const tabla = await within(d).findByRole('table', { name: 'Lo que se le paga a cada empresa' });
    // Los pendientes se leen en el servidor, por empresa, sin anular.
    expect(peticiones('GET', '/admin/ajustes').map((p) => p.consulta)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ idEmpresa: EMPRESA, estadoLiquidacion: 'por_liquidar', anulado: 'false' }),
        expect.objectContaining({ idEmpresa: OTRA, estadoLiquidacion: 'por_liquidar', anulado: 'false' }),
      ])
    );
    const brillante = within(tabla).getByText('Limpieza Brillante').closest('tr')!;
    expect(brillante).toHaveTextContent(formatCurrencyRD(-200));
    const feliz = within(tabla).getByText('Hogar Feliz').closest('tr')!;
    expect(feliz).toHaveTextContent(formatCurrencyRD(500));
    // Solo la que queda en negativo lleva la advertencia.
    const avisos = within(d).getAllByRole('alert');
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toHaveTextContent(`Limpieza Brillante: Poppins debe cobrar ${formatCurrencyRD(200)} a la empresa.`);
    expect(within(d).getByRole('list', { name: 'Ajustes que entran' })).toHaveTextContent('Bono por puntualidad');
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.click(within(d).getByRole('button', { name: 'Confirmar liquidación' }));
    await waitFor(() => expect(peticiones('POST', '/admin/liquidaciones')).toHaveLength(1));
    expect(peticiones('POST', '/admin/liquidaciones')[0].cuerpo).toEqual({ idsPago: [PAGO_1, PAGO_2, PAGO_3] });

    // El resultado muestra los números del servidor y los ajustes incluidos.
    const resultado = await screen.findByRole('region', { name: 'Liquidación registrada' });
    expect(within(resultado).getByRole('table', { name: 'Pagado a cada empresa' })).toHaveTextContent('Limpieza Brillante');
    expect(within(resultado).getByRole('alert')).toHaveTextContent(`Poppins debe cobrar ${formatCurrencyRD(200)} a la empresa.`);
    const incluidos = within(resultado).getByRole('list', { name: 'Ajustes incluidos' });
    expect(within(incluidos).getAllByRole('listitem')).toHaveLength(2);
  });

  it('sin saldo negativo no hay advertencia', async () => {
    sesionAdmin('superadmin');
    api = apiLiquidacion();
    abrir('/admin/pagos');
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Seleccionar pago de POP-3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Liquidar seleccionados (1)' }));
    const d = dialogo('Liquidar 1 pago');
    const tabla = await within(d).findByRole('table', { name: 'Lo que se le paga a cada empresa' });
    expect(within(tabla).getByText('Hogar Feliz').closest('tr')!).toHaveTextContent(formatCurrencyRD(500));
    expect(within(d).queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('PW-86 · La conciliación muestra los ajustes del día aparte', () => {
  it('con su estado, sin mezclarlos con los pagos revisados', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa({
      'GET /admin/pagos': ejemploPagina('GET', '/admin/pagos'),
      'GET /admin/pagos/conciliacion': ejemplo('GET', '/admin/pagos/conciliacion', {
        revisados: 4,
        diferencias: [],
        ajustes: [ajuste(), ajuste({ idAjuste: ABONO, tipo: 'abono', montoCentavos: 1000, anulado: true, motivo: 'Se creó por error' })],
      }),
    });
    abrir('/admin/pagos?vista=conciliacion');
    fireEvent.click(await screen.findByRole('button', { name: 'Consultar' }));
    const seccion = await screen.findByRole('region', { name: 'Ajustes del día' });
    const filas = within(seccion).getAllByRole('row').slice(1);
    expect(filas).toHaveLength(2);
    expect(filas[0]).toHaveTextContent('Por liquidar');
    expect(filas[1]).toHaveTextContent('Anulado');
    expect(screen.getByText('Pagos revisados').nextSibling).toHaveTextContent('4');
  });
});
