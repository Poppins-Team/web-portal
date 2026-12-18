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
import { AVISO_PERSONAL_RETIRADO } from '@/features/admin/reservas/comun';
import { formatCurrencyRD } from '@/utils/format';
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
  await screen.findByText(/TK-100 ·/);
  return screen.getByRole('region', { name: 'Acciones' });
}

/** Diálogo de una acción: llena el motivo y confirma con el botón `confirmar`. */
function confirmarDialogo(titulo: string, confirmar: string, motivo = MOTIVO) {
  const dialogo = screen.getByRole('dialog', { name: titulo });
  fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(dialogo).getByRole('button', { name: confirmar }));
  return dialogo;
}

describe('PW-73 · Nueva reserva solo desde un ticket del hogar, con resumen y total, enviando idTicket', () => {
  it('arma la reserva con la empresa del servidor, muestra el total con ITBIS y envía idTicket sin idEmpresa', async () => {
    sesionAdmin('operaciones');
    api = apiTicket(
      {},
      {
        ...datosNuevaReserva,
        'POST /admin/reservas': ejemplo('POST', '/admin/reservas', {
          idReserva: RESERVA,
          codigo: 'POP-90',
          estado: 'agendada',
          // Distinto del estimado a propósito: el portal muestra el total que devuelve la API.
          totalCentavos: 271500,
          sesionPago: { referencia: 'REF-9', urlPago: 'https://pasarela.do/pagar/REF-9', expira: '2026-12-11T10:25:00-04:00' },
        }),
      }
    );
    const acciones = await panelTicket();
    fireEvent.click(within(acciones).getByRole('button', { name: 'Nueva reserva' }));
    const seccion = within(acciones).getByRole('region', { name: 'Nueva reserva' });
    const form = await within(seccion).findByRole('form', { name: 'Datos de la nueva reserva' });
    // La dirección principal y el método predeterminado del hogar ya vienen escogidos.
    expect(within(form).getByLabelText('Dirección')).toHaveValue(DIRECCION);
    expect(within(form).getByLabelText('Método de pago guardado')).toHaveValue(METODO);

    fireEvent.change(within(form).getByLabelText('Categoría'), { target: { value: CATEGORIA } });
    fireEvent.change(within(form).getByLabelText('Buscar empresa'), { target: { value: 'Brillante' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    // La búsqueda es del servidor: solo certificadas.
    fireEvent.click(await within(form).findByRole('radio', { name: 'Limpieza Brillante' }));
    expect(peticiones('GET', '/admin/empresas')[0].consulta).toMatchObject({ q: 'Brillante', estado: 'certificada' });

    const cupo = await within(form).findByLabelText('Cupo');
    expect(within(cupo).getByRole('option', { name: /lleno/ })).toBeDisabled();
    fireEvent.change(cupo, { target: { value: CUPO } });
    fireEvent.click(within(form).getByRole('checkbox', { name: /Limpieza de nevera/ }));

    // Resumen: 1,800 + 500 = 2,300; ITBIS 18 % = 414; total 2,714.
    const resumen = within(form).getByRole('region', { name: 'Resumen' });
    expect(within(resumen).getByText('Subtotal').nextSibling).toHaveTextContent(formatCurrencyRD(2300));
    expect(within(resumen).getByText('ITBIS (18 %)').nextSibling).toHaveTextContent(formatCurrencyRD(414));
    expect(within(resumen).getByText('Total estimado').nextSibling).toBe(within(resumen).getByTestId('total-reserva'));
    expect(within(resumen).getByTestId('total-reserva')).toHaveTextContent(formatCurrencyRD(2714));

    // Sin motivo no se envía nada.
    fireEvent.click(within(form).getByRole('button', { name: 'Confirmar reserva' }));
    expect(await within(form).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText(/Motivo/), { target: { value: MOTIVO } });
    fireEvent.click(within(form).getByRole('button', { name: 'Confirmar reserva' }));
    expect(await within(seccion).findByRole('status')).toHaveTextContent('POP-90');
    expect(within(seccion).getByTestId('total-real')).toHaveTextContent(formatCurrencyRD(2715));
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
    expect(within(seccion).getByRole('link', { name: 'https://pasarela.do/pagar/REF-9' })).toBeInTheDocument();
    expect(within(seccion).getByRole('link', { name: 'Ver la reserva →' })).toHaveAttribute('href', `/admin/reservas?id=${RESERVA}`);
  });

  it('no aparece en un ticket abierto por la empresa ni en la lista de reservas', async () => {
    sesionAdmin('operaciones');
    api = apiTicket({ abiertoPor: 'empresa', idUsuario: null, idResponsable: uuid(192) });
    const acciones = await panelTicket();
    expect(within(acciones).queryByRole('button', { name: 'Nueva reserva' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
    });
    abrir(<AdminBookingsPage />, '/admin/reservas');
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').length).toBeGreaterThan(0));
    expect(screen.queryByRole('button', { name: /Nueva reserva/ })).not.toBeInTheDocument();
  });
});

describe('PW-74 · Reprogramar solo desde un ticket y avisa de la asignación perdida', () => {
  it('no aparece en el detalle de la reserva', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      [`GET /admin/reservas/${RESERVA}`]: reserva(),
    });
    abrir(<AdminBookingsPage />, `/admin/reservas?id=${RESERVA}`);
    expect(await screen.findByText('Reserva POP-88')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reasignar personal' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Reprogramar/ })).not.toBeInTheDocument();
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
    const dialogo = screen.getByRole('dialog', { name: 'Reprogramar la reserva' });
    // El diálogo avisa antes: si Ana no puede, pierde la asignación y la reserva queda confirmada sin personal.
    expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent(
      'Si Ana Gómez no puede en el horario nuevo, pierde la asignación y la reserva queda confirmada sin personal'
    );
    const cupo = within(dialogo).getByLabelText('Cupo nuevo');
    await within(cupo).findByRole('option', { name: /2 libres/ });
    // Sin cupo no se envía.
    confirmarDialogo('Reprogramar la reserva', 'Reprogramar');
    expect(await within(dialogo).findByText('Escoge el cupo nuevo.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(cupo, { target: { value: CUPO } });
    confirmarDialogo('Reprogramar la reserva', 'Reprogramar');
    expect(await within(acciones).findByRole('alert')).toHaveTextContent(AVISO_PERSONAL_RETIRADO('Ana Gómez'));
    expect(peticiones('POST', '/reprogramar')[0].cuerpo).toEqual({ idCupo: CUPO, idTicket: TICKET, motivo: MOTIVO });
    // Los cupos son de la empresa de la reserva.
    expect(peticiones('GET', `${base}/cupos`)).toHaveLength(1);
  });
});

describe('PW-75 · Resolver una reserva que requiere revisión', () => {
  const enRevision = (extra: Record<string, Respuesta> = {}) =>
    instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', { requiereRevision: true }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      [`GET /admin/reservas/${RESERVA}`]: reserva({
        estado: 'en_ejecucion',
        requiereRevision: true,
        motivoRevision: 'Pasó la hora de fin sin cerrar',
        pago: { ...(reserva().pago as Record<string, unknown>), montoCobradoCentavos: 271400, montoReembolsadoCentavos: 0 },
      }),
      ...extra,
    });

  it('la bandeja pide requiereRevision al servidor; marcar como completada envía la hora de fin real', async () => {
    sesionAdmin('operaciones');
    api = enRevision({
      [`POST /admin/reservas/${RESERVA}/resolver-revision`]: ejemplo('POST', '/admin/reservas/{id}/resolver-revision', {
        ...reserva({ estado: 'completada' }),
        reembolsoCentavos: 0,
      }),
    });
    abrir(<AdminBookingsPage />, `/admin/reservas?requiereRevision=true&id=${RESERVA}`);
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').some((p) => p.consulta.requiereRevision === 'true')).toBe(true));
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar como completada' }));
    const dialogo = screen.getByRole('dialog', { name: 'Marcar como completada' });
    confirmarDialogo('Marcar como completada', 'Marcar como completada');
    expect(await within(dialogo).findByText('Indica la fecha y la hora en que terminó el servicio.')).toBeInTheDocument();
    fireEvent.change(within(dialogo).getByLabelText('Fecha de fin'), { target: { value: '2026-12-10' } });
    fireEvent.change(within(dialogo).getByLabelText('Hora de fin'), { target: { value: '15:30' } });
    confirmarDialogo('Marcar como completada', 'Marcar como completada');
    await waitFor(() => expect(peticiones('POST', '/resolver-revision')).toHaveLength(1));
    expect(peticiones('POST', '/resolver-revision')[0].cuerpo).toEqual({ accion: 'completar', horaFinReal: '2026-12-10T15:30:00-04:00', motivo: MOTIVO });
  });

  it('cancelar y reembolsar: parcial con tope en lo cobrado, y envía montoReembolsoCentavos', async () => {
    sesionAdmin('operaciones');
    api = enRevision({
      [`POST /admin/reservas/${RESERVA}/resolver-revision`]: ejemplo('POST', '/admin/reservas/{id}/resolver-revision', {
        ...reserva({ estado: 'cancelada' }),
        reembolsoCentavos: 100000,
      }),
    });
    abrir(<AdminBookingsPage />, `/admin/reservas?id=${RESERVA}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar y reembolsar' }));
    const dialogo = screen.getByRole('dialog', { name: 'Cancelar y reembolsar' });
    expect(within(dialogo).getByRole('radio', { name: `Total (${formatCurrencyRD(2714)})` })).toBeChecked();
    fireEvent.click(within(dialogo).getByRole('radio', { name: 'Parcial' }));
    fireEvent.change(within(dialogo).getByLabelText('Monto a reembolsar (RD$)'), { target: { value: '3000' } });
    confirmarDialogo('Cancelar y reembolsar', 'Cancelar y reembolsar');
    expect(await within(dialogo).findByText(`El reembolso no puede pasar de ${formatCurrencyRD(2714)}.`)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);
    fireEvent.change(within(dialogo).getByLabelText('Monto a reembolsar (RD$)'), { target: { value: '1000' } });
    confirmarDialogo('Cancelar y reembolsar', 'Cancelar y reembolsar');
    await waitFor(() => expect(peticiones('POST', '/resolver-revision')).toHaveLength(1));
    expect(peticiones('POST', '/resolver-revision')[0].cuerpo).toEqual({ accion: 'cancelar', montoReembolsoCentavos: 100000, motivo: MOTIVO });
  });
});

describe('PW-76 · Asignar solo del personal sugerido, instrucciones y cancelar con motivo de 5 a 500', () => {
  it('asigna desde personal-sugerido, edita las instrucciones y no cancela con un motivo corto', async () => {
    sesionAdmin('operaciones');
    const sinPersonal = reserva({ personal: null });
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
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
    abrir(<AdminBookingsPage />, `/admin/reservas?id=${RESERVA}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Asignar personal' }));
    const asignar = screen.getByRole('dialog', { name: 'Asignar personal' });
    fireEvent.click(await within(asignar).findByRole('radio', { name: 'Rosa Peña' }));
    confirmarDialogo('Asignar personal', 'Asignar personal');
    await waitFor(() => expect(peticiones('POST', '/asignar')).toHaveLength(1));
    expect(peticiones('POST', '/asignar')[0].cuerpo).toEqual({ idPersonal: ROSA, motivo: MOTIVO });

    fireEvent.click(await screen.findByRole('button', { name: 'Editar instrucciones' }));
    const editar = screen.getByRole('dialog', { name: 'Editar instrucciones' });
    expect(within(editar).getByLabelText('Instrucciones del servicio')).toHaveValue('Tocar el timbre');
    fireEvent.change(within(editar).getByLabelText('Instrucciones del servicio'), { target: { value: 'Tocar el timbre dos veces' } });
    confirmarDialogo('Editar instrucciones', 'Editar instrucciones');
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ instrucciones: 'Tocar el timbre dos veces', motivo: MOTIVO });

    fireEvent.click(await screen.findByRole('button', { name: '✕ Cancelar por intervención' }));
    const cancelar = confirmarDialogo('Cancelar la reserva POP-88 por intervención', 'Confirmar cancelación', 'Sí');
    expect(await within(cancelar).findByText('El motivo necesita al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST', '/cancelar')).toHaveLength(0);
  });
});

describe('PW-77 · Soporte ve reservas y tickets sin acciones de reservas', () => {
  it('sin manage_bookings no hay asignar, instrucciones, cancelar, nueva reserva ni reprogramar', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      [`GET /admin/reservas/${RESERVA}`]: reserva({ requiereRevision: true }),
    });
    abrir(<AdminBookingsPage />, `/admin/reservas?id=${RESERVA}`);
    expect(await screen.findByText('Reserva POP-88')).toBeInTheDocument();
    expect(screen.getByText(/solo permite consultar/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Asignar|Reasignar|Editar instrucciones|Cancelar|Marcar como completada/ })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    api = apiTicket({ idReserva: RESERVA }, { [`GET /admin/reservas/${RESERVA}`]: reserva() });
    const acciones = await panelTicket();
    expect(within(acciones).queryByRole('button', { name: 'Nueva reserva' })).not.toBeInTheDocument();
    expect(within(acciones).queryByRole('button', { name: /Reprogramar/ })).not.toBeInTheDocument();
    expect(['POST', 'PUT', 'PATCH', 'DELETE'].flatMap((m) => peticiones(m))).toHaveLength(0);
  });
});
