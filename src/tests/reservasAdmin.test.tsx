/**
 * PW-73 a PW-77 (ORDEN-ALAN-WEB-5, Y6): reservas desde el backoffice. Nueva reserva solo desde un ticket del hogar,
 * con resumen y total; reprogramar solo desde un ticket, con el aviso de la asignación perdida; resolver la revisión;
 * asignar solo del personal sugerido, instrucciones y cancelar con motivo de 5 a 500. Rutas publicadas en el backend
 * ad840e5 (BACKEND-3 G6); todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminBookingDetailPage } from '@/features/admin/pages/AdminBookingDetailPage';
import { useUIStore } from '@/store/uiStore';
import { AVISO_PERSONAL_RETIRADO } from '@/features/admin/reservas/comun';
import { dineroRD } from '@/utils/formato';
import { instalarApiFalsa, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const TICKET = uuid(180);
const HOGAR = uuid(181);
const DIRECCION = uuid(182);
const METODO = uuid(183);
const CATEGORIA = uuid(184);
const EMPRESA = uuid(185);
const CUPO = uuid(186);
const ADICIONAL = uuid(187);
const RESERVA = uuid(188);
const ANA = uuid(189);
const ROSA = uuid(190);
const base = `/admin/empresas/${EMPRESA}`;
const MOTIVO = 'El cliente lo pidió en el ticket';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function abrir(pantalla: React.ReactNode, ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="*" element={pantalla} />
      </Routes>
    </MemoryRouter>
  );
}

/** Una lista `{ elementos }` del contrato con un solo elemento, pisado con `elemento`. */
function lista(metodo: string, ruta: string, elemento: Record<string, unknown>) {
  const res = ejemplo<{ elementos: Record<string, unknown>[] }>(metodo, ruta);
  return { ...res, elementos: [{ ...res.elementos[0], ...elemento }] };
}

const ticket = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/tickets/{id}', {
    idTicket: TICKET,
    codigo: 'TK-100',
    estado: 'abierto',
    abiertoPor: 'hogar',
    idUsuario: HOGAR,
    idResponsable: null,
    idReserva: null,
    idAdministradorAsignado: null,
    resolucion: null,
    fechaResolucion: null,
    mensajes: [],
    ...sobre,
  });

const reserva = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/reservas/{id}', {
    idReserva: RESERVA,
    codigo: 'POP-88',
    estado: 'confirmada',
    idEmpresa: EMPRESA,
    empresa: 'Limpieza Brillante',
    fechaHora: '2026-12-15T09:00:00-04:00',
    requiereRevision: false,
    motivoRevision: null,
    notas: 'Tocar el timbre',
    personal: { idPersonal: ANA, nombres: 'Ana', apellidos: 'Gómez', fechaAsignacion: '2026-12-10T10:00:00-04:00', fechaConfirmacionRecepcion: null },
    ...sobre,
  });

const cupos = {
  elementos: [
    { idCupo: CUPO, inicio: '2026-12-16T09:00:00-04:00', fin: '2026-12-16T12:00:00-04:00', capacidad: 3, ocupados: 1, libres: 2, reservas: 1 },
    { idCupo: uuid(191), inicio: '2026-12-17T09:00:00-04:00', fin: '2026-12-17T12:00:00-04:00', capacidad: 2, ocupados: 2, libres: 0, reservas: 2 },
  ],
  pagina: 1,
  limite: 50,
  total: 2,
  desde: '2026-12-11T00:00:00-04:00',
  hasta: '2027-01-10T23:59:00-04:00',
};

/** Lo que pide la pantalla de soporte con el ticket abierto, más lo que cada prueba agregue. */
function apiTicket(sobreTicket: Record<string, unknown> = {}, extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', { idTicket: TICKET }),
    [`GET /admin/tickets/${TICKET}`]: ticket(sobreTicket),
    ...extra,
  });
}

/** Lo que pide la nueva reserva: datos del hogar, catálogo, ITBIS y la oferta de la empresa. */
const datosNuevaReserva: Record<string, Respuesta> = {
  [`GET /admin/cuentas/hogar/${HOGAR}/direcciones`]: lista('GET', '/admin/cuentas/hogar/{id}/direcciones', {
    idDireccion: DIRECCION,
    alias: 'Casa',
    calle: 'Calle 5 #10',
    sector: 'Naco',
    principal: true,
  }),
  [`GET /admin/cuentas/hogar/${HOGAR}/metodos-pago`]: lista('GET', '/admin/cuentas/hogar/{id}/metodos-pago', {
    idMetodoPago: METODO,
    tipo: 'tarjeta_credito',
    marca: 'Visa',
    ultimosDigitos: '4242',
    predeterminado: true,
  }),
  'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
  'GET /admin/configuracion': ejemplo('GET', '/admin/configuracion', { itbis: 18 }),
  'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante', estado: 'certificada' }),
  [`GET ${base}/servicios`]: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true }],
  'GET /catalogo/servicios-adicionales': lista('GET', '/catalogo/servicios-adicionales', { idServicioAdicional: ADICIONAL, nombre: 'Limpieza de nevera' }),
  [`GET ${base}/servicios-adicionales`]: [{ idServicioAdicional: ADICIONAL, nombre: 'Limpieza de nevera', precioCentavos: 50000, activo: true }],
  [`GET ${base}/cupos`]: cupos,
};

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

async function panelTicket() {
  abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
  await screen.findByRole('heading', { name: /TK-100 ·/ });
  return screen.getByRole('region', { name: 'Acciones' });
}

/** El detalle de la reserva en su ruta `/admin/reservas/:id`. */
function abrirDetalle(id = RESERVA) {
  return render(
    <MemoryRouter initialEntries={[`/admin/reservas/${id}`]}>
      <Routes>
        <Route path="/admin/reservas/:id" element={<AdminBookingDetailPage />} />
        <Route path="*" element={<div>otra pantalla</div>} />
      </Routes>
    </MemoryRouter>
  );
}

/** Panel lateral (Drawer): escribe el motivo y confirma con el botón `confirmar`. */
function confirmarPanel(titulo: string, confirmar: string, motivo = MOTIVO) {
  const panel = screen.getByRole('dialog', { name: titulo });
  fireEvent.change(within(panel).getByLabelText(/^Motivo/), { target: { value: motivo } });
  fireEvent.click(within(panel).getByRole('button', { name: confirmar }));
  return panel;
}

/** Escribe en la barra del panel y escoge la sugerencia. */
async function escogerEmpresa(panel: HTMLElement) {
  fireEvent.change(within(panel).getByRole('combobox', { name: 'Buscar empresa' }), { target: { value: 'Limp' } });
  fireEvent.mouseDown(await within(panel).findByRole('option', { name: 'Limpieza Brillante' }));
}

describe('PW-73 · Nueva reserva solo desde un ticket del hogar, con resumen y total, enviando idTicket', () => {
  it('la empresa se busca entre las certificadas, es obligatoria y Escape cierra las sugerencias sin cerrar el panel', async () => {
    sesionAdmin('operaciones');
    api = apiTicket({}, { ...datosNuevaReserva, [`GET /admin/cuentas/hogar/${HOGAR}`]: ejemplo('GET', '/admin/cuentas/{rol}/{id}') });
    const acciones = await panelTicket();
    fireEvent.click(within(acciones).getByRole('button', { name: 'Nueva reserva' }));
    const panel = await screen.findByRole('dialog', { name: 'Nueva reserva' });
    await waitFor(() => expect(within(panel).getByLabelText('Dirección')).toHaveValue(DIRECCION));
    // Al abrir el panel no se piden empresas.
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);

    const campo = within(panel).getByRole('combobox', { name: 'Buscar empresa' });
    fireEvent.change(campo, { target: { value: 'Limp' } });
    await within(panel).findByRole('option', { name: 'Limpieza Brillante' });
    expect(peticiones('GET', '/admin/empresas').map((p) => p.consulta)).toEqual([{ estado: 'certificada', q: 'Limp', pagina: '1', limite: '8' }]);

    fireEvent.keyDown(campo, { key: 'Escape' });
    expect(within(panel).queryByRole('option', { name: 'Limpieza Brillante' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Nueva reserva' })).toBeInTheDocument();
    expect(screen.queryByText('Tienes cambios sin guardar')).not.toBeInTheDocument();

    confirmarPanel('Nueva reserva', 'Crear reserva');
    expect(campo).toHaveClass('err');
    expect(peticiones('POST')).toHaveLength(0);
  });

  it('desde el ticket: arma la reserva con la empresa escogida, muestra el total con ITBIS y envía idTicket sin idEmpresa', async () => {
    sesionAdmin('operaciones');
    api = apiTicket(
      {},
      {
        ...datosNuevaReserva,
        [`GET /admin/cuentas/hogar/${HOGAR}`]: ejemplo('GET', '/admin/cuentas/{rol}/{id}'),
        'POST /admin/reservas': ejemplo('POST', '/admin/reservas', {
          idReserva: RESERVA,
          codigo: 'POP-90',
          estado: 'agendada',
          totalCentavos: 271500,
          sesionPago: { referencia: 'REF-9', urlPago: 'https://pasarela.do/pagar/REF-9', expira: '2026-12-11T10:25:00-04:00' },
        }),
      }
    );
    const acciones = await panelTicket();
    fireEvent.click(within(acciones).getByRole('button', { name: 'Nueva reserva' }));
    const panel = await screen.findByRole('dialog', { name: 'Nueva reserva' });
    // La dirección principal y el método predeterminado del hogar ya vienen escogidos.
    await waitFor(() => expect(within(panel).getByLabelText('Dirección')).toHaveValue(DIRECCION));
    expect(within(panel).getByLabelText('Método de pago guardado del hogar')).toHaveValue(METODO);

    fireEvent.change(within(panel).getByLabelText('Categoría'), { target: { value: CATEGORIA } });
    await escogerEmpresa(panel);

    const cupo = await within(panel).findByLabelText('Cupo');
    // El formato del diseño («Mié 16 dic · 09:00 a. m. – 12:00 p. m.») y solo los cupos con lugar.
    await within(cupo).findByRole('option', { name: 'Mié 16 dic · 09:00 a. m. – 12:00 p. m.' });
    expect(within(cupo).queryByRole('option', { name: /17 dic/ })).not.toBeInTheDocument();
    fireEvent.change(cupo, { target: { value: CUPO } });
    fireEvent.click(within(panel).getByRole('checkbox', { name: /Limpieza de nevera/ }));

    // Resumen: 1,800 + 500 = 2,300; ITBIS 18 % = 414; total 2,714.
    const resumen = panel.querySelector('#nr-sum') as HTMLElement;
    expect(within(resumen).getByText('Servicio').nextSibling).toHaveTextContent(dineroRD(1800));
    expect(within(resumen).getByText('Adicionales').nextSibling).toHaveTextContent(dineroRD(500));
    expect(within(resumen).getByText(/ITBIS \(18\s?%\)/).nextSibling).toHaveTextContent(dineroRD(414));
    expect(within(resumen).getByText('Total estimado').parentElement?.nextSibling).toHaveTextContent(dineroRD(2714));

    // Sin motivo no se envía nada.
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear reserva' }));
    expect(await within(panel).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmarPanel('Nueva reserva', 'Crear reserva');
    await waitFor(() => expect(peticiones('POST', '/admin/reservas')).toHaveLength(1));
    const envio = peticiones('POST', '/admin/reservas')[0];
    expect(envio.cuerpo).toEqual({
      idUsuario: HOGAR,
      idDireccion: DIRECCION,
      idCategoria: CATEGORIA,
      idCupo: CUPO,
      adicionales: [ADICIONAL],
      idMetodoPago: METODO,
      idTicket: TICKET,
      motivo: MOTIVO,
    });
    expect(envio.cabeceras['Idempotency-Key']).toMatch(/^[A-Za-z0-9_-]{8,100}$/);
    // Creada la reserva, el panel se cierra (y se va a su detalle).
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Nueva reserva' })).not.toBeInTheDocument());
  });

  it('no aparece en un ticket abierto por la empresa, ni sin manage_bookings en la lista', async () => {
    sesionAdmin('operaciones');
    api = apiTicket({ abiertoPor: 'empresa', idUsuario: null, idResponsable: uuid(192) });
    const acciones = await panelTicket();
    expect(within(acciones).queryByRole('button', { name: 'Nueva reserva' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('soporte');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas'),
    });
    abrir(<AdminBookingsPage />, '/admin/reservas');
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: /Nueva reserva/ })).not.toBeInTheDocument();
  });

  it('en la lista de reservas, con manage_bookings, el botón abre el panel con el select de tickets de hogares', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas'),
      'GET /admin/configuracion': ejemplo('GET', '/admin/configuracion'),
      'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', { idTicket: TICKET, codigo: 'TK-100', abiertoPor: 'hogar', estado: 'abierto' }),
    });
    abrir(<AdminBookingsPage />, '/admin/reservas');
    fireEvent.click(await screen.findByRole('button', { name: /Nueva reserva/ }));
    const panel = await screen.findByRole('dialog', { name: 'Nueva reserva' });
    expect(await within(panel).findByRole('option', { name: /TK-100/ })).toBeInTheDocument();
    expect(peticiones('GET', '/admin/tickets')[0].consulta).toMatchObject({ abiertoPor: 'hogar' });
  });
});

describe('M03-V01 · Filtro «Empresa» con búsqueda', () => {
  const datos = (extra: Record<string, Respuesta> = {}) => {
    const una = (idEmpresa: string, nombreComercial: string, estado: string) =>
      ejemploPagina('GET', '/admin/empresas', { idEmpresa, nombreComercial, estado }).elementos[0];
    const empresas = [una(EMPRESA, 'Limpieza Brillante', 'certificada'), una(uuid(940), 'Limpio Suspendido', 'suspendida'), una(uuid(941), 'Limpio Nuevo', 'pendiente')];
    return instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', { idEmpresa: EMPRESA, empresa: 'Limpieza Brillante' }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      'GET /admin/empresas': { ...ejemploPagina('GET', '/admin/empresas'), elementos: empresas, total: 3 },
      ...extra,
    });
  };
  const campo = () => screen.getByRole('combobox', { name: 'Buscar empresa' });

  it('no pide empresas al entrar; busca entre todas, marca las no certificadas y filtra por la escogida', async () => {
    sesionAdmin('operaciones');
    api = datos();
    abrir(<AdminBookingsPage />, '/admin/reservas');
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').length).toBeGreaterThan(0));
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);

    fireEvent.change(campo(), { target: { value: 'Lim' } });
    const suspendida = await screen.findByRole('option', { name: /Limpio Suspendido/ });
    expect(suspendida).toHaveTextContent('Suspendida');
    expect(screen.getByRole('option', { name: /Limpio Nuevo/ })).toHaveTextContent('Pendiente');
    expect(screen.getByRole('option', { name: /Limpieza Brillante/ })).not.toHaveTextContent('Certificada');
    // Sin filtro de estado.
    expect(peticiones('GET', '/admin/empresas').map((p) => p.consulta)).toEqual([{ q: 'Lim', pagina: '1', limite: '8' }]);

    fireEvent.mouseDown(suspendida);
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').some((p) => p.consulta.idEmpresa === uuid(940))).toBe(true));
    expect(campo()).toHaveValue('Limpio Suspendido');

    fireEvent.click(within(campo().closest('.search') as HTMLElement).getByRole('button', { name: 'Limpiar búsqueda' }));
    await waitFor(() => expect(campo()).toHaveValue(''));
  });

  it('con idEmpresa en la URL la barra muestra el nombre que viene en las reservas, sin pedir empresas', async () => {
    sesionAdmin('operaciones');
    api = datos();
    abrir(<AdminBookingsPage />, '/admin/reservas?idEmpresa=' + EMPRESA);
    await waitFor(() => expect(campo()).toHaveValue('Limpieza Brillante'));
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idEmpresa: EMPRESA });
    expect(peticiones('GET', '/admin/empresas')).toHaveLength(0);
  });

  it('si no hay reservas de esa empresa, pide solo su nombre', async () => {
    sesionAdmin('operaciones');
    api = datos({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {}, 0),
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
    });
    abrir(<AdminBookingsPage />, '/admin/reservas?idEmpresa=' + EMPRESA);
    await waitFor(() => expect(campo()).toHaveValue('Limpieza Brillante'));
    expect(peticiones('GET', '/admin/empresas').map((p) => p.ruta)).toEqual([expect.stringContaining(EMPRESA)]);
  });
});

describe('PW-74 · Reprogramar desde la reserva (con un ticket relacionado) y desde el ticket, con el aviso de la asignación perdida', () => {
  it('en el detalle: cupo de la misma empresa y ticket de la reserva; envía idCupo, idTicket y motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      [`GET /admin/reservas/${RESERVA}`]: reserva({
        tickets: [{ idTicket: TICKET, codigo: 'TK-100', tipo: 'cancelacion', prioridad: 'media', estado: 'abierto', fechaCreacion: '2026-12-09T10:00:00-04:00' }],
      }),
      [`GET ${base}/cupos`]: cupos,
      [`POST /admin/reservas/${RESERVA}/reprogramar`]: ejemplo('POST', '/admin/reservas/{id}/reprogramar', { ...reserva(), personalRetirado: false }),
    });
    abrirDetalle();
    fireEvent.click(await screen.findByRole('button', { name: 'Reprogramar' }));
    const panel = screen.getByRole('dialog', { name: 'Reprogramar reserva' });
    const cupo = within(panel).getByLabelText('Cupo nuevo');
    await within(cupo).findByRole('option', { name: 'Miércoles 16 dic · 09:00 a. m. – 12:00 p. m.' });
    // Sin cupo ni ticket no se envía.
    confirmarPanel('Reprogramar reserva', 'Reprogramar');
    expect(peticiones('POST')).toHaveLength(0);
    fireEvent.change(cupo, { target: { value: CUPO } });
    fireEvent.change(within(panel).getByLabelText('Ticket de la solicitud'), { target: { value: TICKET } });
    confirmarPanel('Reprogramar reserva', 'Reprogramar');
    await waitFor(() => expect(peticiones('POST', '/reprogramar')).toHaveLength(1));
    expect(peticiones('POST', '/reprogramar')[0].cuerpo).toEqual({ idCupo: CUPO, idTicket: TICKET, motivo: MOTIVO });
  });

  it('desde el ticket de la empresa: cupo de la misma empresa, aviso previo y aviso de personalRetirado', async () => {
    sesionAdmin('operaciones');
    api = apiTicket(
      { abiertoPor: 'empresa', idUsuario: null, idResponsable: uuid(192), idReserva: RESERVA },
      {
        [`GET /admin/reservas/${RESERVA}`]: reserva(),
        [`GET ${base}/cupos`]: cupos,
        [`POST /admin/reservas/${RESERVA}/reprogramar`]: ejemplo('POST', '/admin/reservas/{id}/reprogramar', {
          ...reserva({ personal: null, fechaHora: '2026-12-16T09:00:00-04:00' }),
          personalRetirado: true,
        }),
      }
    );
    const acciones = await panelTicket();
    fireEvent.click(await within(acciones).findByRole('button', { name: 'Reprogramar la reserva POP-88' }));
    const panel = screen.getByRole('dialog', { name: 'Reprogramar reserva' });
    // El panel avisa antes: si Ana no puede, pierde la asignación y la reserva queda confirmada sin personal.
    expect(panel).toHaveTextContent('Si Ana Gómez no puede en el horario nuevo, pierde la asignación y la reserva queda confirmada sin personal');
    // El ticket ya viene escogido: no hay lista de tickets.
    expect(within(panel).queryByLabelText('Ticket de la solicitud')).not.toBeInTheDocument();
    const cupo = within(panel).getByLabelText('Cupo nuevo');
    await within(cupo).findByRole('option', { name: 'Miércoles 16 dic · 09:00 a. m. – 12:00 p. m.' });
    // Sin cupo no se envía.
    confirmarPanel('Reprogramar reserva', 'Reprogramar');
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(cupo, { target: { value: CUPO } });
    confirmarPanel('Reprogramar reserva', 'Reprogramar');
    await waitFor(() => expect(peticiones('POST', '/reprogramar')).toHaveLength(1));
    await waitFor(() => expect(useUIStore.getState().toasts.map((t) => t.title)).toContain(AVISO_PERSONAL_RETIRADO('Ana Gómez')));
    expect(peticiones('POST', '/reprogramar')[0].cuerpo).toEqual({ idCupo: CUPO, idTicket: TICKET, motivo: MOTIVO });
    // Los cupos son de la empresa de la reserva.
    expect(peticiones('GET', `${base}/cupos`)).toHaveLength(1);
  });
});

describe('PW-75 · Resolver una reserva que requiere revisión', () => {
  const enRevision = (extra: Record<string, Respuesta> = {}) =>
    instalarApiFalsa({
      [`GET /admin/reservas/${RESERVA}`]: reserva({
        estado: 'en_ejecucion',
        requiereRevision: true,
        motivoRevision: 'Pasó la hora de fin sin cerrar',
        pago: { ...(reserva().pago as Record<string, unknown>), montoCobradoCentavos: 271400, montoReembolsadoCentavos: 0 },
      }),
      ...extra,
    });

  it('la lista pide requiereRevision al servidor (también con ?rev=1)', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', { requiereRevision: true }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas'),
    });
    abrir(<AdminBookingsPage />, '/admin/reservas?rev=1');
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').some((p) => p.consulta.requiereRevision === 'true')).toBe(true));
    expect(await screen.findByText('Revisar', { selector: '.badge, .badge *' })).toBeInTheDocument();
  });

  it('marcar como completada envía la hora de fin real', async () => {
    sesionAdmin('operaciones');
    api = enRevision({
      [`POST /admin/reservas/${RESERVA}/resolver-revision`]: ejemplo('POST', '/admin/reservas/{id}/resolver-revision', {
        ...reserva({ estado: 'completada' }),
        reembolsoCentavos: 0,
      }),
    });
    abrirDetalle();
    expect(await screen.findByText('Pasó la hora de fin sin cerrar')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar como completada' }));
    const panel = screen.getByRole('dialog', { name: 'Marcar como completada' });
    fireEvent.change(within(panel).getByLabelText('Fecha'), { target: { value: '2026-12-10' } });
    fireEvent.change(within(panel).getByLabelText('Hora de fin real'), { target: { value: '15:30' } });
    confirmarPanel('Marcar como completada', 'Marcar completada');
    await waitFor(() => expect(peticiones('POST', '/resolver-revision')).toHaveLength(1));
    expect(peticiones('POST', '/resolver-revision')[0].cuerpo).toEqual({ accion: 'completar', horaFinReal: '2026-12-10T15:30:00-04:00', motivo: MOTIVO });
  });

  it('cancelar y reembolsar: con tope en lo cobrado, y envía montoReembolsoCentavos', async () => {
    sesionAdmin('operaciones');
    api = enRevision({
      [`POST /admin/reservas/${RESERVA}/resolver-revision`]: ejemplo('POST', '/admin/reservas/{id}/resolver-revision', {
        ...reserva({ estado: 'cancelada' }),
        reembolsoCentavos: 100000,
      }),
    });
    abrirDetalle();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar y reembolsar' }));
    const panel = screen.getByRole('dialog', { name: 'Cancelar y reembolsar' });
    // Parte con el total cobrado.
    expect(within(panel).getByLabelText('Monto a reembolsar (RD$)')).toHaveValue(2714);
    fireEvent.change(within(panel).getByLabelText('Monto a reembolsar (RD$)'), { target: { value: '3000' } });
    confirmarPanel('Cancelar y reembolsar', 'Cancelar y reembolsar');
    expect(await within(panel).findByText(/El reembolso va de/)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);
    fireEvent.change(within(panel).getByLabelText('Monto a reembolsar (RD$)'), { target: { value: '1000' } });
    confirmarPanel('Cancelar y reembolsar', 'Cancelar y reembolsar');
    await waitFor(() => expect(peticiones('POST', '/resolver-revision')).toHaveLength(1));
    expect(peticiones('POST', '/resolver-revision')[0].cuerpo).toEqual({ accion: 'cancelar', montoReembolsoCentavos: 100000, motivo: MOTIVO });
  });
});

describe('PW-76 · Asignar solo del personal sugerido, instrucciones y cancelar con motivo de 5 a 500', () => {
  it('asigna desde personal-sugerido, edita las instrucciones y no cancela con un motivo corto', async () => {
    sesionAdmin('operaciones');
    const sinPersonal = reserva({ personal: null });
    api = instalarApiFalsa({
      [`GET /admin/reservas/${RESERVA}`]: sinPersonal,
      [`GET /admin/reservas/${RESERVA}/personal-sugerido`]: {
        elementos: [
          { idPersonal: ANA, nombres: 'Ana', apellidos: 'Gómez' },
          { idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Peña' },
        ],
      },
      [`POST /admin/reservas/${RESERVA}/asignar`]: reserva(),
      [`PATCH /admin/reservas/${RESERVA}`]: reserva({ notas: 'Tocar el timbre dos veces' }),
    });
    abrirDetalle();
    fireEvent.click(await screen.findByRole('button', { name: 'Asignar personal' }));
    const asignar = screen.getByRole('dialog', { name: 'Asignar personal' });
    fireEvent.click(await within(asignar).findByRole('radio', { name: /Rosa Peña/ }));
    confirmarPanel('Asignar personal', 'Asignar');
    await waitFor(() => expect(peticiones('POST', '/asignar')).toHaveLength(1));
    expect(peticiones('POST', '/asignar')[0].cuerpo).toEqual({ idPersonal: ROSA, motivo: MOTIVO });

    fireEvent.click(await screen.findByRole('button', { name: 'Editar instrucciones' }));
    const editar = screen.getByRole('dialog', { name: 'Editar instrucciones del servicio' });
    expect(within(editar).getByLabelText('Instrucciones')).toHaveValue('Tocar el timbre');
    fireEvent.change(within(editar).getByLabelText('Instrucciones'), { target: { value: 'Tocar el timbre dos veces' } });
    confirmarPanel('Editar instrucciones del servicio', 'Guardar instrucciones');
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ instrucciones: 'Tocar el timbre dos veces', motivo: MOTIVO });

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar por intervención' }));
    const cancelar = screen.getByRole('dialog', { name: 'Motivo del cambio' });
    fireEvent.change(within(cancelar).getByLabelText(/Motivo/), { target: { value: 'Sí' } });
    fireEvent.click(within(cancelar).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await within(cancelar).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST', '/cancelar')).toHaveLength(0);
  });

  it('reasignar no ofrece el motivo automático y cancelar por intervención envía el motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      [`GET /admin/reservas/${RESERVA}`]: reserva(),
      [`GET /admin/reservas/${RESERVA}/personal-sugerido`]: { elementos: [{ idPersonal: ROSA, nombres: 'Rosa', apellidos: 'Peña' }] },
      [`POST /admin/reservas/${RESERVA}/reasignar`]: reserva(),
      [`POST /admin/reservas/${RESERVA}/cancelar`]: ejemplo('POST', '/admin/reservas/{id}/cancelar', { estado: 'cancelada', reembolsoCentavos: 271400 }),
    });
    abrirDetalle();
    fireEvent.click(await screen.findByRole('button', { name: 'Reasignar personal' }));
    const panel = screen.getByRole('dialog', { name: 'Reasignar personal' });
    expect(within(panel).queryByText('Personal elegido por su capacidad y profesionalismo')).not.toBeInTheDocument();
    await within(panel).findByRole('radio', { name: /Rosa Peña/ });
    confirmarPanel('Reasignar personal', 'Reasignar');
    await waitFor(() => expect(peticiones('POST', '/reasignar')).toHaveLength(1));
    expect(peticiones('POST', '/reasignar')[0].cuerpo).toEqual({ idPersonal: ROSA, motivo: MOTIVO });

    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar por intervención' }));
    const dialogo = screen.getByRole('dialog', { name: 'Motivo del cambio' });
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: MOTIVO } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(peticiones('POST', '/cancelar')).toHaveLength(1));
    expect(peticiones('POST', '/cancelar')[0].cuerpo).toEqual({ motivo: MOTIVO });
  });

  it('por estado: agendada solo reprograma e instrucciones; en camino solo cancela por intervención; completada, nada', async () => {
    sesionAdmin('operaciones');
    const botones = async (estado: string) => {
      api = instalarApiFalsa({ [`GET /admin/reservas/${RESERVA}`]: reserva({ estado, personal: null }) });
      abrirDetalle();
      await screen.findByText(/POP-88 ·/);
      const nombres = ['Asignar personal', 'Reasignar personal', 'Editar instrucciones', 'Reprogramar', 'Cancelar por intervención'].filter((n) =>
        screen.queryByRole('button', { name: n })
      );
      cleanup();
      api.restaurar();
      return nombres;
    };
    expect(await botones('agendada')).toEqual(['Editar instrucciones', 'Reprogramar']);
    expect(await botones('confirmada')).toEqual(['Asignar personal', 'Editar instrucciones', 'Reprogramar', 'Cancelar por intervención']);
    expect(await botones('en_camino')).toEqual(['Editar instrucciones', 'Cancelar por intervención']);
    expect(await botones('completada')).toEqual([]);
  });
});

describe('PW-77 · Soporte ve reservas y tickets sin acciones de reservas', () => {
  it('sin manage_bookings no hay asignar, instrucciones, cancelar, nueva reserva ni reprogramar', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({ [`GET /admin/reservas/${RESERVA}`]: reserva({ requiereRevision: true }) });
    abrirDetalle();
    expect(await screen.findByText(/POP-88 ·/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Asignar|Reasignar|Editar instrucciones|Cancelar|Marcar como completada|Reprogramar/ })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    api = apiTicket({ idReserva: RESERVA }, { [`GET /admin/reservas/${RESERVA}`]: reserva() });
    const acciones = await panelTicket();
    expect(within(acciones).queryByRole('button', { name: 'Nueva reserva' })).not.toBeInTheDocument();
    expect(within(acciones).queryByRole('button', { name: /Reprogramar/ })).not.toBeInTheDocument();
    expect(['POST', 'PUT', 'PATCH', 'DELETE'].flatMap((m) => peticiones(m))).toHaveLength(0);
  });
});
