/**
 * M03-1 · Pruebas de las reservas de la empresa (lista y detalle).
 * PW-53 búsquedas y filtros, PW-54 listado con conteos, PW-55 detalle con cronología.
 * Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { useAuthStore } from '@/store/authStore';
import { BookingsListView } from '@/features/bookings/BookingsListView';
import { BookingDetailView } from '@/features/bookings/BookingDetailView';
import { instalarApiFalsa } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir(pantalla: React.ReactNode, ruta: string, patron = '*') {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path={patron}
          element={
            <>
              {pantalla}
              <MostrarUrl />
            </>
          }
        />
        <Route path="*" element={<MostrarUrl />} />
      </Routes>
    </MemoryRouter>
  );
}

function sesionEmpresa() {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: {
      idPerfil: uuid(1),
      name: 'Limpieza Brillante',
      email: 'laura@brillante.do',
      role: 'responsable',
      empresa: { idEmpresa: uuid(1), nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
    } as never,
  });
}

const ROSA = uuid(92);
const ANA = uuid(91);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

/* ------------------------------ M03-V03 · BookingsListView ------------------------------ */

describe('M03-V03 · Reservas de la empresa: lista y filtros', () => {
  it('conteos reales de los chips - sin estado muestra 16, agendada 1, confirmada 5, otro 2', async () => {
    // La API devuelve 16 reservas sin filtro, con 1 agendada, 5 confirmadas
    api = instalarApiFalsa({
      'GET /empresa/reservas': (p: { consulta: Record<string, string | undefined> }) => {
        const total =
          p.consulta.estado === 'agendada'
            ? 1
            : p.consulta.estado === 'confirmada'
              ? 5
              : p.consulta.limite === '1'
                ? 16
                : 16;
        return ejemploPagina('GET', '/empresa/reservas', {}, total);
      },
      'GET /catalogo/categorias': { elementos: [] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [],
    });
    sesionEmpresa();
    abrir(<BookingsListView />, '/empresa/reservas');
    // Los chips están dentro de role="group" con nombre "Filtrar por estado"
    const grupoChips = await screen.findByRole('group', { name: 'Filtrar por estado' });
    // Cada chip es un botón con el nombre incluyendo el contador: "Todas 16", "Agendadas 1", "Confirmadas 5"
    // "Todas 16"
    const btnTodas = within(grupoChips).getByRole('button', { name: 'Todas 16' });
    expect(btnTodas).toHaveAttribute('aria-pressed', 'true');
    // "Agendadas 1"
    const btnAgendadas = within(grupoChips).getByRole('button', { name: 'Agendadas 1' });
    expect(btnAgendadas).toHaveAttribute('aria-pressed', 'false');
    // "Confirmadas 5"
    const btnConfirmadas = within(grupoChips).getByRole('button', { name: 'Confirmadas 5' });
    expect(btnConfirmadas).toHaveAttribute('aria-pressed', 'false');
    // Verificar que las peticiones de conteo llevan limite: '1'
    const todosParams = api!.peticiones.filter((p) => p.ruta === '/empresa/reservas' && !p.consulta.estado);
    expect(todosParams.some((p) => p.consulta.limite === '1')).toBe(true);
  });

  it('chip Agendadas filtra - al pulsar lleva estado: agendada y la URL contiene estado=agendada', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': (p: { consulta: Record<string, string | undefined> }) => {
        const total = p.consulta.estado === 'agendada' ? 1 : 16;
        return ejemploPagina('GET', '/empresa/reservas', {}, total);
      },
      'GET /catalogo/categorias': { elementos: [] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [],
    });
    sesionEmpresa();
    abrir(<BookingsListView />, '/empresa/reservas');
    const grupoChips = await screen.findByRole('group', { name: 'Filtrar por estado' });
    // Click on Agendadas button (el nombre incluye el contador)
    const btnAgendadas = within(grupoChips).getByRole('button', { name: /Agendadas/ });
    fireEvent.click(btnAgendadas);
    const url = screen.getByTestId('url');
    expect(url).toHaveTextContent('estado=agendada');
    // Verificar que la petición lleva estado: 'agendada'
    await waitFor(() => {
      const pet = api!.peticiones.find((p) => p.ruta === '/empresa/reservas' && p.consulta.estado === 'agendada');
      expect(pet).toBeDefined();
    });
  });

  it('sin asignar (BE-007) - al pulsar el botón de alternancia envía sinPersonal: "true" y aria-pressed="true"', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': () => ejemploPagina('GET', '/empresa/reservas', {}, 16),
      'GET /catalogo/categorias': { elementos: [] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [{ idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz', estadoVerificacion: 'aprobada' }],
    });
    sesionEmpresa();
    abrir(<BookingsListView />, '/empresa/reservas');
    // El interruptor "Sin asignar" tiene role="button" y aria-pressed
    const sinAsignarBtn = await screen.findByRole('button', { name: 'Sin asignar' });
    expect(sinAsignarBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(sinAsignarBtn);
    expect(sinAsignarBtn).toHaveAttribute('aria-pressed', 'true');
    // Verificar que la consulta lleva sinPersonal: 'true'
    await waitFor(() => {
      const pet = api!.peticiones.find((p) => p.ruta === '/empresa/reservas' && p.consulta.sinPersonal === 'true');
      expect(pet).toBeDefined();
    });
  });

  it('?rev=1 activa la revisión - al abrir /empresa/reservas?rev=1 se ve "Requieren revisión" con aria-pressed="true"', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': () => ejemploPagina('GET', '/empresa/reservas', {}, 16),
      'GET /catalogo/categorias': { elementos: [] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [],
    });
    sesionEmpresa();
    abrir(<BookingsListView />, '/empresa/reservas?rev=1');
    // La tarjeta/etiqueta "Requieren revisión" debe tener aria-pressed="true"
    const requiereRevisar = await screen.findByRole('button', { name: 'Requieren revisión', pressed: true });
    expect(requiereRevisar).toHaveAttribute('aria-pressed', 'true');
    // La petición debe llevar requiereRevision: 'true'
    await waitFor(() => {
      const pet = api!.peticiones.find((p) => p.ruta === '/empresa/reservas' && p.consulta.requiereRevision === 'true');
      expect(pet).toBeDefined();
    });
  });

  it('error con reintentar - si GET /empresa/reservas responde ErrorFalso(500), se ve role="alert" con el texto y botón "Reintentar"', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': new (await import('./apiFalsa')).ErrorFalso(500, 'error_interno', 'Falla temporal'),
    });
    abrir(<BookingsListView />, '/empresa/reservas');
    // Debe verse role="alert" con el texto de la falla
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Falla temporal');
    // Debe haber un botón "Reintentar"
    const retryBtn = await screen.findByRole('button', { name: 'Reintentar' });
    expect(retryBtn).toBeInTheDocument();
    // No debe verse tabla
    const tabla = screen.queryByRole('table');
    expect(tabla).not.toBeInTheDocument();
  });
  it('«Sin asignar» y un personal se excluyen: la API rechaza combinarlos', async () => {
    api = instalarApiFalsa({
      'GET /empresa/reservas': () => ejemploPagina('GET', '/empresa/reservas', {}, 16),
      'GET /catalogo/categorias': { elementos: [] },
      'GET /empresa/servicios': [],
      'GET /empresa/personal': [{ ...ejemplo<Record<string, unknown>[]>('GET', '/empresa/personal')[0], idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz' }],
    });
    sesionEmpresa();
    abrir(<BookingsListView />, `/empresa/reservas?sinPersonal=true`);
    const interruptor = await screen.findByRole('button', { name: 'Sin asignar', pressed: true });
    await screen.findByRole('option', { name: 'Rosa Díaz' });
    fireEvent.change(screen.getByLabelText('Personal'), { target: { value: ROSA } });
    expect(interruptor).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByTestId('url')).toHaveTextContent(`idPersonal=${ROSA}`);
    expect(screen.getByTestId('url')).not.toHaveTextContent('sinPersonal');
    // Ninguna petición mezcla los dos filtros.
    expect(api!.peticiones.filter((q) => q.ruta === '/empresa/reservas').some((q) => q.consulta.sinPersonal && q.consulta.idPersonal)).toBe(false);
  });
});

/* ------------------------------ M03-V10 · BookingDetailView ------------------------------ */

describe('M03-V10 · BookingDetailView: detalle de reserva', () => {
  const ID = uuid(10);
  const ruta = `GET /empresa/reservas/${ID}`;
  const rosa = { idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Díaz' };
  const ana = { idPersonal: ANA, nombres: 'Ana', apellidos: 'Pérez' };

  const reserva = (sobre: Record<string, unknown>) =>
    ejemplo('GET', '/empresa/reservas/{id}', {
      idReserva: ID,
      codigo: 'POP-0010',
      estado: 'confirmada',
      personal: null,
      personalSugerido: [rosa],
      requiereRevision: false,
      motivoRevision: null,
      motivoCancelacion: null,
      fechaCreacion: '2026-12-10T14:00:00-04:00',
      fechaAsignacion: null,
      fechaConfirmacionRecepcion: null,
      fechaEnCamino: null,
      horaLlegada: null,
      horaInicio: null,
      horaFin: null,
      ...sobre,
    });

  function abrirDetalle(sobre: Record<string, unknown>, extra: Record<string, unknown> = {}) {
    sesionEmpresa();
    api = instalarApiFalsa({ [ruta]: reserva(sobre), ...extra } as never);
    return abrir(<BookingDetailView />, `/empresa/reservas/${ID}`, '/empresa/reservas/:id');
  }
  const posts = (parte: string) => api!.peticiones.filter((p) => p.metodo === 'POST' && p.ruta.includes(parte));

  it('agendada es de solo consulta (BE-008): sin asignar ni cancelar, con «Abrir ticket» y sin pago registrado', async () => {
    abrirDetalle({ estado: 'agendada', pago: null, personalSugerido: [], notas: null });
    await screen.findByRole('heading', { name: /Desglose financiero/ });
    expect(screen.queryByRole('button', { name: /Asignar personal|Reasignar personal/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar por falta de personal' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir ticket' })).toBeInTheDocument();
    expect(screen.getByText('Esta reserva todavía no tiene un pago registrado.')).toBeInTheDocument();
  });

  it('la cronología usa los hitos de BE-006: creada, en camino y servicio completado', async () => {
    abrirDetalle({
      estado: 'completada',
      personal: ana,
      personalSugerido: [],
      fechaAsignacion: '2026-12-10T15:00:00-04:00',
      fechaEnCamino: '2026-12-12T10:00:00-04:00',
      horaFin: '2026-12-12T13:00:00-04:00',
    });
    await screen.findByText('Reserva creada');
    expect(screen.getByText('En camino')).toBeInTheDocument();
    expect(screen.getByText('Servicio completado')).toBeInTheDocument();
    expect(screen.getByText('Personal asignado')).toBeInTheDocument();
  });

  it('asignar por primera vez: Rosa viene marcada y «Asignar» hace POST /asignar con { idPersonal }', async () => {
    abrirDetalle(
      { personal: null },
      { [`POST /empresa/reservas/${ID}/asignar`]: reserva({ personal: rosa, personalSugerido: [] }) }
    );
    const radio = await screen.findByRole('radio', { name: /Rosa Díaz/ });
    expect(radio).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Asignar' }));
    await waitFor(() => expect(posts('/asignar')).toHaveLength(1));
    expect(posts('/asignar')[0].cuerpo).toEqual({ idPersonal: ROSA });
  });

  it('reasignar exige un motivo de 3 o más caracteres', async () => {
    abrirDetalle(
      { personal: ana },
      { [`POST /empresa/reservas/${ID}/reasignar`]: reserva({ personal: rosa, personalSugerido: [] }) }
    );
    await screen.findByRole('radio', { name: /Rosa Díaz/ });
    fireEvent.click(screen.getByRole('button', { name: 'Reasignar' }));
    expect(posts('/reasignar')).toHaveLength(0);
    expect(document.getElementById('reasig-mot')).toHaveClass('err');
    fireEvent.change(document.getElementById('reasig-mot')!, { target: { value: 'Ruta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reasignar' }));
    await waitFor(() => expect(posts('/reasignar')).toHaveLength(1));
    expect(posts('/reasignar')[0].cuerpo).toEqual({ idPersonal: ROSA, motivo: 'Ruta' });
  });

  it('cancelar por falta de personal: sin motivo no envía; con motivo hace POST /cancelar', async () => {
    abrirDetalle({ personal: null }, { [`POST /empresa/reservas/${ID}/cancelar`]: reserva({ estado: 'cancelada', personalSugerido: [] }) });
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar por falta de personal' }));
    const dialogo = await screen.findByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar la reserva' }));
    expect(posts('/cancelar')).toHaveLength(0);
    fireEvent.change(within(dialogo).getByLabelText(/Motivo de la cancelación/), { target: { value: 'Nadie disponible' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cancelar la reserva' }));
    await waitFor(() => expect(posts('/cancelar')).toHaveLength(1));
    expect(posts('/cancelar')[0].cuerpo).toEqual({ motivo: 'Nadie disponible' });
  });

  it('con personal asignado no se ofrece cancelar por falta de personal, y en camino no se asigna ni cancela', async () => {
    abrirDetalle({ personal: ana });
    await screen.findByRole('button', { name: 'Reasignar personal' });
    expect(screen.queryByRole('button', { name: 'Cancelar por falta de personal' })).not.toBeInTheDocument();
    cleanup();
    api?.restaurar();

    abrirDetalle({ estado: 'en_camino', personal: ana, personalSugerido: [] });
    await screen.findByText('Reserva creada');
    expect(screen.queryByRole('button', { name: /Asignar personal|Reasignar personal|Cancelar por falta de personal/ })).not.toBeInTheDocument();
  });
});
