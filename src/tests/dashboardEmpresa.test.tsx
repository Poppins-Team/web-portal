/**
 * M02-V02 · Dashboard de la empresa: cada número sale de la API (la API falsa valida cada petición y respuesta
 * contra el contrato), cada mosaico lleva a su pantalla y un bloque que falla no tumba a los demás.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { useAuthStore } from '@/store/authStore';
import { useAvisosStore } from '@/features/cuenta-portal/avisosStore';
import { ErrorFalso, instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const HOY = '2026-12-14';
const RESERVA_A = uuid(201);
const RESERVA_B = uuid(202);
const SIN_ASIGNAR = [uuid(211), uuid(212), uuid(213)];
const CATEGORIA_PROFUNDA = uuid(221);
const CATEGORIA_EXPRESS = uuid(222);
const CATEGORIA_MUDANZA = uuid(223);

let api: ReturnType<typeof instalarApiFalsa> | null = null;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-14T15:00:00Z')); // lunes 14 de diciembre, 11:00 en Santo Domingo
  useAvisosStore.setState({ sinLeer: 2, error: false });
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
    <MemoryRouter initialEntries={['/empresa/dashboard']}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <DashboardView />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function sesionEmpresa(estado: 'certificada' | 'pendiente' = 'certificada') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'randy@brillante.do',
      nombres: 'Randy Alan',
      apellidos: 'Pérez',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado },
    } as never,
  });
}

const reservaAgenda = (sobre: Record<string, unknown>) => ({
  idReserva: RESERVA_A,
  codigo: 'POP-2122',
  estado: 'confirmada',
  fechaHora: `${HOY}T09:00:00-04:00`,
  categoria: 'Limpieza Profunda',
  sector: 'Ensanche Ozama',
  personal: { idPersonal: uuid(31), nombres: 'Carmen', apellidos: 'Duvalier' },
  ...sobre,
});

const agendaConDos = () =>
  ejemplo('GET', '/empresa/agenda', {
    vista: 'dia',
    cupos: [
      {
        idCupo: uuid(10),
        inicio: `${HOY}T09:00:00-04:00`,
        fin: `${HOY}T12:00:00-04:00`,
        capacidad: 3,
        ocupados: 2,
        libres: 1,
        reservas: [
          reservaAgenda({}),
          reservaAgenda({
            idReserva: RESERVA_B,
            codigo: 'POP-2133',
            categoria: 'Limpieza Express',
            sector: 'Villa Faro',
            fechaHora: `${HOY}T16:00:00-04:00`,
            personal: null,
          }),
        ],
      },
    ],
    sinAsignar: SIN_ASIGNAR.map((id, i) => reservaAgenda({ idReserva: id, codigo: `POP-30${i}`, personal: null })),
  });

const metricas = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/empresa/metricas', {
    serviciosPorCategoria: [
      { idCategoria: CATEGORIA_PROFUNDA, nombre: 'Limpieza Profunda', completados: 5 },
      { idCategoria: CATEGORIA_EXPRESS, nombre: 'Limpieza Express', completados: 2 },
      { idCategoria: CATEGORIA_MUDANZA, nombre: 'Limpieza por Mudanza', completados: 0 },
    ],
    ingresosBrutosCentavos: 2825000,
    ingresosNetosCentavos: 2401250,
    ticketPromedioCentavos: 403571,
    toleranciaPuntualidadMinutos: 15,
    puntualidad: { medidas: 7, aTiempo: 6, tasa: 0.857 },
    recompra: { hogares: 5, hogaresQueRepiten: 2, tasa: 0.4 },
    ...sobre,
  });

const reservasRecientes = () =>
  ejemploPagina('GET', '/empresa/reservas', {}, 6);

function apiEmpresa(sobre: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /empresa/agenda': agendaConDos(),
    'GET /empresa/metricas': metricas(),
    'GET /empresa/reservas': (p: PeticionRegistrada) =>
      p.consulta.requiereRevision === 'true'
        ? ejemploPagina('GET', '/empresa/reservas', { requiereRevision: true }, 1)
        : reservasRecientes(),
    'GET /empresa/perfil': ejemplo('GET', '/empresa/perfil', { calificacionPromedio: 4.8, totalResenas: 6 }),
    'GET /empresa/personal': ejemplo<Record<string, unknown>[]>('GET', '/empresa/personal').map((p, i) => ({
      ...p,
      idPersonal: uuid(40 + i),
      estadoVerificacion: 'aprobada',
    })),
    'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
    'GET /empresa/servicios': ejemplo('GET', '/empresa/servicios'),
    'GET /empresa/cupos': ejemploPagina('GET', '/empresa/cupos', {}, 5),
    ...sobre,
  });
}

const mosaico = (etiqueta: string) => screen.getByText(etiqueta, { selector: '.tl' }).closest('.tile') as HTMLElement;

describe('M02-V02 · Dashboard de la empresa', () => {
  it('pide la agenda de hoy y las métricas del mes en curso, y saluda con la fecha y el primer nombre', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir();
    expect(await screen.findByText('Lunes, 14 de diciembre de 2026 · Bienvenido, Randy')).toBeInTheDocument();
    await waitFor(() => expect(mosaico('Servicios hoy')).toHaveTextContent('2'));
    const agenda = api.peticiones.find((p) => p.ruta === '/empresa/agenda')!;
    expect(agenda.consulta).toMatchObject({ desde: '2026-12-14T00:00:00-04:00', vista: 'dia' });
    const mes = api.peticiones.find((p) => p.ruta === '/empresa/metricas')!;
    expect(mes.consulta.desde).toBe('2026-12-01T00:00:00-04:00');
    const revision = api.peticiones.filter((p) => p.ruta === '/empresa/reservas' && p.consulta.requiereRevision === 'true');
    expect(revision).toHaveLength(1);
    expect(revision[0].consulta.limite).toBe('1');
  });

  it('cada mosaico muestra el dato de la API y lleva a su pantalla', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir();
    await waitFor(() => expect(mosaico('Servicios hoy')).toHaveTextContent('2'));

    expect(mosaico('Servicios hoy')).toHaveTextContent('1 sin personal asignado');
    expect(mosaico('Servicios hoy')).toHaveAttribute('href', '/empresa/agenda');
    expect(mosaico('Reservas por asignar')).toHaveTextContent('3');
    expect(mosaico('Reservas por asignar')).toHaveAttribute('href', '/empresa/agenda');
    expect(mosaico('Ingresos del mes')).toHaveTextContent('RD$28,250.00');
    expect(mosaico('Ingresos del mes')).toHaveTextContent('RD$24,012.50 netos');
    expect(mosaico('Ingresos del mes')).toHaveAttribute('href', '/empresa/ingresos');
    expect(mosaico('Requieren revisión')).toHaveTextContent('1');
    expect(mosaico('Requieren revisión')).toHaveAttribute('href', '/empresa/reservas?requiereRevision=true');
    expect(mosaico('Calificación')).toHaveTextContent('4.8');
    expect(mosaico('Calificación')).toHaveTextContent('6 reseñas');
    expect(mosaico('Calificación')).toHaveAttribute('href', '/empresa/resenas');

    fireEvent.click(mosaico('Requieren revisión'));
    expect(await screen.findByTestId('url')).toHaveTextContent('/empresa/reservas?requiereRevision=true');
  });

  it('los botones del encabezado llevan a la agenda y a las reservas', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir();
    expect(await screen.findByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/empresa/agenda');
    expect(screen.getByRole('link', { name: 'Ver reservas' })).toHaveAttribute('href', '/empresa/reservas');
  });

  it('la tarjeta de categorías muestra el total, los porcentajes y la categoría líder', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir();
    const centro = await screen.findByText('completados');
    expect(centro.closest('.cs-c')).toHaveTextContent('7');
    const filas = Array.from(document.querySelectorAll('.cs-r'));
    expect(filas).toHaveLength(3);
    expect(filas[0]).toHaveTextContent('Limpieza Profunda');
    expect(filas[0]).toHaveTextContent('71%');
    expect(filas[1]).toHaveTextContent('29%');
    expect(filas[2]).toHaveTextContent('0%');
    expect(document.querySelector('.cs-n')).toHaveTextContent('Limpieza Profunda concentra 71% de los servicios del mes.');
    expect(screen.getByRole('link', { name: /Ver métricas/ })).toHaveAttribute('href', '/empresa/metricas');
  });

  it('sin servicios en el mes la tarjeta muestra 0 y no menciona una categoría líder', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/metricas': metricas({
        serviciosPorCategoria: [{ idCategoria: CATEGORIA_PROFUNDA, nombre: 'Limpieza Profunda', completados: 0 }],
      }),
    });
    abrir();
    const centro = await screen.findByText('completados');
    expect(centro.closest('.cs-c')).toHaveTextContent('0');
    expect(document.querySelector('.cs-n')).toBeNull();
  });

  it('indicadores del mes: anillos, ticket promedio y una puntualidad de 0 % no se muestra como «—»', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/metricas': metricas({ puntualidad: { medidas: 3, aTiempo: 0, tasa: 0 } }),
    });
    abrir();
    const puntualidad = (await screen.findByText('Puntualidad')).closest('.ind') as HTMLElement;
    expect(puntualidad.querySelector('.ring')).toHaveTextContent('0%');
    expect(puntualidad).toHaveTextContent('0 de 3 llegadas a tiempo (±15 min)');
    const recompra = screen.getByText('Hogares que repiten').closest('.ind') as HTMLElement;
    expect(recompra.querySelector('.ring')).toHaveTextContent('40%');
    expect(recompra).toHaveTextContent('2 de 5 hogares');
    expect(screen.getByText('Ticket promedio por reserva pagada').closest('.ind')).toHaveTextContent('RD$4,035.71');
  });

  it('panel de atención: las cuatro filas con su cantidad y su enlace', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/personal': ejemplo<Record<string, unknown>[]>('GET', '/empresa/personal').flatMap((p) => [
        { ...p, idPersonal: uuid(51), estadoVerificacion: 'pendiente' },
        { ...p, idPersonal: uuid(52), estadoVerificacion: 'rechazada' },
        { ...p, idPersonal: uuid(53), estadoVerificacion: 'aprobada' },
      ]),
    });
    abrir();
    const fila = (texto: string) => screen.getByText(texto).closest('a') as HTMLElement;
    await waitFor(() => expect(fila('Personal con verificación pendiente o rechazada')).toHaveTextContent('2'));
    expect(fila('Reservas sin personal asignado')).toHaveTextContent('3');
    expect(fila('Reservas sin personal asignado')).toHaveAttribute('href', '/empresa/agenda');
    expect(fila('Reservas que requieren revisión')).toHaveTextContent('1');
    expect(fila('Reservas que requieren revisión')).toHaveAttribute('href', '/empresa/reservas?requiereRevision=true');
    expect(fila('Personal con verificación pendiente o rechazada')).toHaveAttribute('href', '/empresa/personal');
    expect(fila('Avisos sin leer')).toHaveTextContent('2');
    expect(fila('Avisos sin leer')).toHaveAttribute('href', '/empresa/avisos');
  });

  it('agenda del día: hora, servicio, código, sector, personal y estado de cada reserva', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir();
    const dia = document.querySelector('.agenda-day') ?? (await waitFor(() => {
      const e = document.querySelector('.agenda-day');
      expect(e).not.toBeNull();
      return e;
    }));
    const filas = Array.from(dia!.querySelectorAll('a.agi'));
    expect(filas).toHaveLength(2);
    expect(filas[0]).toHaveTextContent('09:00 a. m.');
    expect(filas[0]).toHaveTextContent('Limpieza Profunda · POP-2122');
    expect(filas[0]).toHaveTextContent('Ensanche Ozama · Carmen Duvalier');
    expect(filas[0]).toHaveTextContent('Confirmada');
    expect(filas[0]).toHaveAttribute('href', `/empresa/reservas/${RESERVA_A}`);
    expect(filas[1]).toHaveTextContent('04:00 p. m.');
    expect(filas[1].querySelector('.t-bad')).toHaveTextContent('Sin personal');
  });

  it('sin servicios hoy: la agenda dice que no hay servicios, pero el resto del dashboard sigue', async () => {
    sesionEmpresa();
    api = apiEmpresa({ 'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda', { vista: 'dia', cupos: [], sinAsignar: [] }) });
    abrir();
    expect(await screen.findByText('No hay servicios programados para hoy')).toBeInTheDocument();
    expect(mosaico('Servicios hoy')).toHaveTextContent('0');
    expect(screen.getByText('Panel de atención')).toBeInTheDocument();
    expect(screen.getByText('Reservas recientes')).toBeInTheDocument();
  });

  it('reservas recientes: columnas del diseño, personal sin asignar y enlace «Ver»', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/reservas': (p: PeticionRegistrada) =>
        p.consulta.requiereRevision === 'true'
          ? ejemploPagina('GET', '/empresa/reservas', {}, 1)
          : {
              ...ejemploPagina('GET', '/empresa/reservas', {}, 2),
              elementos: [
                {
                  ...ejemploPagina<Record<string, unknown>>('GET', '/empresa/reservas').elementos[0],
                  idReserva: RESERVA_A,
                  codigo: 'POP-2135',
                  estado: 'en_camino',
                  fechaHora: '2026-12-18T10:00:00-04:00',
                  categoria: 'Limpieza Express',
                  sector: 'Ensanche Ozama',
                  personal: null,
                  totalCentavos: 220000,
                },
                {
                  ...ejemploPagina<Record<string, unknown>>('GET', '/empresa/reservas').elementos[0],
                  idReserva: RESERVA_B,
                  codigo: 'POP-2131',
                  estado: 'confirmada',
                  fechaHora: '2026-12-17T09:00:00-04:00',
                  categoria: 'Limpieza Profunda',
                  sector: 'Los Frailes',
                  personal: { idPersonal: uuid(31), nombres: 'Carmen', apellidos: 'Duvalier' },
                  totalCentavos: 450000,
                },
              ],
            },
    });
    abrir();
    const tarjeta = (await screen.findByText('Reservas recientes')).closest('section') as HTMLElement;
    const tabla = await within(tarjeta).findByRole('table');
    expect(Array.from(tabla.querySelectorAll('th')).map((th) => th.textContent)).toEqual([
      'Reserva',
      'Servicio',
      'Fecha',
      'Zona',
      'Personal asignado',
      'Estado',
      'Monto',
      '',
    ]);
    const filas = tabla.querySelectorAll('tbody tr');
    expect(filas[0]).toHaveTextContent('POP-2135');
    expect(filas[0]).toHaveTextContent('18 dic 2026 · 10:00 a. m.');
    expect(filas[0]).toHaveTextContent('Sin asignar');
    expect(filas[0]).toHaveTextContent('En camino');
    expect(filas[0]).toHaveTextContent('RD$2,200.00');
    expect(filas[1]).toHaveTextContent('Carmen Duvalier');
    expect(filas[1]).toHaveTextContent('RD$4,500.00');
    expect(within(filas[0] as HTMLElement).getByRole('link', { name: /Ver/ })).toHaveAttribute('href', `/empresa/reservas/${RESERVA_A}`);
    expect(tarjeta.querySelector('.tfoot')).toHaveTextContent('2 reservas');
    fireEvent.click(filas[1]);
    expect(await screen.findByTestId('url')).toHaveTextContent(`/empresa/reservas/${RESERVA_B}`);
  });

  it('si fallan las métricas solo se afectan sus bloques y «Reintentar» recupera el dato', async () => {
    sesionEmpresa();
    let metricasListas = false;
    api = apiEmpresa({
      'GET /empresa/metricas': () => (metricasListas ? metricas() : new ErrorFalso(500, 'error_interno', 'Falla temporal')),
    });
    abrir();
    await waitFor(() => expect(mosaico('Ingresos del mes')).toHaveTextContent('—'));
    expect(within(mosaico('Ingresos del mes')).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    // Los demás bloques siguen funcionando y no muestran ceros por el fallo.
    await waitFor(() => expect(mosaico('Servicios hoy')).toHaveTextContent('2'));
    expect(mosaico('Calificación')).toHaveTextContent('4.8');
    expect(screen.getAllByRole('button', { name: 'Reintentar' }).length).toBeGreaterThanOrEqual(3);
    expect(document.querySelector('.cshare')).toBeNull();
    expect(screen.queryByText('Puntualidad')).not.toBeInTheDocument();

    metricasListas = true;
    fireEvent.click(within(mosaico('Ingresos del mes')).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(mosaico('Ingresos del mes')).toHaveTextContent('RD$28,250.00'));
    expect(await screen.findByText('Puntualidad')).toBeInTheDocument();
  });

  it('si falla la agenda, «Agenda del día» muestra el error y no «no hay servicios»', async () => {
    sesionEmpresa();
    api = apiEmpresa({ 'GET /empresa/agenda': new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    abrir();
    const tarjeta = (await screen.findByText('Agenda del día')).closest('section') as HTMLElement;
    expect(await within(tarjeta).findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByText('No hay servicios programados para hoy')).not.toBeInTheDocument();
    expect(mosaico('Servicios hoy')).toHaveTextContent('—');
    expect(screen.getByText('Reservas sin personal asignado').closest('a')).toHaveTextContent('—');
  });

  it('una empresa nueva ve «Primeros pasos» arriba de los mosaicos', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/zonas': [],
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [],
      'GET /empresa/cupos': ejemploPagina('GET', '/empresa/cupos', {}, 0),
    });
    abrir();
    const pasos = await screen.findByRole('region', { name: 'Primeros pasos' });
    expect(pasos).toHaveTextContent('0 de 4 listos');
    const primerMosaico = mosaico('Servicios hoy');
    expect(pasos.compareDocumentPosition(primerMosaico) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('con todo configurado «Primeros pasos» desaparece', async () => {
    sesionEmpresa();
    api = apiEmpresa({
      'GET /empresa/zonas': ejemplo('GET', '/empresa/zonas'),
      'GET /empresa/servicios': [
        { idCategoria: CATEGORIA_PROFUNDA, nombre: 'Limpieza Profunda', precioCentavos: 450000, duracionMinutos: 180, activo: true },
      ],
    });
    abrir();
    await waitFor(() => expect(mosaico('Servicios hoy')).toHaveTextContent('2'));
    await waitFor(() => expect(api!.peticiones.filter((p) => p.ruta === '/empresa/cupos')).toHaveLength(1));
    expect(screen.queryByRole('region', { name: 'Primeros pasos' })).not.toBeInTheDocument();
  });
});
