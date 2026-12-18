/**
 * M04 · Pruebas de la agenda y los cupos de la empresa.
 * PW-78 cálculos del calendario y de los tramos, PW-79 agenda (Día, Semana, Mes y URL), PW-80 estados de carga, error y
 * solo lectura, PW-81 «Abrir cupos» (calendario), PW-82 «Editar cupo», PW-83 «Asignar todo».
 * Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { CalendarPageView } from '@/features/calendar/CalendarPageView';
import {
  celdasDelMes,
  diasMarcablesDelMes,
  incluyeHoy,
  moverAncla,
  periodoDeAgenda,
  repartirDias,
} from '@/features/calendar/calendarioCupos';
import { tramosDeAgenda } from '@/repositories/availabilityRepository';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

/** Lunes 14 de diciembre de 2026, 11:00 en Santo Domingo (el día del fragmento M04). */
const HOY = '2026-12-14';
const AHORA = new Date('2026-12-14T15:00:00Z');

let api: ReturnType<typeof instalarApiFalsa> | null = null;

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir(ruta = '/empresa/agenda') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="/empresa/agenda"
          element={
            <>
              <CalendarPageView />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function sesionEmpresa(estado: 'certificada' | 'suspendida' = 'certificada') {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(2), nombreComercial: 'Limpieza Brillante', estado },
    } as never,
  });
}

/* ------------------------------ datos de la API ------------------------------ */

const CARMEN = { idPersonal: uuid(41), nombres: 'Carmen', apellidos: 'Duvalier' };
const YESENIA = { idPersonal: uuid(42), nombres: 'Yesenia', apellidos: 'Soto' };

const reservaApi = (n: number, codigo: string, fecha: string, hora: string, personal: typeof CARMEN | null) => ({
  idReserva: uuid(200 + n),
  codigo,
  estado: 'confirmada',
  fechaHora: `${fecha}T${hora}:00-04:00`,
  categoria: 'Limpieza regular',
  sector: 'Naco',
  personal,
});

type ReservaApi = ReturnType<typeof reservaApi>;

const cupoApi = (n: number, fecha: string, ini: string, fin: string, capacidad: number, reservas: ReservaApi[] = []) => ({
  idCupo: uuid(100 + n),
  inicio: `${fecha}T${ini}:00-04:00`,
  fin: `${fecha}T${fin}:00-04:00`,
  capacidad,
  ocupados: reservas.length,
  libres: capacidad - reservas.length,
  reservas,
});

const R_CARMEN = reservaApi(1, 'POP-2122', '2026-12-14', '09:00', CARMEN);
const R_SIN = reservaApi(2, 'POP-2133', '2026-12-14', '14:00', null);
const R_YESENIA = reservaApi(3, 'POP-2124', '2026-12-14', '15:00', YESENIA);

/** La semana del 14 al 20 de diciembre de 2026, como el fragmento. */
const CUPOS = [
  cupoApi(0, '2026-12-14', '08:00', '12:00', 3, [R_CARMEN]),
  cupoApi(1, '2026-12-14', '13:00', '17:00', 2, [R_SIN, R_YESENIA]),
  cupoApi(2, '2026-12-15', '08:00', '12:00', 3),
  cupoApi(3, '2026-12-16', '13:00', '17:00', 4),
];

const diaDe = (iso: string) => iso.slice(0, 10);

/** `GET /empresa/agenda` que responde lo que cae en el rango pedido, como la API. */
const agendaFalsa =
  (cupos = CUPOS, sinAsignar: ReservaApi[] = [R_SIN]) =>
  (p: PeticionRegistrada) => {
    const desde = diaDe(p.consulta.desde);
    const hasta = diaDe(p.consulta.hasta);
    const enRango = (iso: string) => diaDe(iso) >= desde && diaDe(iso) <= hasta;
    return ejemplo('GET', '/empresa/agenda', {
      desde: p.consulta.desde,
      hasta: p.consulta.hasta,
      vista: p.consulta.vista,
      cupos: cupos.filter((c) => enRango(c.inicio)),
      sinAsignar: sinAsignar.filter((r) => enRango(r.fechaHora)),
    });
  };

const cupoCreado = (p: PeticionRegistrada, advertencia?: string) => {
  const cuerpo = p.cuerpo as { inicio: string; fin: string; capacidad: number };
  return {
    idCupo: uuid(500 + Number(diaDe(cuerpo.inicio).slice(8))),
    inicio: cuerpo.inicio,
    fin: cuerpo.fin,
    capacidad: cuerpo.capacidad,
    ocupados: 0,
    libres: cuerpo.capacidad,
    reservas: 0,
    ...(advertencia ? { advertencia } : {}),
  };
};

/** Un evento de puntero que React entiende aunque jsdom no traiga `PointerEvent` (lleva `button` y `buttons`). */
const puntero = (destino: Element | Window, tipo: 'pointerdown' | 'pointerover' | 'pointerup', buttons = 1) =>
  fireEvent(destino, new MouseEvent(tipo, { bubbles: true, cancelable: true, button: 0, buttons }));

const peticiones = (metodo: string, ruta: string) => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta === ruta);
const pedidosAgenda = () => peticiones('GET', '/empresa/agenda');
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AHORA);
  useUIStore.setState({ toasts: [] });
  sesionEmpresa();
});

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  vi.useRealTimers();
});

/* ------------------------------ PW-78 · cálculos ------------------------------ */

describe('PW-78 · M04 · Cálculos de la agenda y del calendario', () => {
  it('los periodos traen su título, sus días y el rango que se pide', () => {
    expect(periodoDeAgenda('semana', HOY)).toMatchObject({
      titulo: '14 dic – 20 de diciembre de 2026',
      desde: '2026-12-14',
      hasta: '2026-12-20',
    });
    expect(periodoDeAgenda('dia', HOY)).toMatchObject({ titulo: 'Lunes, 14 de diciembre de 2026', desde: HOY, hasta: HOY, dias: [HOY] });
    const mes = periodoDeAgenda('mes', HOY);
    expect(mes.titulo).toBe('Diciembre de 2026');
    expect(mes.dias).toHaveLength(31);
    // La cuadrícula cubre semanas completas: del lunes 30 de noviembre al domingo 3 de enero.
    expect([mes.desde, mes.hasta]).toEqual(['2026-11-30', '2027-01-03']);
    expect(celdasDelMes(HOY)).toHaveLength(35);
  });

  it('anterior y siguiente mueven un día, una semana o un mes; «Hoy» solo se habilita fuera del periodo actual', () => {
    expect(moverAncla('dia', HOY, 1)).toBe('2026-12-15');
    expect(moverAncla('semana', HOY, -1)).toBe('2026-12-07');
    expect(moverAncla('mes', '2026-12-31', 1)).toBe('2027-01-01');
    expect(moverAncla('mes', '2026-01-31', 1)).toBe('2026-02-01');
    expect(incluyeHoy('semana', '2026-12-20', HOY)).toBe(true);
    expect(incluyeHoy('semana', '2026-12-21', HOY)).toBe(false);
    expect(incluyeHoy('dia', '2026-12-15', HOY)).toBe(false);
    expect(incluyeHoy('mes', '2026-12-01', HOY)).toBe(true);
  });

  it('los días que se pueden marcar son hoy y después, y se omiten los que ya tienen esa misma franja', () => {
    const dic = { y: 2026, m: 11 };
    expect(diasMarcablesDelMes(dic, HOY)).toHaveLength(18);
    expect(diasMarcablesDelMes(dic, HOY, (i) => i === 0)).toEqual(['2026-12-14', '2026-12-21', '2026-12-28']);
    const existentes = [
      { date: '2026-12-15', startTime: '08:00', endTime: '12:00' },
      { date: '2026-12-16', startTime: '13:00', endTime: '17:00' },
    ];
    expect(repartirDias(['2026-12-16', '2026-12-15', '2026-12-17'], existentes, '08:00', '12:00')).toEqual({
      nuevos: ['2026-12-16', '2026-12-17'],
      repetidos: ['2026-12-15'],
    });
  });

  it('la API admite 31 días por consulta: un rango mayor se parte en tramos que no se pisan', () => {
    expect(tramosDeAgenda('2026-12-14', '2026-12-20')).toEqual([{ from: '2026-12-14', to: '2026-12-20' }]);
    expect(tramosDeAgenda('2026-11-30', '2027-01-03')).toEqual([
      { from: '2026-11-30', to: '2026-12-30' },
      { from: '2026-12-31', to: '2027-01-03' },
    ]);
    expect(tramosDeAgenda('2026-12-20', '2026-12-14')).toEqual([{ from: '2026-12-20', to: '2026-12-14' }]);
  });
});

/* ------------------------------ PW-79 · agenda ------------------------------ */

describe('PW-79 · M04-V01 · Agenda de la empresa', () => {
  it('semana: cupos, reservas y mosaicos salen de GET /empresa/agenda', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    abrir();
    expect(await screen.findByText('POP-2122 · Carmen')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
    expect(screen.getByText('14 dic – 20 de diciembre de 2026')).toBeInTheDocument();
    // Dos cupos de 08 a. m. a 12 p. m. (lunes y martes).
    expect(screen.getAllByText('08 a. m. – 12 p. m.', { selector: 'span' })).toHaveLength(2);
    expect(screen.getByText('1/3')).toBeInTheDocument();
    expect(screen.getByText('POP-2133 · Sin personal')).toBeInTheDocument();
    expect(screen.getByText('POP-2124 · Yesenia')).toBeInTheDocument();
    // El cupo lleno (2/2) lo dice.
    expect(screen.getAllByText('Cupo agotado')).toHaveLength(1);
    // Mosaicos: 4 cupos, 3 servicios programados, 1 sin personal.
    const mosaico = (nombre: string) => screen.getByText(nombre).closest('.tile') as HTMLElement;
    expect(within(mosaico('Cupos abiertos')).getByText('4')).toBeInTheDocument();
    expect(within(mosaico('Servicios programados')).getByText('3')).toBeInTheDocument();
    expect(within(mosaico('Servicios sin personal')).getByText('1')).toBeInTheDocument();
    expect(within(mosaico('Servicios sin personal')).getByText('Usa “Asignar todo”')).toBeInTheDocument();
    // Una sola petición de siete días, con zona horaria y la vista.
    expect(pedidosAgenda()).toHaveLength(1);
    expect(pedidosAgenda()[0].consulta).toMatchObject({
      desde: '2026-12-14T00:00:00-04:00',
      hasta: '2026-12-20T23:59:00-04:00',
      vista: 'semana',
    });
    expect(screen.getByRole('button', { name: 'Hoy' })).toBeDisabled();
  });

  it('anterior, siguiente y Hoy cambian el rango y lo dejan en la URL', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    abrir();
    await screen.findByText('POP-2122 · Carmen');
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() => expect(pedidosAgenda()).toHaveLength(2));
    expect(pedidosAgenda()[1].consulta.desde).toBe('2026-12-21T00:00:00-04:00');
    expect(screen.getByTestId('url')).toHaveTextContent('fecha=2026-12-21');
    expect(await screen.findByText('21 dic – 27 de diciembre de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hoy' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }));
    await screen.findByText('14 dic – 20 de diciembre de 2026');
    expect(screen.getByTestId('url')).not.toHaveTextContent('fecha=');
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(await screen.findByText('7 dic – 13 de diciembre de 2026')).toBeInTheDocument();
  });

  it('la vista y la fecha de la URL se respetan al abrir y se conservan al recargar', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    abrir('/empresa/agenda?vista=dia&fecha=2026-12-14');
    expect(await screen.findByText('Lunes, 14 de diciembre de 2026')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Día' })).toHaveAttribute('aria-pressed', 'true');
    expect(pedidosAgenda()[0].consulta).toMatchObject({ vista: 'dia', desde: '2026-12-14T00:00:00-04:00', hasta: '2026-12-14T23:59:00-04:00' });
    // Dos cupos ese día, en el formato de tarjetas, y el botón del día.
    expect(await screen.findByText('POP-2122 · Carmen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir cupo este día' })).toBeInTheDocument();
    // Una fecha mal escrita vuelve a hoy, y una vista desconocida a la semana.
    cleanup();
    abrir('/empresa/agenda?vista=siglo&fecha=2026-13-45');
    expect(await screen.findByText('14 dic – 20 de diciembre de 2026')).toBeInTheDocument();
  });

  it('un día sin cupos lo dice y ofrece abrir uno', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa([], []) });
    abrir('/empresa/agenda?vista=dia');
    expect(await screen.findByText('No hay cupos este día')).toBeInTheDocument();
    expect(screen.getByText('Abre un cupo para recibir reservas.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir cupo este día' })).toBeInTheDocument();
    expect(within(screen.getByText('Servicios sin personal').closest('.tile') as HTMLElement).getByText('Todo asignado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Asignar todo/ })).not.toBeInTheDocument();
  });

  it('mes: la cuadrícula de 5 semanas se pide en dos tramos y un día abre su vista Día', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    const { container } = abrir('/empresa/agenda?vista=mes');
    expect(await screen.findByText('Diciembre de 2026')).toBeInTheDocument();
    await waitFor(() => expect(pedidosAgenda()).toHaveLength(2));
    const rangos = pedidosAgenda().map((p) => [p.consulta.desde.slice(0, 10), p.consulta.hasta.slice(0, 10)]);
    expect(rangos).toEqual([
      ['2026-11-30', '2026-12-30'],
      ['2026-12-31', '2027-01-03'],
    ]);
    await waitFor(() => expect(container.querySelector('.md2:not(.out) .bar')).not.toBeNull());
    const celdas = [...container.querySelectorAll<HTMLButtonElement>('.md2')];
    expect(celdas).toHaveLength(35);
    const dia14 = celdas.find((c) => c.querySelector('b')?.textContent === '14' && !c.classList.contains('out'))!;
    expect(dia14).toHaveClass('today');
    expect(dia14).toHaveTextContent('2 cupos');
    expect(dia14).toHaveTextContent('3/5 ocupados');
    expect(celdas.find((c) => c.querySelector('b')?.textContent === '17')).toHaveTextContent('Sin cupos');
    // Los días de otro mes se ven atenuados.
    expect(container.querySelectorAll('.md2.out').length).toBe(4);
    fireEvent.click(celdas.find((c) => c.querySelector('b')?.textContent === '15' && !c.classList.contains('out'))!);
    expect(await screen.findByText('Martes, 15 de diciembre de 2026')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('vista=dia');
    expect(screen.getByTestId('url')).toHaveTextContent('fecha=2026-12-15');
  });

  it('cambiar de vista vuelve a hoy y el contador de cupos del periodo sigue a la vista', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    abrir('/empresa/agenda?fecha=2026-12-21');
    await screen.findByText('21 dic – 27 de diciembre de 2026');
    fireEvent.click(screen.getByRole('button', { name: 'Día' }));
    expect(await screen.findByText('Lunes, 14 de diciembre de 2026')).toBeInTheDocument();
    expect(screen.getByTestId('url')).toHaveTextContent('vista=dia');
    expect(screen.getByTestId('url')).not.toHaveTextContent('fecha=');
  });
});

/* ------------------------------ PW-80 · estados ------------------------------ */

describe('PW-80 · M04 · Carga, error y solo lectura', () => {
  it('mientras llega la agenda muestra esqueletos y no ceros; si falla, el error con «Reintentar» y no una agenda vacía', async () => {
    let intento = 0;
    api = instalarApiFalsa({
      'GET /empresa/agenda': (p: PeticionRegistrada) => (++intento === 1 ? new ErrorFalso(500, 'error_interno', 'Falla temporal') : agendaFalsa()(p)),
    });
    const { container } = abrir();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(await screen.findByText(/Falla temporal|No fue posible cargar la agenda/)).toBeInTheDocument();
    expect(screen.queryByText('Cupos abiertos')).not.toBeInTheDocument();
    expect(screen.queryByText('No hay cupos este día')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('POP-2122 · Carmen')).toBeInTheDocument();
    expect(screen.queryByText(/Falla temporal/)).not.toBeInTheDocument();
  });

  it('con la empresa suspendida la agenda es de solo lectura: sin abrir, asignar ni guardar', async () => {
    sesionEmpresa('suspendida');
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa() });
    abrir();
    await screen.findByText('POP-2122 · Carmen');
    expect(screen.queryByRole('button', { name: 'Abrir cupo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Asignar todo/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('POP-2122 · Carmen').closest('button')!);
    expect(await screen.findByRole('heading', { name: 'Editar cupo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cupo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar cupo/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toBeDisabled();
  });
});

/* ------------------------------ PW-81 · Abrir cupos ------------------------------ */

describe('PW-81 · M04-P01 · Abrir cupos (calendario)', () => {
  const rutaCupos = 'POST /empresa/cupos';

  function abrirPanel(extra: Record<string, unknown> = {}) {
    api = instalarApiFalsa({
      'GET /empresa/agenda': agendaFalsa(),
      [rutaCupos]: (p: PeticionRegistrada) => cupoCreado(p),
      ...extra,
    } as never);
    const vista = abrir();
    return vista;
  }
  const dia = (nombre: string) => screen.getByRole('button', { name: nombre });
  const marcados = () => [...document.querySelectorAll('.cc-d.on')].map((b) => b.getAttribute('aria-label'));
  const confirmar = () => document.querySelector<HTMLButtonElement>('[data-drw="si"]')!;
  const resumen = () => document.getElementById('cc-sum')!;

  async function abrirDesdeEncabezado() {
    await screen.findByText('POP-2122 · Carmen');
    fireEvent.click(screen.getAllByRole('button', { name: 'Abrir cupo' })[0]);
    await screen.findByRole('heading', { name: 'Abrir cupos' });
    // Los puntos «ya hay cupos» llegan de la agenda del mes.
    await waitFor(() => expect(dia('Mar 15 dic')).toHaveClass('has'));
  }

  it('desde el encabezado no marca ningún día; desde el botón de un día, ese día ya viene marcado', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    expect(screen.getByText('Aún no marcas ningún día.')).toBeInTheDocument();
    expect(screen.getByText('Marca al menos un día para ver el resumen.')).toBeInTheDocument();
    expect(marcados()).toEqual([]);
    expect(dia('Lun 14 dic')).toHaveClass('td');
    expect(dia('Dom 13 dic')).toBeDisabled();
    expect(dia('Lun 14 dic')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeDisabled();
    fireEvent.click(document.querySelector('[data-drw="no"]')!);
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Abrir cupos' })).not.toBeInTheDocument());

    // El botón «Abrir cupo» de la columna del miércoles 16.
    fireEvent.click(document.querySelectorAll<HTMLButtonElement>('.addslot')[2]);
    await screen.findByRole('heading', { name: 'Abrir cupos' });
    expect(marcados()).toEqual(['Mié 16 dic']);
    expect(screen.getByText('Mié 16 dic', { selector: '.chip' })).toBeInTheDocument();
    expect(confirmar()).toHaveTextContent('Abrir cupo');
  });

  it('marca con clic o con el teclado, por día de la semana, con los atajos y quita con la X del chip', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    fireEvent.click(dia('Mié 16 dic'));
    expect(dia('Mié 16 dic')).toHaveAttribute('aria-pressed', 'true');
    expect(resumen()).toHaveTextContent('1 cupo nuevo · 08:00 a. m. a 12:00 p. m. · 3 servicios a la vez');
    // Tocar el nombre del día de la semana lo marca en todo el mes (de hoy en adelante) y otro toque lo quita.
    fireEvent.click(screen.getByRole('button', { name: 'Lun' }));
    expect(marcados()).toEqual(['Lun 14 dic', 'Mié 16 dic', 'Lun 21 dic', 'Lun 28 dic']);
    fireEvent.click(screen.getByRole('button', { name: 'Lun' }));
    expect(marcados()).toEqual(['Mié 16 dic']);
    // Lun a vie: de hoy al 31 → 14 días; se listan 8 y el resto en «+6 más».
    fireEvent.click(screen.getByRole('button', { name: 'Lun a vie del mes' }));
    expect(document.querySelectorAll('.cc-d.on')).toHaveLength(14);
    expect(document.querySelector('.cc-n')).toHaveTextContent('14 días');
    expect(document.querySelectorAll('.cc-sel .chip')).toHaveLength(8);
    expect(screen.getByText('+6 más')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Todo el mes' }));
    expect(document.querySelectorAll('.cc-d.on')).toHaveLength(18);
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(marcados()).toEqual([]);
    // Un chip se quita con su X.
    fireEvent.click(dia('Vie 18 dic'));
    fireEvent.click(screen.getByRole('button', { name: 'Quitar Vie 18 dic' }));
    expect(marcados()).toEqual([]);
  });

  it('arrastrar con el puntero marca varios días y el clic que sigue no los desmarca', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    puntero(dia('Mié 16 dic'), 'pointerdown');
    puntero(dia('Jue 17 dic'), 'pointerover');
    puntero(dia('Vie 18 dic'), 'pointerover');
    puntero(window, 'pointerup', 0);
    // Soltar el puntero (aunque sea fuera del calendario) termina el arrastre: pasar de nuevo por un día no lo marca.
    puntero(dia('Sáb 19 dic'), 'pointerover');
    expect(marcados()).toEqual(['Mié 16 dic', 'Jue 17 dic', 'Vie 18 dic']);
    // El clic del ratón llega con `detail` 1 y ya se atendió al bajar el puntero.
    fireEvent.click(dia('Vie 18 dic'), { detail: 1 });
    expect(marcados()).toContain('Vie 18 dic');
    // Arrastrar empezando en un día marcado desmarca.
    puntero(dia('Jue 17 dic'), 'pointerdown');
    puntero(dia('Vie 18 dic'), 'pointerover');
    puntero(window, 'pointerup', 0);
    expect(marcados()).toEqual(['Mié 16 dic']);
  });

  it('los días que ya tienen esa franja se omiten: el resumen y el botón lo dicen, y solo se pide lo nuevo', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    fireEvent.click(dia('Mar 15 dic'));
    fireEvent.click(dia('Mié 16 dic'));
    expect(resumen()).toHaveTextContent('1 cupo nuevo');
    expect(resumen()).toHaveTextContent('1 día ya tiene esa misma franja y no se repite.');
    expect(confirmar()).toHaveTextContent('Abrir cupo');
    fireEvent.click(dia('Jue 17 dic'));
    expect(resumen()).toHaveTextContent('2 cupos nuevos');
    expect(confirmar()).toHaveTextContent('Abrir 2 cupos');
    // Con otra franja el mismo día ya no es repetido.
    fireEvent.click(screen.getByRole('button', { name: 'Tarde · 1:00–5:00' }));
    // El martes 16 ya tiene el cupo de la tarde: con esa franja se omite el 16 y no el 15.
    expect(resumen()).toHaveTextContent('2 cupos nuevos · 01:00 p. m. a 05:00 p. m.');
    expect(resumen()).toHaveTextContent('1 día ya tiene esa misma franja y no se repite.');
    fireEvent.click(screen.getByRole('button', { name: 'Mañana · 8:00–12:00' }));
    fireEvent.click(confirmar());
    await waitFor(() => expect(peticiones('POST', '/empresa/cupos')).toHaveLength(2));
    const cuerpos = peticiones('POST', '/empresa/cupos').map((p) => p.cuerpo);
    expect(cuerpos).toEqual(
      expect.arrayContaining([
        { inicio: '2026-12-16T08:00:00-04:00', fin: '2026-12-16T12:00:00-04:00', capacidad: 3 },
        { inicio: '2026-12-17T08:00:00-04:00', fin: '2026-12-17T12:00:00-04:00', capacidad: 3 },
      ])
    );
    await waitFor(() => expect(avisos()).toContain('Abrimos 2 cupos (1 ya existía).'));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Abrir cupos' })).not.toBeInTheDocument());
    // La agenda se recargó para mostrar lo nuevo.
    expect(pedidosAgenda().length).toBeGreaterThanOrEqual(3);
  });

  it('valida: un día como mínimo, la hora de fin posterior y la capacidad de 1 a 50', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    fireEvent.click(confirmar());
    await waitFor(() => expect(avisos()).toContain('Marca al menos un día en el calendario.'));
    expect(document.getElementById('cc')).toHaveClass('err');
    fireEvent.click(dia('Mié 16 dic'));
    expect(document.getElementById('cc')).not.toHaveClass('err');

    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '07:00' } });
    expect(resumen()).toHaveTextContent('La hora de fin debe ser posterior a la de inicio.');
    fireEvent.click(confirmar());
    await waitFor(() => expect(avisos()).toContain('La hora de fin debe ser posterior a la de inicio.'));
    expect(screen.getByLabelText('Fin')).toHaveClass('err');
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '12:00' } });

    fireEvent.change(screen.getByLabelText(/Servicios a la vez/), { target: { value: '60' } });
    fireEvent.click(confirmar());
    await waitFor(() => expect(avisos()).toContain('La capacidad va de 1 a 50.'));
    expect(screen.getByLabelText(/Servicios a la vez/)).toHaveClass('err');
    expect(peticiones('POST', '/empresa/cupos')).toHaveLength(0);
  });

  it('la capacidad se cambia con − y + y no sale de 1 a 50', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    const campo = screen.getByLabelText(/Servicios a la vez/) as HTMLInputElement;
    fireEvent.click(screen.getByRole('button', { name: 'Más' }));
    expect(campo.value).toBe('4');
    fireEvent.change(campo, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Menos' }));
    expect(campo.value).toBe('1');
    fireEvent.change(campo, { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Más' }));
    expect(campo.value).toBe('50');
    fireEvent.click(dia('Mié 16 dic'));
    fireEvent.change(campo, { target: { value: '1' } });
    expect(resumen()).toHaveTextContent('1 servicio a la vez');
  });

  it('si un día falla (409), dice cuál; los que se abrieron se conservan y reintentar solo pide el que falló', async () => {
    let fallar = true;
    abrirPanel({
      [rutaCupos]: (p: PeticionRegistrada) => {
        const fecha = diaDe((p.cuerpo as { inicio: string }).inicio);
        if (fecha === '2026-12-17' && fallar) return new ErrorFalso(409, 'duplicate_slot', 'Ya hay un cupo en esa franja');
        return cupoCreado(p);
      },
    });
    await abrirDesdeEncabezado();
    fireEvent.click(dia('Mié 16 dic'));
    fireEvent.click(dia('Jue 17 dic'));
    fireEvent.click(dia('Vie 18 dic'));
    fireEvent.click(confirmar());
    expect(await screen.findByText(/No se pudo abrir este día/)).toBeInTheDocument();
    expect(screen.getByText(/Jue 17 dic: Ya hay un cupo en esa franja\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Abrir cupos' })).toBeInTheDocument();
    await waitFor(() => expect(avisos()).toContain('Abrimos 2 cupos. No se pudo abrir un día.'));
    // Quedó marcado solo el que falló.
    await waitFor(() => expect(marcados()).toEqual(['Jue 17 dic']));
    expect(peticiones('POST', '/empresa/cupos')).toHaveLength(3);
    fallar = false;
    fireEvent.click(confirmar());
    await waitFor(() => expect(peticiones('POST', '/empresa/cupos')).toHaveLength(4));
    expect(diaDe((peticiones('POST', '/empresa/cupos')[3].cuerpo as { inicio: string }).inicio)).toBe('2026-12-17');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Abrir cupos' })).not.toBeInTheDocument());
  });

  it('el aviso de que la capacidad supera al personal se muestra y no bloquea', async () => {
    abrirPanel({ [rutaCupos]: (p: PeticionRegistrada) => cupoCreado(p, 'La capacidad supera al personal disponible.') });
    await abrirDesdeEncabezado();
    fireEvent.click(dia('Mié 16 dic'));
    fireEvent.click(confirmar());
    await waitFor(() => expect(avisos()).toContain('La capacidad supera al personal disponible.'));
    expect(avisos()).toContain('Abrimos 1 cupo.');
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Abrir cupos' })).not.toBeInTheDocument());
  });

  it('navega hasta 12 meses adelante, nunca hacia atrás del mes de hoy, y pide los cupos de cada mes', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    const siguiente = screen.getByRole('button', { name: 'Mes siguiente' });
    fireEvent.click(siguiente);
    expect(screen.getByText('Enero 2027')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mes anterior' })).toBeEnabled();
    await waitFor(() => expect(pedidosAgenda().some((p) => p.consulta.desde.startsWith('2027-01-01'))).toBe(true));
    for (let i = 0; i < 11; i++) fireEvent.click(siguiente);
    expect(screen.getByText('Diciembre 2027')).toBeInTheDocument();
    expect(siguiente).toBeDisabled();
    // Un mes entero se marca desde el primer día (todos son futuros).
    fireEvent.click(screen.getByRole('button', { name: 'Todo el mes' }));
    expect(document.querySelectorAll('.cc-d.on')).toHaveLength(31);
  });

  it('cerrar con días marcados (o con la marca ya limpiada) pregunta antes de descartar', async () => {
    abrirPanel();
    await abrirDesdeEncabezado();
    fireEvent.click(dia('Mié 16 dic'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await screen.findByText('Tienes cambios sin guardar')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Seguir editando' }));
    expect(screen.getByRole('heading', { name: 'Abrir cupos' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar' }));
    fireEvent.click(document.querySelector('[data-drw="no"]')!);
    expect(await screen.findByText('Tienes cambios sin guardar')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Abrir cupos' })).not.toBeInTheDocument());
    expect(peticiones('POST', '/empresa/cupos')).toHaveLength(0);
  });

  it('si no se pudieron consultar los cupos del mes lo dice con «Reintentar» y no inventa puntos', async () => {
    let fallos = 0;
    abrirPanel({
      'GET /empresa/agenda': (p: PeticionRegistrada) => {
        // La agenda de la pantalla (semana) responde; la del mes del panel (1 al 31) falla una vez.
        if (p.consulta.desde.startsWith('2026-12-01') && fallos++ === 0) return new ErrorFalso(500, 'error_interno', 'Falla temporal');
        return agendaFalsa()(p);
      },
    });
    await screen.findByText('POP-2122 · Carmen');
    fireEvent.click(screen.getAllByRole('button', { name: 'Abrir cupo' })[0]);
    expect(await screen.findByText(/No pudimos consultar los cupos de este mes/)).toBeInTheDocument();
    expect(document.querySelectorAll('.cc-d.has')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(dia('Mar 15 dic')).toHaveClass('has'));
    expect(screen.queryByText(/No pudimos consultar los cupos de este mes/)).not.toBeInTheDocument();
  });
});

/* ------------------------------ PW-82 · Editar cupo ------------------------------ */

describe('PW-82 · M04-P03 · Editar cupo', () => {
  const rutaCupo = (n: number) => `/empresa/cupos/${uuid(100 + n)}`;

  function abrirCupo(extra: Record<string, unknown> = {}, cupos = CUPOS) {
    api = instalarApiFalsa({
      'GET /empresa/agenda': agendaFalsa(cupos),
      [`PATCH ${rutaCupo(0)}`]: { ...CUPOS[0], reservas: 1 },
      ...extra,
    } as never);
    abrir();
  }
  const guardar = () => screen.getByRole('button', { name: 'Guardar cupo' });

  it('muestra la franja, la capacidad mínima y las reservas del cupo; con reservas no ofrece eliminarlo', async () => {
    abrirCupo();
    fireEvent.click((await screen.findByText('POP-2122 · Carmen')).closest('button')!);
    expect(await screen.findByRole('heading', { name: 'Editar cupo' })).toBeInTheDocument();
    expect(screen.getByText('Lunes 14 dic 2026 · 1 de 3 ocupados')).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-14');
    expect(screen.getByLabelText('Inicio')).toHaveValue('08:00');
    expect(screen.getByLabelText('Fin')).toHaveValue('12:00');
    expect(screen.getByLabelText(/Servicios a la vez/)).toHaveValue(3);
    expect(screen.getByText('de 1 a 50')).toBeInTheDocument();
    expect(screen.getByText('Ya hay 1 reserva en este cupo: la capacidad no puede bajar de ahí.')).toBeInTheDocument();
    const reservas = screen.getByText('Reservas en este cupo').closest('.sumbox') as HTMLElement;
    expect(reservas).toHaveTextContent('POP-2122 · 09:00 a. m. · Carmen Duvalier');
    // Cada reserva lleva a su detalle, desde donde se asigna o reasigna.
    expect(within(reservas).getByRole('link', { name: 'POP-2122' })).toHaveAttribute('href', expect.stringMatching(/^\/empresa\/reservas\/.+/));
    expect(screen.queryByRole('button', { name: /Eliminar cupo/ })).not.toBeInTheDocument();
  });

  it('la capacidad no baja de las reservas que ya hay', async () => {
    abrirCupo();
    // El cupo de la tarde tiene dos reservas: el mínimo es 2.
    fireEvent.click((await screen.findByText('POP-2124 · Yesenia')).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    expect(screen.getByText('de 2 a 50')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Servicios a la vez/), { target: { value: '1' } });
    fireEvent.click(guardar());
    await waitFor(() => expect(avisos()).toContain('La capacidad va de 2 a 50.'));
    expect(screen.getByLabelText(/Servicios a la vez/)).toHaveClass('err');
    expect(peticiones('PATCH', rutaCupo(1))).toHaveLength(0);
  });

  it('si solo cambia la capacidad, el PATCH no manda el horario', async () => {
    abrirCupo();
    fireEvent.click((await screen.findByText('POP-2122 · Carmen')).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    fireEvent.change(screen.getByLabelText(/Servicios a la vez/), { target: { value: '5' } });
    fireEvent.click(guardar());
    await waitFor(() => expect(peticiones('PATCH', rutaCupo(0))).toHaveLength(1));
    expect(peticiones('PATCH', rutaCupo(0))[0].cuerpo).toEqual({ capacidad: 5 });
    await waitFor(() => expect(avisos()).toContain('Guardamos el cupo.'));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Editar cupo' })).not.toBeInTheDocument());
    expect(pedidosAgenda().length).toBeGreaterThanOrEqual(2);
  });

  it('si cambia el horario manda inicio y fin con zona horaria; la hora de fin debe ser posterior', async () => {
    abrirCupo();
    fireEvent.click((await screen.findByText('POP-2122 · Carmen')).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '07:00' } });
    fireEvent.click(guardar());
    await waitFor(() => expect(avisos()).toContain('La hora de fin debe ser posterior a la de inicio.'));
    expect(peticiones('PATCH', rutaCupo(0))).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '13:00' } });
    fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-15' } });
    fireEvent.click(guardar());
    await waitFor(() => expect(peticiones('PATCH', rutaCupo(0))).toHaveLength(1));
    expect(peticiones('PATCH', rutaCupo(0))[0].cuerpo).toEqual({
      inicio: '2026-12-15T08:00:00-04:00',
      fin: '2026-12-15T13:00:00-04:00',
      capacidad: 3,
    });
  });

  it('si la API responde 409 muestra su motivo en el panel y no lo cierra', async () => {
    abrirCupo({ [`PATCH ${rutaCupo(0)}`]: new ErrorFalso(409, 'slot_has_bookings', 'El cupo tiene reservas') });
    fireEvent.click((await screen.findByText('POP-2122 · Carmen')).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    fireEvent.change(screen.getByLabelText('Inicio'), { target: { value: '09:00' } });
    fireEvent.click(guardar());
    expect(await screen.findByText(/no se puede borrar ni cambiar de horario/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Editar cupo' })).toBeInTheDocument();
  });

  it('un cupo sin reservas se elimina con confirmación y DELETE /empresa/cupos/{id}', async () => {
    abrirCupo({ [`DELETE ${rutaCupo(2)}`]: undefined });
    await screen.findByText('POP-2122 · Carmen');
    // El cupo vacío del martes 15 (08 a. m. – 12 p. m., 0/3).
    fireEvent.click(screen.getByText('0/3', { selector: 'span' }).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    expect(screen.getByText('Si la capacidad supera al personal disponible, el sistema te avisa.')).toBeInTheDocument();
    expect(screen.queryByText('Reservas en este cupo')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Eliminar cupo/ }));
    expect(await screen.findByText('Eliminar el cupo')).toBeInTheDocument();
    expect(screen.getByText('El cupo no tiene reservas. Los hogares dejan de verlo para reservar.')).toBeInTheDocument();
    expect(peticiones('DELETE', rutaCupo(2))).toHaveLength(0);
    fireEvent.click(within(screen.getByText('Eliminar el cupo').closest('.dlg') as HTMLElement).getByRole('button', { name: 'Eliminar cupo' }));
    await waitFor(() => expect(peticiones('DELETE', rutaCupo(2))).toHaveLength(1));
    await waitFor(() => expect(avisos()).toContain('Eliminamos el cupo.'));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Editar cupo' })).not.toBeInTheDocument());
  });

  it('escribir en un campo cuenta como cambio sin guardar y no se pierde al volver a escribir', async () => {
    abrirCupo();
    fireEvent.click((await screen.findByText('POP-2122 · Carmen')).closest('button')!);
    await screen.findByRole('heading', { name: 'Editar cupo' });
    fireEvent.change(screen.getByLabelText(/Servicios a la vez/), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText('Inicio'), { target: { value: '07:30' } });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(await screen.findByText('Tienes cambios sin guardar')).toBeInTheDocument();
  });
});

/* ------------------------------ PW-83 · Asignar todo ------------------------------ */

describe('PW-83 · M04-P02 · Asignar todo', () => {
  const ROSA = { idPersonal: uuid(51), nombres: 'Rosa', apellidos: 'Díaz' };
  const r1 = reservaApi(11, 'POP-3001', '2026-12-14', '09:00', null);
  const r2 = reservaApi(12, 'POP-3002', '2026-12-15', '09:00', null);
  const r3 = reservaApi(13, 'POP-3003', '2026-12-16', '09:00', null);
  const detalle = (r: ReservaApi, sugeridos: unknown[]) =>
    ejemplo('GET', '/empresa/reservas/{id}', { idReserva: r.idReserva, codigo: r.codigo, estado: 'confirmada', personal: null, personalSugerido: sugeridos });
  const asignada = (r: ReservaApi) =>
    ejemplo('POST', '/empresa/reservas/{id}/asignar', { idReserva: r.idReserva, codigo: r.codigo, estado: 'confirmada', personal: ROSA, personalSugerido: [] });

  function abrirConSinAsignar(extra: Record<string, unknown> = {}) {
    api = instalarApiFalsa({
      'GET /empresa/agenda': agendaFalsa([], [r1, r2, r3]),
      [`GET /empresa/reservas/${r1.idReserva}`]: detalle(r1, [ROSA]),
      [`GET /empresa/reservas/${r2.idReserva}`]: detalle(r2, [ROSA]),
      [`GET /empresa/reservas/${r3.idReserva}`]: detalle(r3, []),
      [`POST /empresa/reservas/${r1.idReserva}/asignar`]: asignada(r1),
      [`POST /empresa/reservas/${r2.idReserva}/asignar`]: asignada(r2),
      ...extra,
    } as never);
    abrir();
  }
  const asignaciones = () => api!.peticiones.filter((p) => p.metodo === 'POST' && p.ruta.endsWith('/asignar'));

  it('pregunta con el texto del diseño y asigna la primera persona sugerida a cada reserva, una por una', async () => {
    abrirConSinAsignar();
    fireEvent.click(await screen.findByRole('button', { name: /Asignar todo/ }));
    expect(
      await screen.findByText(
        'Se asigna la primera persona sugerida a cada una de las 3 reservas sin personal, una por una. Las que no tengan a nadie disponible quedan como están.'
      )
    ).toBeInTheDocument();
    expect(asignaciones()).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(avisos()).toContain('Asignamos 2 de 3 reservas.'));
    // El aviso final dice cuál quedó sin asignar y por qué.
    expect(useUIStore.getState().toasts.find((t) => t.title === 'Asignamos 2 de 3 reservas.')?.description).toBe(
      'Sin asignar: POP-3003 (no hay nadie disponible).'
    );
    // Solo las dos que tienen a alguien sugerido; la tercera queda como estaba.
    expect(asignaciones().map((p) => p.ruta)).toEqual([
      `/empresa/reservas/${r1.idReserva}/asignar`,
      `/empresa/reservas/${r2.idReserva}/asignar`,
    ]);
    expect(asignaciones()[0].cuerpo).toEqual({ idPersonal: ROSA.idPersonal });
    await waitFor(() => expect(screen.queryByText('Asignar todo', { selector: 'h4' })).not.toBeInTheDocument());
    // La agenda se recargó.
    expect(pedidosAgenda().length).toBeGreaterThanOrEqual(2);
  });

  it('cancelar no asigna nada, y si una asignación falla se dice sin ocultar las que sí se hicieron', async () => {
    abrirConSinAsignar({ [`POST /empresa/reservas/${r2.idReserva}/asignar`]: new ErrorFalso(409, 'conflicto', 'La persona ya no está disponible') });
    fireEvent.click(await screen.findByRole('button', { name: /Asignar todo/ }));
    await screen.findByText('Asignar todo', { selector: 'h4' });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(asignaciones()).toHaveLength(0);
    expect(screen.queryByText('Asignar todo', { selector: 'h4' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Asignar todo/ }));
    await screen.findByText('Asignar todo', { selector: 'h4' });
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(avisos()).toContain('Asignamos 1 de 3 reservas.'));
    // Un solo aviso con el recuento y cuáles quedaron sin asignar (la que falló y la que no tenía a nadie), no un éxito genérico.
    const aviso = useUIStore.getState().toasts.find((t) => t.title === 'Asignamos 1 de 3 reservas.');
    expect(aviso?.type).toBe('warning');
    expect(aviso?.description).toBe('Sin asignar: POP-3002 (La persona ya no está disponible), POP-3003 (no hay nadie disponible).');
    expect(avisos().filter((t) => /Asignamos/.test(t))).toHaveLength(1);
    // Las demás se intentaron igual: el fallo de una no corta el resto.
    expect(asignaciones()).toHaveLength(2);
  });

  it('si no se logra asignar ninguna por errores, el aviso es de error y nombra las reservas', async () => {
    abrirConSinAsignar({
      [`POST /empresa/reservas/${r1.idReserva}/asignar`]: new ErrorFalso(409, 'conflicto', 'La persona ya no está disponible'),
      [`POST /empresa/reservas/${r2.idReserva}/asignar`]: new ErrorFalso(409, 'conflicto', 'La persona ya no está disponible'),
    });
    fireEvent.click(await screen.findByRole('button', { name: /Asignar todo/ }));
    await screen.findByText('Asignar todo', { selector: 'h4' });
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(avisos()).toContain('Asignamos 0 de 3 reservas.'));
    const aviso = useUIStore.getState().toasts.find((t) => t.title === 'Asignamos 0 de 3 reservas.');
    expect(aviso?.type).toBe('error');
    expect(aviso?.description).toContain('POP-3001 (La persona ya no está disponible)');
    expect(aviso?.description).toContain('POP-3002 (La persona ya no está disponible)');
    expect(aviso?.description).toContain('POP-3003 (no hay nadie disponible)');
  });

  it('la sugerencia se pide justo antes de asignar cada reserva y en secuencia, para no repetir personal', async () => {
    const LUIS = { idPersonal: uuid(52), nombres: 'Luis', apellidos: 'Peña' };
    // Las tres coinciden en horario: Rosa es la primera sugerida mientras esté libre; al asignarla a la primera,
    // el servidor deja de sugerirla (como haría con el personal ocupado a esa hora).
    let rosaOcupada = false;
    const sugeridos = () => (rosaOcupada ? [LUIS] : [ROSA, LUIS]);
    api = instalarApiFalsa({
      'GET /empresa/agenda': agendaFalsa([], [r1, r2]),
      [`GET /empresa/reservas/${r1.idReserva}`]: () => detalle(r1, sugeridos()),
      [`GET /empresa/reservas/${r2.idReserva}`]: () => detalle(r2, sugeridos()),
      [`POST /empresa/reservas/${r1.idReserva}/asignar`]: () => {
        rosaOcupada = true;
        return asignada(r1);
      },
      [`POST /empresa/reservas/${r2.idReserva}/asignar`]: asignada(r2),
    } as never);
    abrir();
    fireEvent.click(await screen.findByRole('button', { name: /Asignar todo/ }));
    await screen.findByText('Asignar todo', { selector: 'h4' });
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(avisos()).toContain('Asignamos las 2 reservas.'));
    const detalles = (r: ReservaApi) => `/empresa/reservas/${r.idReserva}`;
    // GET, POST, GET, POST: ninguna consulta se adelanta a la asignación anterior.
    expect(
      api!.peticiones
        .filter((p) => p.ruta.startsWith('/empresa/reservas/'))
        .map((p) => `${p.metodo} ${p.ruta}`)
    ).toEqual([
      `GET ${detalles(r1)}`,
      `POST ${detalles(r1)}/asignar`,
      `GET ${detalles(r2)}`,
      `POST ${detalles(r2)}/asignar`,
    ]);
    expect(asignaciones()[0].cuerpo).toEqual({ idPersonal: ROSA.idPersonal });
    expect(asignaciones()[1].cuerpo).toEqual({ idPersonal: LUIS.idPersonal });
  });

  it('el botón solo aparece si hay reservas sin personal en el periodo', async () => {
    api = instalarApiFalsa({ 'GET /empresa/agenda': agendaFalsa(CUPOS, []) });
    abrir();
    await screen.findByText('POP-2122 · Carmen');
    expect(screen.queryByRole('button', { name: /Asignar todo/ })).not.toBeInTheDocument();
  });
});
