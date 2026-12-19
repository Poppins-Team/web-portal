/**
 * M13 (Soporte y tickets): filtros y contadores del servidor, detalle del ticket, fila de incidencias, «Registrar
 * incidencia» y los tickets de la empresa (BE-010). Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { CompanyTicketsView } from '@/features/tickets/CompanyTicketsView';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';
import { useAuthStore, mapYoToCompanyUser } from '@/store/authStore';

const TICKET = uuid(1300);
const RESERVA = uuid(1301);
const INCIDENCIA = uuid(1302);
const MOTIVO = 'Lo pidió la empresa por teléfono';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  useUIStore.setState({ toasts: [] });
});

const abrir = (pantalla: React.ReactNode, ruta: string) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="*" element={pantalla} />
      </Routes>
    </MemoryRouter>
  );

const peticiones = (metodo: string, ruta: string) => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta === ruta);
/** Las de un solo elemento son los contadores de pestañas y chips. */
const listas = (ruta: string) => peticiones('GET', ruta).filter((p) => p.consulta.limite !== '1');
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

const ticketAdmin = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/tickets/{id}', {
    idTicket: TICKET,
    codigo: 'TCK-1300',
    estado: 'abierto',
    abiertoPor: 'empresa',
    idReserva: null,
    idAdministradorAsignado: null,
    resolucion: null,
    mensajes: [],
    ...sobre,
  });

function apiAdmin(extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', {
      idTicket: TICKET,
      codigo: 'TCK-1300',
      estado: 'abierto',
      empresa: { idEmpresa: uuid(1310), nombreComercial: 'Limpieza Brillante' },
    }),
    'GET /admin/incidencias': ejemploPagina('GET', '/admin/incidencias', { idIncidencia: INCIDENCIA, codigoReserva: 'POP-1300', estado: 'en_revision' }),
    [`GET /admin/tickets/${TICKET}`]: ticketAdmin(),
    ...extra,
  });
}

function sesionEmpresa() {
  const yo = ejemplo('GET', '/yo', { rol: 'responsable', empresa: { idEmpresa: uuid(1310), nombreComercial: 'Limpieza Brillante', estado: 'certificada' } });
  useAuthStore.setState({ initialized: true, isAuthenticated: true, user: mapYoToCompanyUser(yo as never) });
}

describe('M13 · Tickets del administrador', () => {
  it('los filtros van al servidor, cada chip cuenta su estado y la tarjeta muestra la empresa', async () => {
    sesionAdmin('soporte');
    api = apiAdmin();
    abrir(<AdminSupportPage />, '/admin/soporte?sla=vencido');
    const lista = await screen.findByRole('region', { name: 'Tickets' });
    expect(within(lista).getByText('Limpieza Brillante')).toBeInTheDocument();
    expect(listas('/admin/tickets')[0].consulta).toMatchObject({ sla: 'vencido' });
    await waitFor(() =>
      expect(peticiones('GET', '/admin/tickets').some((p) => p.consulta.estado === 'respondido' && p.consulta.sla === 'vencido')).toBe(true)
    );

    fireEvent.click(screen.getByRole('button', { name: /En proceso/ }));
    await waitFor(() => expect(listas('/admin/tickets').slice(-1)[0].consulta).toMatchObject({ estado: 'en_proceso', sla: 'vencido' }));

    fireEvent.click(screen.getByRole('button', { name: /Limpiar filtros/ }));
    await waitFor(() => expect(listas('/admin/tickets').slice(-1)[0].consulta).not.toHaveProperty('sla'));
  });

  it('asignarse el ticket y resolverlo: la resolución es obligatoria', async () => {
    sesionAdmin('soporte');
    api = apiAdmin({
      [`POST /admin/tickets/${TICKET}/asignar`]: ticketAdmin({ estado: 'en_proceso', idAdministradorAsignado: uuid(1311) }),
      [`POST /admin/tickets/${TICKET}/resolver`]: ticketAdmin({ estado: 'resuelto', resolucion: 'Se reprogramó' }),
    });
    abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
    await screen.findByRole('heading', { name: /TCK-1300 ·/ });
    expect(screen.getByRole('region', { name: 'Acciones' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
    expect(avisos()).toContain('Escribe la respuesta.');
    expect(peticiones('POST', `/admin/tickets/${TICKET}/mensajes`)).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Asignarme el ticket' }));
    await waitFor(() => expect(avisos()).toContain('Te asignaste TCK-1300. Pasa a En proceso.'));

    fireEvent.click(screen.getByRole('button', { name: 'Marcar resuelto' }));
    const d = screen.getByRole('dialog', { name: 'Resolver TCK-1300' });
    fireEvent.click(within(d).getByRole('button', { name: 'Marcar resuelto' }));
    expect(await within(d).findByText('Escribe la resolución: al menos 3 caracteres.')).toBeInTheDocument();
    fireEvent.change(within(d).getByLabelText(/Resolución/), { target: { value: 'Se reprogramó' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Marcar resuelto' }));
    await waitFor(() => expect(peticiones('POST', `/admin/tickets/${TICKET}/resolver`)).toHaveLength(1));
    expect(peticiones('POST', `/admin/tickets/${TICKET}/resolver`)[0].cuerpo).toEqual({ resolucion: 'Se reprogramó' });
    expect(await screen.findByRole('button', { name: 'Reabrir ticket' })).toBeInTheDocument();
    expect(avisos()).toContain('TCK-1300 quedó resuelto.');
  });
});

describe('M13 · Incidencias', () => {
  it('la acción de la fila confirma sin abrir el panel', async () => {
    sesionAdmin('soporte');
    api = apiAdmin({
      [`PATCH /admin/incidencias/${INCIDENCIA}`]: ejemplo('PATCH', '/admin/incidencias/{id}', { idIncidencia: INCIDENCIA, estado: 'resuelta' }),
    });
    abrir(<AdminSupportPage />, '/admin/soporte?tab=incidencias');
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar resuelta' }));
    const d = screen.getByRole('dialog', { name: 'Marcar resuelta · POP-1300' });
    expect(d).toHaveTextContent('Se guarda la fecha de resolución.');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    fireEvent.click(within(d).getByRole('button', { name: 'Marcar resuelta' }));
    await waitFor(() => expect(peticiones('PATCH', `/admin/incidencias/${INCIDENCIA}`)).toHaveLength(1));
    expect(peticiones('PATCH', `/admin/incidencias/${INCIDENCIA}`)[0].cuerpo).toEqual({ estado: 'resuelta' });
    await waitFor(() => expect(avisos()).toContain('Incidencia de POP-1300: resuelta.'));
  });

  it('«Registrar incidencia» ofrece solo reservas en camino o en ejecución y pide motivo', async () => {
    sesionAdmin('operaciones');
    api = apiAdmin({
      'GET /admin/reservas': (p: { consulta: Record<string, string> }) => ejemploPagina('GET', '/admin/reservas', p.consulta.estado === 'en_camino' ? { idReserva: RESERVA, codigo: 'POP-1301' } : {}),
      'POST /admin/incidencias': ejemplo('POST', '/admin/incidencias', { idReserva: RESERVA }),
    });
    abrir(<AdminSupportPage />, '/admin/soporte?tab=incidencias');
    fireEvent.click(await screen.findByRole('button', { name: 'Registrar incidencia' }));
    const d = screen.getByRole('dialog', { name: 'Registrar incidencia' });
    await within(d).findByRole('option', { name: /POP-1301/ });
    expect(peticiones('GET', '/admin/reservas').map((p) => p.consulta.estado).sort()).toEqual(['en_camino', 'en_ejecucion']);

    fireEvent.change(within(d).getByLabelText('Reserva'), { target: { value: RESERVA } });
    fireEvent.change(within(d).getByLabelText('Descripción'), { target: { value: 'Nadie abre la puerta' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Registrar' }));
    expect(peticiones('POST', '/admin/incidencias')).toHaveLength(0);

    fireEvent.change(within(d).getByLabelText(/Motivo/), { target: { value: MOTIVO } });
    fireEvent.click(within(d).getByRole('button', { name: 'Registrar' }));
    await waitFor(() => expect(peticiones('POST', '/admin/incidencias')).toHaveLength(1));
    expect(peticiones('POST', '/admin/incidencias')[0].cuerpo).toEqual({ idReserva: RESERVA, tipo: 'otro', descripcion: 'Nadie abre la puerta', motivo: MOTIVO });
  });
});

describe('M13 · Tickets de la empresa', () => {
  const ticket = (sobre: Record<string, unknown> = {}) =>
    ejemplo('GET', '/empresa/tickets/{id}', { idTicket: TICKET, codigo: 'TCK-1300', estado: 'abierto', idReserva: null, resolucion: null, ...sobre });

  const apiEmpresa = (sobre: Record<string, unknown> = {}) =>
    instalarApiFalsa({
      'GET /empresa/tickets': ejemploPagina('GET', '/empresa/tickets', { idTicket: TICKET, codigo: 'TCK-1300', estado: 'abierto' }),
      [`GET /empresa/tickets/${TICKET}`]: ticket(sobre),
      [`POST /empresa/tickets/${TICKET}/mensajes`]: ejemplo('POST', '/empresa/tickets/{id}/mensajes'),
    });

  it('el estado y la búsqueda los filtra el servidor, y los chips cuentan con la misma búsqueda', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir(<CompanyTicketsView />, '/empresa/tickets?estado=abierto&q=cobro');
    await screen.findByRole('heading', { name: /TCK-1300 ·/ });
    expect(listas('/empresa/tickets')[0].consulta).toMatchObject({ estado: 'abierto', q: 'cobro' });
    await waitFor(() =>
      expect(peticiones('GET', '/empresa/tickets').some((p) => p.consulta.limite === '1' && p.consulta.estado === 'resuelto' && p.consulta.q === 'cobro')).toBe(true)
    );
  });

  it('responde al ticket y avisa', async () => {
    sesionEmpresa();
    api = apiEmpresa();
    abrir(<CompanyTicketsView />, '/empresa/tickets');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Responder al ticket' }), { target: { value: 'Adjunto el comprobante' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
    await waitFor(() => expect(avisos()).toContain('Respuesta enviada al equipo de soporte.'));
    expect(peticiones('POST', `/empresa/tickets/${TICKET}/mensajes`)[0].cuerpo).toEqual({ contenido: 'Adjunto el comprobante' });
  });

  it('resuelto: muestra la resolución y no deja responder', async () => {
    sesionEmpresa();
    api = apiEmpresa({ estado: 'resuelto', resolucion: 'Se devolvió el cargo' });
    abrir(<CompanyTicketsView />, `/empresa/tickets?id=${TICKET}`);
    expect(await screen.findByText(/Se devolvió el cargo/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Responder al ticket' })).not.toBeInTheDocument();
  });
});
