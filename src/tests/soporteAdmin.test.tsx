/**
 * PW-78 a PW-82 (ORDEN-ALAN-WEB-5, Y7): tickets a nombre de un hogar o de una empresa, reabrir y cambiar tipo o
 * prioridad, avisos manuales con vista previa, incidencias desde la reserva y moderación con motivo. Rutas publicadas en
 * el backend 1c02c0c (BACKEND-3 G7); todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AdminBookingDetailPage } from '@/features/admin/pages/AdminBookingDetailPage';
import { AdminReviewsPage } from '@/features/admin/pages/AdminReviewsPage';
import { instalarApiFalsa, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const TICKET = uuid(780);
const NUEVO = uuid(781);
const HOGAR = uuid(782);
const RESPONSABLE = uuid(783);
const EMPRESA = uuid(784);
const RESERVA = uuid(785);
const ANA = uuid(786);
const RESENA = uuid(787);
const MOTIVO = 'El hogar llamó al centro de servicio';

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

/** El detalle de la reserva en `/admin/reservas/:id` (M03-V05). */
function abrirReserva() {
  return render(
    <MemoryRouter initialEntries={[`/admin/reservas/${RESERVA}`]}>
      <Routes>
        <Route path="/admin/reservas/:id" element={<AdminBookingDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

const ticket = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/tickets/{id}', {
    idTicket: TICKET,
    codigo: 'TK-100',
    tipo: 'problema_servicio',
    prioridad: 'media',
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

const configuracion = ejemplo('GET', '/admin/configuracion', { slaHoras: { alta: 4, media: 24, baja: null } });

const cuentaHogar = ejemploPagina('GET', '/admin/cuentas', {
  id: HOGAR,
  rol: 'hogar',
  nombres: 'Carmen',
  apellidos: 'Díaz',
  correo: 'carmen@correo.do',
  estado: 'activa',
  nivel: null,
  idEmpresa: null,
  empresa: null,
});

const cuentaResponsable = ejemploPagina('GET', '/admin/cuentas', {
  id: RESPONSABLE,
  rol: 'responsable',
  nombres: 'Luis',
  apellidos: 'Peña',
  correo: 'luis@brillante.do',
  estado: 'activa',
  nivel: null,
  idEmpresa: EMPRESA,
  empresa: 'Limpieza Brillante',
});

const reservasDe = ejemploPagina('GET', '/admin/reservas', { idReserva: RESERVA, codigo: 'POP-88', categoria: 'Limpieza general' });

function apiSoporte(extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/tickets': ejemploPagina('GET', '/admin/tickets', { idTicket: TICKET }),
    'GET /admin/configuracion': configuracion,
    ...extra,
  });
}

function dialogo(titulo: string | RegExp) {
  return screen.getByRole('dialog', { name: titulo });
}

function confirmar(titulo: string | RegExp, boton: string, motivo = MOTIVO) {
  const d = dialogo(titulo);
  fireEvent.change(within(d).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(d).getByRole('button', { name: boton }));
  return d;
}

async function abrirNuevoTicket() {
  abrir(<AdminSupportPage />, '/admin/soporte');
  fireEvent.click(await screen.findByRole('button', { name: '+ Nuevo ticket' }));
  return screen.getByRole('form', { name: 'Datos del nuevo ticket' });
}

describe('PW-78 · Nuevo ticket a nombre de un hogar o de una empresa', () => {
  it('a nombre de un hogar: busca en el servidor, reserva opcional, sin "Solicitud de categoría" y no sale sin motivo', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      'GET /admin/cuentas': cuentaHogar,
      'GET /admin/reservas': reservasDe,
      'POST /admin/tickets': ticket({ idTicket: NUEVO, codigo: 'TK-200', prioridad: 'alta', idReserva: RESERVA }),
      [`GET /admin/tickets/${NUEVO}`]: ticket({ idTicket: NUEVO, codigo: 'TK-200', prioridad: 'alta', idReserva: RESERVA }),
    });
    const form = await abrirNuevoTicket();

    fireEvent.change(within(form).getByLabelText('Buscar el hogar'), { target: { value: 'Carmen' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await within(form).findByRole('radio', { name: /Carmen Díaz/ }));
    // La búsqueda es del servidor, por rol y texto.
    expect(peticiones('GET', '/admin/cuentas')[0].consulta).toMatchObject({ rol: 'hogar', q: 'Carmen' });

    const reserva = within(form).getByLabelText('Reserva (opcional)');
    await within(reserva).findByRole('option', { name: /POP-88/ });
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idUsuario: HOGAR });
    fireEvent.change(reserva, { target: { value: RESERVA } });

    const tipo = within(form).getByLabelText('Tipo');
    expect(within(tipo).queryByRole('option', { name: 'Solicitud de categoría' })).not.toBeInTheDocument();
    fireEvent.change(tipo, { target: { value: 'cobro_incorrecto' } });
    fireEvent.change(within(form).getByLabelText('Prioridad'), { target: { value: 'alta' } });
    fireEvent.change(within(form).getByLabelText('Asunto'), { target: { value: 'Cobro doble' } });
    fireEvent.change(within(form).getByLabelText('Mensaje'), { target: { value: 'Le cobraron dos veces la reserva' } });

    fireEvent.click(within(form).getByRole('button', { name: 'Abrir ticket' }));
    const d = dialogo('Abrir el ticket a nombre de Carmen Díaz');
    const pasa = within(d).getByRole('list', { name: 'Qué va a pasar' });
    expect(pasa).toHaveTextContent('Se abre a nombre de Carmen Díaz, como si lo hubiera abierto el hogar.');
    expect(pasa).toHaveTextContent('El SLA vence 4 horas desde ahora (prioridad alta).');

    // Sin motivo no se envía nada.
    fireEvent.click(within(d).getByRole('button', { name: 'Abrir ticket' }));
    expect(await within(d).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmar('Abrir el ticket a nombre de Carmen Díaz', 'Abrir ticket');
    await waitFor(() => expect(peticiones('POST', '/admin/tickets')).toHaveLength(1));
    expect(peticiones('POST', '/admin/tickets')[0].cuerpo).toEqual({
      idUsuario: HOGAR,
      idReserva: RESERVA,
      tipo: 'cobro_incorrecto',
      prioridad: 'alta',
      asunto: 'Cobro doble',
      mensaje: 'Le cobraron dos veces la reserva',
      motivo: MOTIVO,
    });
    // Se abre el ticket nuevo en el panel.
    expect(await screen.findByText(/TK-200 ·/)).toBeInTheDocument();
  });

  it('a nombre de una empresa: escoge el responsable, ofrece "Solicitud de categoría" y envía idResponsable', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      'GET /admin/cuentas': cuentaResponsable,
      'GET /admin/reservas': reservasDe,
      'POST /admin/tickets': ticket({ idTicket: NUEVO, codigo: 'TK-201', abiertoPor: 'empresa', idUsuario: null, idResponsable: RESPONSABLE }),
      [`GET /admin/tickets/${NUEVO}`]: ticket({ idTicket: NUEVO, codigo: 'TK-201', abiertoPor: 'empresa', idUsuario: null, idResponsable: RESPONSABLE }),
    });
    const form = await abrirNuevoTicket();
    fireEvent.click(within(form).getByRole('radio', { name: 'Una empresa' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await within(form).findByRole('radio', { name: /Luis Peña.*Limpieza Brillante/ }));
    expect(peticiones('GET', '/admin/cuentas')[0].consulta).toMatchObject({ rol: 'responsable' });
    await within(within(form).getByLabelText('Reserva (opcional)')).findByRole('option', { name: /POP-88/ });
    // Las reservas son las de la empresa del responsable.
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idEmpresa: EMPRESA });

    fireEvent.change(within(form).getByLabelText('Tipo'), { target: { value: 'solicitud_categoria' } });
    fireEvent.change(within(form).getByLabelText('Prioridad'), { target: { value: 'baja' } });
    fireEvent.change(within(form).getByLabelText('Asunto'), { target: { value: 'Nueva categoría' } });
    fireEvent.change(within(form).getByLabelText('Mensaje'), { target: { value: 'Quieren ofrecer jardinería' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Abrir ticket' }));
    const pasa = within(dialogo('Abrir el ticket a nombre de Luis Peña')).getByRole('list', { name: 'Qué va a pasar' });
    expect(pasa).toHaveTextContent('como si lo hubiera abierto la empresa');
    expect(pasa).toHaveTextContent('La prioridad baja no tiene SLA');

    confirmar('Abrir el ticket a nombre de Luis Peña', 'Abrir ticket');
    await waitFor(() => expect(peticiones('POST', '/admin/tickets')).toHaveLength(1));
    expect(peticiones('POST', '/admin/tickets')[0].cuerpo).toEqual({
      idResponsable: RESPONSABLE,
      tipo: 'solicitud_categoria',
      prioridad: 'baja',
      asunto: 'Nueva categoría',
      mensaje: 'Quieren ofrecer jardinería',
      motivo: MOTIVO,
    });
  });
});

describe('PW-79 · Reabrir y cambiar tipo o prioridad', () => {
  it('un ticket resuelto solo se reabre, con motivo y sin tocar el SLA', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      [`GET /admin/tickets/${TICKET}`]: ticket({ estado: 'resuelto', resolucion: 'Se reembolsó', fechaResolucion: '2026-12-10T10:00:00-04:00' }),
      [`POST /admin/tickets/${TICKET}/reabrir`]: ticket({ estado: 'abierto' }),
    });
    abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
    await screen.findByText(/TK-100 ·/);
    const acciones = screen.getByRole('region', { name: 'Acciones' });
    expect(within(acciones).queryByRole('button', { name: 'Cambiar tipo o prioridad' })).not.toBeInTheDocument();

    fireEvent.click(within(acciones).getByRole('button', { name: 'Reabrir' }));
    const pasa = within(dialogo('Reabrir el ticket TK-100')).getByRole('list', { name: 'Qué va a pasar' });
    expect(pasa).toHaveTextContent('El ticket vuelve a "Abierto".');
    expect(pasa).toHaveTextContent('El SLA no cambia y no se le envía aviso a nadie.');
    confirmar('Reabrir el ticket TK-100', 'Reabrir');
    await waitFor(() => expect(peticiones('POST', '/reabrir')).toHaveLength(1));
    expect(peticiones('POST', '/reabrir')[0].cuerpo).toEqual({ motivo: MOTIVO });
    expect(await within(screen.getByRole('region', { name: 'Acciones' })).findByRole('button', { name: 'Cambiar tipo o prioridad' })).toBeInTheDocument();
  });

  it('cambiar la prioridad envía solo lo que cambió y explica el SLA nuevo', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      [`GET /admin/tickets/${TICKET}`]: ticket(),
      [`PATCH /admin/tickets/${TICKET}`]: ticket({ prioridad: 'alta' }),
    });
    abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
    await screen.findByText(/TK-100 ·/);
    const acciones = screen.getByRole('region', { name: 'Acciones' });
    expect(within(acciones).queryByRole('button', { name: 'Reabrir' })).not.toBeInTheDocument();

    fireEvent.click(within(acciones).getByRole('button', { name: 'Cambiar tipo o prioridad' }));
    const d = dialogo('Cambiar el ticket TK-100');
    // El ticket lo abrió un hogar: no puede pasar a "Solicitud de categoría".
    expect(within(within(d).getByLabelText('Tipo')).queryByRole('option', { name: 'Solicitud de categoría' })).not.toBeInTheDocument();

    // Sin cambios no se envía.
    confirmar('Cambiar el ticket TK-100', 'Guardar el cambio');
    expect(await within(d).findByText('Cambia el tipo o la prioridad antes de guardar.')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(d).getByLabelText('Prioridad'), { target: { value: 'alta' } });
    const pasa = within(d).getByRole('list', { name: 'Qué va a pasar' });
    expect(pasa).toHaveTextContent('La prioridad pasa de media a alta.');
    expect(pasa).toHaveTextContent('El SLA vence 4 horas desde que se abrió el ticket (prioridad alta).');
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar el cambio' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ prioridad: 'alta', motivo: MOTIVO });
    expect(await screen.findByText('Alta')).toBeInTheDocument();
  });
});

describe('PW-80 · Aviso manual con vista previa a una cuenta, a una empresa y a un rol', () => {
  async function abrirAvisos() {
    abrir(<AdminSupportPage />, '/admin/soporte?vista=avisos');
    return screen.findByRole('form', { name: 'Datos del aviso' });
  }

  function escribir(form: HTMLElement, titulo: string, mensaje: string) {
    fireEvent.change(within(form).getByLabelText('Título'), { target: { value: titulo } });
    fireEvent.change(within(form).getByLabelText(/^Mensaje/), { target: { value: mensaje } });
  }

  it('a un hogar: la vista previa muestra la bandeja y el teléfono, y no sale sin motivo', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      'GET /admin/cuentas': cuentaHogar,
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'usuario', idDestino: HOGAR, estado: 'en_cola' }),
    });
    const form = await abrirAvisos();
    escribir(form, 'Pago pendiente', 'Su reserva espera el pago');
    const vista = within(form).getByRole('region', { name: 'Vista previa' });
    expect(within(vista).getByTestId('aviso-bandeja')).toHaveTextContent('Pago pendiente: Su reserva espera el pago');
    expect(within(vista).getByTestId('aviso-push')).toHaveTextContent('Pago pendienteSu reserva espera el pago');

    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await within(form).findByRole('radio', { name: /Carmen Díaz/ }));
    expect(within(vista).getByTestId('aviso-para')).toHaveTextContent('Carmen Díaz');

    fireEvent.click(within(form).getByRole('button', { name: 'Enviar aviso' }));
    const d = dialogo('Enviar el aviso a Carmen Díaz');
    expect(within(d).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('como notificación en el teléfono');
    fireEvent.click(within(d).getByRole('button', { name: 'Enviar aviso' }));
    expect(await within(d).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmar('Enviar el aviso a Carmen Díaz', 'Enviar aviso');
    await waitFor(() => expect(peticiones('POST', '/admin/notificaciones')).toHaveLength(1));
    expect(peticiones('POST', '/admin/notificaciones')[0].cuerpo).toEqual({
      titulo: 'Pago pendiente',
      mensaje: 'Su reserva espera el pago',
      destino: 'usuario',
      idDestino: HOGAR,
      motivo: MOTIVO,
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Aviso "Pago pendiente" en cola para Carmen Díaz.');
  });

  it('a una empresa: le llega a sus responsables activos', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'empresa', idDestino: EMPRESA, estado: 'en_cola' }),
    });
    const form = await abrirAvisos();
    escribir(form, 'Documentos', 'Actualicen el RNC');
    fireEvent.click(within(form).getByRole('radio', { name: 'Una empresa' }));
    fireEvent.change(within(form).getByLabelText('Buscar la empresa'), { target: { value: 'Brillante' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Buscar' }));
    fireEvent.click(await within(form).findByRole('radio', { name: /Limpieza Brillante/ }));
    expect(peticiones('GET', '/admin/empresas')[0].consulta).toMatchObject({ q: 'Brillante' });
    expect(within(form).getByTestId('aviso-para')).toHaveTextContent('los responsables activos de Limpieza Brillante');

    fireEvent.click(within(form).getByRole('button', { name: 'Enviar aviso' }));
    confirmar('Enviar el aviso a los responsables activos de Limpieza Brillante', 'Enviar aviso');
    await waitFor(() => expect(peticiones('POST', '/admin/notificaciones')).toHaveLength(1));
    expect(peticiones('POST', '/admin/notificaciones')[0].cuerpo).toEqual({
      titulo: 'Documentos',
      mensaje: 'Actualicen el RNC',
      destino: 'empresa',
      idDestino: EMPRESA,
      motivo: MOTIVO,
    });
  });

  it('a un rol: avisa que es masivo y envía el rol sin idDestino', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'rol', rol: 'personal', estado: 'en_cola' }),
    });
    const form = await abrirAvisos();
    escribir(form, 'Mantenimiento', 'La app estará en mantenimiento el domingo');
    fireEvent.click(within(form).getByRole('radio', { name: 'Un rol' }));
    fireEvent.change(within(form).getByLabelText('Rol'), { target: { value: 'personal' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Enviar aviso' }));
    const d = dialogo('Enviar el aviso a todo el personal con la cuenta activa');
    expect(within(d).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('Es un aviso masivo');
    confirmar('Enviar el aviso a todo el personal con la cuenta activa', 'Enviar aviso');
    await waitFor(() => expect(peticiones('POST', '/admin/notificaciones')).toHaveLength(1));
    expect(peticiones('POST', '/admin/notificaciones')[0].cuerpo).toEqual({
      titulo: 'Mantenimiento',
      mensaje: 'La app estará en mantenimiento el domingo',
      destino: 'rol',
      rol: 'personal',
      motivo: MOTIVO,
    });
  });

  it('finanzas no ve la pestaña "Enviar aviso"', async () => {
    sesionAdmin('finanzas');
    api = apiSoporte();
    abrir(<AdminSupportPage />, '/admin/soporte?vista=avisos');
    expect(screen.queryByRole('form', { name: 'Datos del aviso' })).not.toBeInTheDocument();
    expect(screen.queryByText('Enviar aviso')).not.toBeInTheDocument();
  });
});

describe('PW-81 · Nueva incidencia desde la reserva', () => {
  const reserva = (sobre: Record<string, unknown>) =>
    ejemplo('GET', '/admin/reservas/{id}', {
      idReserva: RESERVA,
      codigo: 'POP-88',
      idEmpresa: EMPRESA,
      requiereRevision: false,
      motivoRevision: null,
      personal: { idPersonal: ANA, nombres: 'Ana', apellidos: 'Gómez', fechaAsignacion: '2026-12-10T10:00:00-04:00', fechaConfirmacionRecepcion: null },
      ...sobre,
    });

  function apiReserva(sobre: Record<string, unknown>) {
    return instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias'),
      [`GET /admin/reservas/${RESERVA}`]: reserva(sobre),
      'POST /admin/incidencias': ejemplo('POST', '/admin/incidencias', { idReserva: RESERVA }),
    });
  }

  it('en camino: se registra a nombre del personal asignado, con tipo, descripción y motivo', async () => {
    sesionAdmin('soporte');
    api = apiReserva({ estado: 'en_camino' });
    abrirReserva();
    const acciones = await screen.findByRole('region', { name: 'Acciones' });
    fireEvent.click(await within(acciones).findByRole('button', { name: 'Nueva incidencia' }));
    const d = dialogo('Nueva incidencia en la reserva POP-88');
    expect(within(d).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('Se registra a nombre de Ana Gómez, la persona asignada.');

    confirmar('Nueva incidencia en la reserva POP-88', 'Registrar la incidencia');
    expect(await within(d).findByText('Escoge el tipo de incidencia.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(d).getByLabelText('Tipo de incidencia'), { target: { value: 'acceso_denegado' } });
    fireEvent.change(within(d).getByLabelText('Qué pasó'), { target: { value: 'Nadie abre la puerta del edificio' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Registrar la incidencia' }));
    await waitFor(() => expect(peticiones('POST', '/admin/incidencias')).toHaveLength(1));
    expect(peticiones('POST', '/admin/incidencias')[0].cuerpo).toEqual({
      idReserva: RESERVA,
      tipo: 'acceso_denegado',
      descripcion: 'Nadie abre la puerta del edificio',
      motivo: MOTIVO,
    });
  });

  it('no aparece antes de salir hacia el servicio ni sin personal', async () => {
    sesionAdmin('operaciones');
    api = apiReserva({ estado: 'confirmada' });
    const { unmount } = abrirReserva();
    await screen.findByRole('button', { name: /Cancelar por intervención/ });
    expect(screen.queryByRole('button', { name: 'Nueva incidencia' })).not.toBeInTheDocument();
    unmount();
    api.restaurar();

    api = apiReserva({ estado: 'en_ejecucion', personal: null });
    abrirReserva();
    await screen.findByText(/POP-88 ·/);
    expect(screen.queryByRole('button', { name: 'Nueva incidencia' })).not.toBeInTheDocument();
  });
});

describe('PW-82 · Moderar una reseña pide motivo', () => {
  it('ocultar dice qué pasa y envía estado y motivo', async () => {
    sesionAdmin('soporte');
    const fila = { idResena: RESENA, empresa: 'Limpieza Brillante', estadoModeracion: 'reportada', motivoReporte: 'Insulta al personal' };
    api = instalarApiFalsa({
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', fila),
      [`POST /admin/resenas/${RESENA}/moderar`]: { ...ejemploPagina('GET', '/admin/resenas', fila).elementos[0], estadoModeracion: 'oculta' },
    });
    abrir(<AdminReviewsPage />, '/admin/resenas');
    fireEvent.click(await screen.findByRole('button', { name: 'Ocultar' }));
    const d = dialogo('Ocultar la reseña de Limpieza Brillante');
    expect(within(d).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('Los hogares dejan de ver la reseña');
    fireEvent.click(within(d).getByRole('button', { name: 'Ocultar' }));
    expect(await within(d).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmar('Ocultar la reseña de Limpieza Brillante', 'Ocultar', 'Lenguaje ofensivo hacia el personal');
    await waitFor(() => expect(peticiones('POST', '/moderar')).toHaveLength(1));
    expect(peticiones('POST', '/moderar')[0].cuerpo).toEqual({ estado: 'oculta', motivo: 'Lenguaje ofensivo hacia el personal' });
  });
});
