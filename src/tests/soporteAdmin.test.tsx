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
import { useUIStore } from '@/store/uiStore';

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
  useUIStore.setState({ toasts: [] });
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
    'GET /admin/incidencias': ejemploPagina('GET', '/admin/incidencias'),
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

const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

async function abrirNuevoTicket() {
  abrir(<AdminSupportPage />, '/admin/soporte');
  fireEvent.click(await screen.findByRole('button', { name: 'Nuevo ticket' }));
  return dialogo('Nuevo ticket');
}

/** Las dos listas de cuentas del buscador: cada rol con la suya. */
const cuentasPorRol: Respuesta = (p: { consulta: Record<string, string> }) => (p.consulta.rol === 'hogar' ? cuentaHogar : p.consulta.rol === 'responsable' ? cuentaResponsable : ejemploPagina('GET', '/admin/cuentas'));

async function escoger(donde: HTMLElement, texto: string, opcion: RegExp) {
  const buscador = within(donde).getByRole('combobox', { name: 'Buscar destinatario' });
  fireEvent.focus(buscador);
  fireEvent.change(buscador, { target: { value: texto } });
  fireEvent.mouseDown(await within(donde).findByRole('option', { name: opcion }));
}

const escribirEn = (donde: HTMLElement, etiqueta: string | RegExp, valor: string) =>
  fireEvent.change(within(donde).getByLabelText(etiqueta), { target: { value: valor } });

describe('PW-78 · Nuevo ticket a nombre de un hogar o de una empresa', () => {
  it('a nombre de un hogar: busca en el servidor, reserva opcional, sin "Solicitud de categoría" y no sale sin motivo', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      'GET /admin/cuentas': cuentasPorRol,
      'GET /admin/reservas': reservasDe,
      'POST /admin/tickets': ticket({ idTicket: NUEVO, codigo: 'TK-200', prioridad: 'alta', idReserva: RESERVA }),
      [`GET /admin/tickets/${NUEVO}`]: ticket({ idTicket: NUEVO, codigo: 'TK-200', prioridad: 'alta', idReserva: RESERVA }),
    });
    const d = await abrirNuevoTicket();

    await escoger(d, 'Carmen', /Hogar · Carmen Díaz/);
    // La búsqueda es del servidor, por rol y texto.
    expect(peticiones('GET', '/admin/cuentas').map((p) => p.consulta.rol).sort()).toEqual(['hogar', 'responsable']);
    expect(peticiones('GET', '/admin/cuentas')[0].consulta).toMatchObject({ q: 'Carmen' });

    const reserva = within(d).getByLabelText(/^Reserva/);
    await within(reserva).findByRole('option', { name: /POP-88/ });
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idUsuario: HOGAR });
    fireEvent.change(reserva, { target: { value: RESERVA } });

    expect(within(within(d).getByLabelText('Tipo')).queryByRole('option', { name: 'Solicitud de categoría' })).not.toBeInTheDocument();
    escribirEn(d, 'Tipo', 'cobro_incorrecto');
    escribirEn(d, 'Prioridad', 'alta');
    escribirEn(d, 'Asunto', 'Cobro doble');
    escribirEn(d, 'Mensaje', 'Le cobraron dos veces la reserva');

    // Sin motivo no se envía nada.
    fireEvent.click(within(d).getByRole('button', { name: 'Crear ticket' }));
    expect(await within(d).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmar('Nuevo ticket', 'Crear ticket');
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
    // Queda escogido el ticket nuevo.
    expect(await screen.findByRole('heading', { name: /TK-200 ·/ })).toBeInTheDocument();
    expect(avisos()).toContain('Creamos TK-200.');
  });

  it('a nombre de una empresa: escoge el responsable, ofrece "Solicitud de categoría" y envía idResponsable', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      'GET /admin/cuentas': cuentasPorRol,
      'GET /admin/reservas': reservasDe,
      'POST /admin/tickets': ticket({ idTicket: NUEVO, codigo: 'TK-201', abiertoPor: 'empresa', idUsuario: null, idResponsable: RESPONSABLE }),
      [`GET /admin/tickets/${NUEVO}`]: ticket({ idTicket: NUEVO, codigo: 'TK-201', abiertoPor: 'empresa', idUsuario: null, idResponsable: RESPONSABLE }),
    });
    const d = await abrirNuevoTicket();
    await escoger(d, 'Luis', /Responsable · Luis Peña/);
    await within(within(d).getByLabelText(/^Reserva/)).findByRole('option', { name: /POP-88/ });
    // Las reservas son las de la empresa del responsable.
    expect(peticiones('GET', '/admin/reservas')[0].consulta).toMatchObject({ idEmpresa: EMPRESA });

    escribirEn(d, 'Tipo', 'solicitud_categoria');
    escribirEn(d, 'Prioridad', 'baja');
    escribirEn(d, 'Asunto', 'Nueva categoría');
    escribirEn(d, 'Mensaje', 'Quieren ofrecer jardinería');
    confirmar('Nuevo ticket', 'Crear ticket');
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
  it('un ticket resuelto solo se reabre, con motivo', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      [`GET /admin/tickets/${TICKET}`]: ticket({ estado: 'resuelto', resolucion: 'Se reembolsó', fechaResolucion: '2026-12-10T10:00:00-04:00' }),
      [`POST /admin/tickets/${TICKET}/reabrir`]: ticket({ estado: 'abierto' }),
    });
    abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
    await screen.findByRole('heading', { name: /TK-100 ·/ });
    const acciones = screen.getByRole('region', { name: 'Acciones' });
    expect(acciones).toHaveTextContent('Se reembolsó');
    expect(within(acciones).queryByRole('button', { name: 'Tipo y prioridad' })).not.toBeInTheDocument();
    expect(within(acciones).queryByRole('textbox')).not.toBeInTheDocument();

    fireEvent.click(within(acciones).getByRole('button', { name: 'Reabrir ticket' }));
    const d = dialogo('Reabrir TK-100');
    expect(d).toHaveTextContent('Vuelve a abierto (o en proceso si tiene a alguien asignado) y se borra la resolución.');
    fireEvent.click(within(d).getByRole('button', { name: 'Reabrir' }));
    expect(await within(d).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    confirmar('Reabrir TK-100', 'Reabrir');
    await waitFor(() => expect(peticiones('POST', '/reabrir')).toHaveLength(1));
    expect(peticiones('POST', '/reabrir')[0].cuerpo).toEqual({ motivo: MOTIVO });
    expect(await screen.findByRole('button', { name: 'Tipo y prioridad' })).toBeInTheDocument();
  });

  it('cambiar la prioridad envía solo lo que cambió, con las horas de SLA de cada una', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      [`GET /admin/tickets/${TICKET}`]: ticket(),
      [`PATCH /admin/tickets/${TICKET}`]: ticket({ prioridad: 'alta' }),
    });
    abrir(<AdminSupportPage />, `/admin/soporte?id=${TICKET}`);
    await screen.findByRole('heading', { name: /TK-100 ·/ });
    expect(screen.queryByRole('button', { name: 'Reabrir ticket' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tipo y prioridad' }));
    const d = dialogo('Tipo y prioridad de TK-100');
    expect(d).toHaveTextContent('El vencimiento del SLA se recalcula desde la creación');
    // El ticket lo abrió un hogar: no puede pasar a "Solicitud de categoría".
    expect(within(within(d).getByLabelText('Tipo')).queryByRole('option', { name: 'Solicitud de categoría' })).not.toBeInTheDocument();
    expect(await within(d).findByRole('option', { name: 'Alta · 4 h' })).toBeInTheDocument();

    // Sin cambios no se envía.
    confirmar('Tipo y prioridad de TK-100', 'Guardar');
    expect(await within(d).findByText('Cambia el tipo o la prioridad antes de guardar.')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    escribirEn(d, 'Prioridad', 'alta');
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ prioridad: 'alta', motivo: MOTIVO });
  });
});

describe('PW-80 · Aviso manual con vista previa a una cuenta, a una empresa y a un rol', () => {
  async function abrirAvisos() {
    abrir(<AdminSupportPage />, '/admin/soporte?tab=aviso');
    return screen.findByRole('form', { name: 'Datos del aviso' });
  }

  function escribir(form: HTMLElement, titulo: string, mensaje: string) {
    escribirEn(form, /^Título/, titulo);
    escribirEn(form, /^Mensaje/, mensaje);
  }

  const enviar = (form: HTMLElement) => fireEvent.click(within(form).getByRole('button', { name: 'Enviar aviso' }));
  const guardarMotivo = (motivo = MOTIVO) => confirmar('Motivo del cambio', 'Guardar con este motivo', motivo);

  it('a un hogar: la vista previa muestra la bandeja y el teléfono, y no sale sin motivo', async () => {
    sesionAdmin('soporte');
    api = apiSoporte({
      'GET /admin/cuentas': cuentasPorRol,
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'usuario', idDestino: HOGAR, estado: 'en_cola' }),
    });
    const form = await abrirAvisos();
    enviar(form);
    expect(avisos()).toContain('Completa el destinatario, el título y el mensaje.');

    escribir(form, 'Pago pendiente', 'Su reserva espera el pago');
    expect(screen.getByTestId('aviso-bandeja')).toHaveTextContent('Pago pendiente');
    expect(screen.getByTestId('aviso-push')).toHaveTextContent('Pago pendienteSu reserva espera el pago');
    await escoger(form, 'Carmen', /Carmen Díaz/);
    expect(screen.getByTestId('aviso-para')).toHaveTextContent('Carmen Díaz');

    enviar(form);
    const d = dialogo('Motivo del cambio');
    expect(d).toHaveTextContent('Vas a enviar el aviso «Pago pendiente» a Carmen Díaz');
    expect(d).toHaveTextContent('No se puede retirar después de enviarlo.');
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await within(d).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    guardarMotivo();
    await waitFor(() => expect(peticiones('POST', '/admin/notificaciones')).toHaveLength(1));
    expect(peticiones('POST', '/admin/notificaciones')[0].cuerpo).toEqual({
      titulo: 'Pago pendiente',
      mensaje: 'Su reserva espera el pago',
      destino: 'usuario',
      idDestino: HOGAR,
      motivo: MOTIVO,
    });
    await waitFor(() => expect(avisos()).toContain('Enviamos el aviso.'));
  });

  it('a una empresa: le llega a sus responsables activos', async () => {
    sesionAdmin('operaciones');
    api = apiSoporte({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'POST /admin/notificaciones': ejemplo('POST', '/admin/notificaciones', { destino: 'empresa', idDestino: EMPRESA, estado: 'en_cola' }),
    });
    const form = await abrirAvisos();
    escribir(form, 'Documentos', 'Actualicen el RNC');
    escribirEn(form, 'A quién', 'empresa');
    await escoger(form, 'Brillante', /Limpieza Brillante/);
    expect(peticiones('GET', '/admin/empresas')[0].consulta).toMatchObject({ q: 'Brillante' });
    expect(screen.getByTestId('aviso-para')).toHaveTextContent('los responsables activos de Limpieza Brillante');

    enviar(form);
    guardarMotivo();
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
    escribirEn(form, 'A quién', 'rol');
    escribirEn(form, /^Destinatario/, 'personal');
    enviar(form);
    expect(dialogo('Motivo del cambio')).toHaveTextContent('Es un aviso masivo');
    guardarMotivo();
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
    fireEvent.click(await screen.findByRole('button', { name: 'Nueva incidencia' }));
    const d = screen.getByRole('dialog', { name: 'Nueva incidencia' });
    expect(d).toHaveTextContent('a nombre de Ana Gómez');
    const enviar = () => {
      fireEvent.change(within(d).getByLabelText(/^Motivo/), { target: { value: MOTIVO } });
      fireEvent.click(within(d).getByRole('button', { name: 'Registrar la incidencia' }));
    };

    // Sin tipo no se envía.
    enviar();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(d).getByLabelText('Tipo de incidencia'), { target: { value: 'acceso_denegado' } });
    fireEvent.change(within(d).getByLabelText('Qué pasó'), { target: { value: 'Nadie abre la puerta del edificio' } });
    enviar();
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
    const d = dialogo('Motivo del cambio');
    expect(d).toHaveTextContent('Vas a ocultar la reseña de Limpieza Brillante: sale de la reputación y del perfil público.');
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await within(d).findByText('Escribe el motivo: al menos 5 caracteres.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(d).getByRole('textbox'), { target: { value: 'Lenguaje ofensivo hacia el personal' } });
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(peticiones('POST', '/moderar')).toHaveLength(1));
    expect(peticiones('POST', '/moderar')[0].cuerpo).toEqual({ estado: 'oculta', motivo: 'Lenguaje ofensivo hacia el personal' });
  });
});
