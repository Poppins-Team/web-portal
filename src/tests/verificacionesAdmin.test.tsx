/**
 * M09 · Verificaciones del administrador (V01 a V03, paneles de documentos P01 a P04, acciones A01 a A04). Cada petición pasa por
 * `validarContrato`; la lista trae `documentos` (BE-003) y los filtros viajan al servidor y quedan en la URL.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminVerificationsPage } from '@/features/admin/pages/AdminVerificationsPage';
import { RevisionVerificacionPage } from '@/features/admin/verificaciones/RevisionVerificacionPage';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  useUIStore.setState({ toasts: [] });
});

function Ubicacion() {
  const { pathname, search } = useLocation();
  return <div data-testid="ubicacion">{pathname + search}</div>;
}
const ubicacion = () => screen.getByTestId('ubicacion').textContent;
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

function montar(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/verificaciones" element={<AdminVerificationsPage />} />
        <Route path="/admin/verificaciones/:id" element={<RevisionVerificacionPage />} />
        <Route path="/admin/empresas/:id" element={<div>Perfil de la empresa</div>} />
      </Routes>
      <Ubicacion />
    </MemoryRouter>
  );
}

const EMPRESA_CL = uuid(11);
const EMPRESA_RD = uuid(12);
const V_CL = uuid(21);
const V_MT = uuid(22);
const V_RA = uuid(23);
const D_POLIZA = uuid(31);
const D_REP = uuid(32);
const D_RNC = uuid(33);
const D_CEDULA = uuid(34);
const D_ANTEC = uuid(35);

const fila = (sobre: Record<string, unknown>) => ({
  tipo: 'personal',
  idVerificacion: V_MT,
  idSujeto: uuid(50),
  nombre: 'Marisol Taveras',
  idEmpresa: EMPRESA_RD,
  empresa: 'RanDynamics',
  estado: 'pendiente',
  fechaEnvio: '2026-12-12T11:40:00-04:00',
  fechaDecision: null,
  documentos: [{ tipo: 'cedula' }, { tipo: 'antecedentes' }],
  ...sobre,
});

const FILAS = [
  fila({ tipo: 'empresa', idVerificacion: V_CL, idSujeto: EMPRESA_CL, nombre: 'Casa Limpia RD', idEmpresa: EMPRESA_CL, empresa: 'Casa Limpia RD', fechaEnvio: '2026-12-11T14:22:00-04:00', documentos: [{ tipo: 'poliza' }, { tipo: 'representante_legal' }, { tipo: 'rnc' }] }),
  fila({}),
  fila({ idVerificacion: V_RA, nombre: 'Rosa Almonte', estado: 'rechazada', fechaEnvio: '2026-12-10T10:15:00-04:00', fechaDecision: '2026-12-11T09:00:00-04:00' }),
  fila({ idVerificacion: uuid(24), nombre: 'Yesenia Peralta', estado: 'aprobada', documentos: [{ tipo: 'cedula' }], fechaEnvio: '2026-12-10T09:05:00-04:00', fechaDecision: '2026-12-10T12:00:00-04:00' }),
];

/** La API falsa de la lista filtra por estado y tipo como el backend y cuenta con `total`. */
function listaApi(extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/verificaciones': (p: PeticionRegistrada) => {
      const lista = FILAS.filter((f) => (!p.consulta.estado || f.estado === p.consulta.estado) && (!p.consulta.tipo || f.tipo === p.consulta.tipo));
      return {
        elementos: lista.slice(0, Number(p.consulta.limite ?? 25)),
        pagina: Number(p.consulta.pagina ?? 1),
        limite: Number(p.consulta.limite ?? 25),
        total: lista.length,
      };
    },
    ...extra,
  });
}

const consultasDeLista = () => api!.peticiones.filter((p) => p.ruta === '/admin/verificaciones');

describe('M09 · Lista de verificaciones (V01)', () => {
  it('muestra los números, las filas con documentos, estado y la acción de cada una', async () => {
    sesionAdmin('superadmin');
    api = listaApi();
    const { container } = montar('/admin/verificaciones');

    expect(await screen.findByText('Casa Limpia RD', { selector: '.n' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Verificaciones' })).toBeInTheDocument();
    expect(screen.getByText('Documentos del personal y de las empresas por revisar')).toBeInTheDocument();

    const minis = container.querySelector('.minis') as HTMLElement;
    expect(within(minis).getByText('Empresas pendientes').previousElementSibling).toHaveTextContent('1');
    expect(within(minis).getByText('Pendientes').previousElementSibling).toHaveTextContent('2');
    expect(within(minis).getByText('Aprobadas').previousElementSibling).toHaveTextContent('1');
    expect(within(minis).getByText('Rechazadas').previousElementSibling).toHaveTextContent('1');

    const tabla = container.querySelector('table') as HTMLElement;
    const casa = within(tabla).getByText('Casa Limpia RD', { selector: '.n' }).closest('tr') as HTMLElement;
    expect(within(casa).getByText('Empresa', { selector: '.e' })).toBeInTheDocument();
    expect(within(casa).getByText('3 archivos')).toBeInTheDocument();
    expect(within(casa).getByText('Pendiente')).toHaveClass('b-warn');
    expect(within(casa).getByText('11 dic 2026, 02:22 p. m.')).toBeInTheDocument();
    expect(within(casa).getByRole('link', { name: /Revisar/ })).toHaveClass('pri');

    const rosa = within(tabla).getByText('Rosa Almonte').closest('tr') as HTMLElement;
    expect(within(rosa).getByText('Rechazada')).toHaveClass('b-bad');
    expect(within(rosa).getByText('11 dic 2026')).toBeInTheDocument();
    expect(within(rosa).getByRole('link', { name: /Ver/ })).not.toHaveClass('pri');
    const yesenia = within(tabla).getByText('Yesenia Peralta').closest('tr') as HTMLElement;
    expect(within(yesenia).getByText('1 archivo')).toBeInTheDocument();
    // Con una sola página no hay pie «N verificaciones» (el prototipo no lo trae).
    expect(screen.queryByText(/^4 verificaciones$/)).not.toBeInTheDocument();
  });

  it('los chips traen el número real con los demás filtros y el estado viaja al servidor y a la URL', async () => {
    sesionAdmin('superadmin');
    api = listaApi();
    montar('/admin/verificaciones');
    await screen.findByText('Rosa Almonte');
    const grupo = screen.getByRole('group', { name: 'Filtrar por estado' });
    await waitFor(() => expect(within(grupo).getByRole('button', { name: /Todas/ })).toHaveTextContent('4'));
    expect(within(grupo).getByRole('button', { name: /Pendientes/ })).toHaveTextContent('2');

    fireEvent.click(within(grupo).getByRole('button', { name: /Rechazadas/ }));
    await waitFor(() => expect(screen.queryByText('Marisol Taveras')).not.toBeInTheDocument());
    expect(ubicacion()).toBe('/admin/verificaciones?estado=rechazada');
    expect(consultasDeLista().some((p) => p.consulta.estado === 'rechazada' && p.consulta.limite === '25')).toBe(true);
  });

  it('tipo y «enviada desde» van al servidor, quedan en la URL y «Limpiar filtros» los quita', async () => {
    sesionAdmin('superadmin');
    api = listaApi();
    montar('/admin/verificaciones');
    await screen.findByText('Rosa Almonte');

    fireEvent.change(screen.getByLabelText('Filtrar por tipo'), { target: { value: 'empresa' } });
    await waitFor(() => expect(screen.queryByText('Rosa Almonte')).not.toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Enviada desde'), { target: { value: '2026-12-01' } });
    await waitFor(() => expect(ubicacion()).toContain('desde=2026-12-01'));
    expect(ubicacion()).toContain('tipo=empresa');
    const ultima = consultasDeLista().filter((p) => p.consulta.limite === '25').slice(-1)[0];
    expect(ultima.consulta).toMatchObject({ tipo: 'empresa', desde: '2026-12-01T00:00:00-04:00' });

    fireEvent.click(screen.getByRole('button', { name: /Limpiar filtros/ }));
    expect(await screen.findByText('Rosa Almonte')).toBeInTheDocument();
    expect(ubicacion()).toBe('/admin/verificaciones');
  });

  it('el filtro «hasta» y el de empresa, que ya existían, se respetan desde la URL y se pueden quitar', async () => {
    sesionAdmin('superadmin');
    api = listaApi();
    montar(`/admin/verificaciones?hasta=2026-12-31&idEmpresa=${EMPRESA_RD}`);
    await screen.findByText('Rosa Almonte');
    const pedida = consultasDeLista().find((p) => p.consulta.limite === '25')!;
    expect(pedida.consulta).toMatchObject({ idEmpresa: EMPRESA_RD, hasta: '2027-01-01T00:00:00-04:00' });
    fireEvent.click(screen.getByRole('button', { name: /Quitar filtro «enviada hasta»/ }));
    await waitFor(() => expect(ubicacion()).not.toContain('hasta='));
  });

  it('una fila abre la revisión; la de una empresa lleva la pista del tipo y la empresa', async () => {
    sesionAdmin('superadmin');
    api = listaApi();
    montar('/admin/verificaciones');
    const casa = (await screen.findByText('Casa Limpia RD', { selector: '.n' })).closest('tr') as HTMLElement;
    expect(within(casa).getByRole('link', { name: /Revisar/ })).toHaveAttribute('href', `/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);
    const marisol = screen.getByText('Marisol Taveras').closest('tr') as HTMLElement;
    expect(within(marisol).getByRole('link', { name: /Revisar/ })).toHaveAttribute('href', `/admin/verificaciones/${V_MT}`);
  });

  it('el panel de antes (?id=) lleva a la página de revisión', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'GET /admin/verificaciones': ejemploPaginaVacia() });
    montar(`/admin/verificaciones?id=${V_MT}`);
    await waitFor(() => expect(ubicacion()).toBe(`/admin/verificaciones/${V_MT}`));
  });

  it('sin resultados muestra el vacío y, si la API falla, el error con «Reintentar»', async () => {
    sesionAdmin('superadmin');
    let intento = 0;
    api = instalarApiFalsa({
      'GET /admin/verificaciones': () => {
        intento += 1;
        return intento <= 3 ? new ErrorFalso(500, 'error_interno', 'Falla temporal') : ejemploPaginaVacia();
      },
    });
    montar('/admin/verificaciones');
    expect(await screen.findByText(/Falla temporal/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByText('No hay verificaciones con estos filtros')).toBeInTheDocument();
  });
});

function ejemploPaginaVacia() {
  return { elementos: [], pagina: 1, limite: 25, total: 0 };
}

const personal = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/verificaciones/personal/{id}', {
    idVerificacion: V_MT,
    estado: 'pendiente',
    observaciones: null,
    fechaEnvio: '2026-12-12T11:40:00-04:00',
    fechaDecision: null,
    vigente: true,
    personal: { idPersonal: uuid(50), nombres: 'Marisol', apellidos: 'Taveras', correo: 'marisol@randynamics.do', estadoVerificacion: 'pendiente', estadoCuenta: 'activo' },
    empresa: { idEmpresa: EMPRESA_RD, nombreComercial: 'RanDynamics', estado: 'certificada' },
    documentos: [
      { idDocumento: D_CEDULA, tipo: 'cedula' },
      { idDocumento: D_ANTEC, tipo: 'antecedentes' },
    ],
    historial: [{ idVerificacion: V_MT, estado: 'pendiente', observaciones: null, fechaEnvio: '2026-12-12T11:40:00-04:00', fechaDecision: null, documentos: [] }],
    ...sobre,
  });

const envioEmpresa = (sobre: Record<string, unknown> = {}) => ({
  idVerificacion: V_CL,
  estado: 'pendiente',
  observaciones: null,
  fechaEnvio: '2026-12-11T14:22:00-04:00',
  fechaDecision: null,
  documentos: [
    { idDocumento: D_POLIZA, tipo: 'poliza' },
    { idDocumento: D_REP, tipo: 'representante_legal' },
    { idDocumento: D_RNC, tipo: 'rnc' },
  ],
  ...sobre,
});

const fichaEmpresa = (verificaciones: unknown[] = [envioEmpresa()], sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/empresas/{id}', {
    idEmpresa: EMPRESA_CL,
    razonSocial: 'Casa Limpia SRL',
    nombreComercial: 'Casa Limpia RD',
    estado: 'pendiente',
    correoEmpresarial: 'hola@casalimpia.do',
    verificaciones,
    ...sobre,
  });

const urlDocumento = (tipo: string, id: string) => ejemplo('GET', '/admin/documentos/{tipo}/{id}/url', { url: `https://cdn.poppins.do/${tipo}/${id}.pdf?firma=abc` });
const peticiones = (metodo: string, inicio: string) => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.startsWith(inicio));

describe('M09 · Revisión de personal (V03)', () => {
  it('muestra el encabezado, los documentos y la decisión pendiente', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_MT}`]: personal() });
    const { container } = montar(`/admin/verificaciones/${V_MT}`);

    expect(await screen.findByRole('heading', { name: 'Marisol Taveras' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Volver a Verificaciones/ })).toHaveAttribute('href', '/admin/verificaciones');
    expect(screen.getByText('Verificación de personal')).toBeInTheDocument();
    expect(screen.getAllByText('Enviada 12 dic 2026, 11:40 a. m.')).toHaveLength(2);
    const hero = container.querySelector('.hero') as HTMLElement;
    expect(within(hero).getByText('Pendiente')).toBeInTheDocument();
    expect(within(hero).getByText('Certificada')).toBeInTheDocument();
    expect(within(hero).getByText('Sin decidir')).toBeInTheDocument();

    expect(screen.getByText('Cédula de identidad')).toBeInTheDocument();
    expect(screen.getByText('Antecedentes penales')).toBeInTheDocument();
    expect(screen.getAllByText('PDF · enviado 12 dic 2026')).toHaveLength(2);
    expect(screen.getByText('obligatoria para rechazar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Aprobar verificación/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Rechazar/ })).toBeInTheDocument();
    const historial = screen.getByText('Historial').closest('section') as HTMLElement;
    expect(within(historial).getByText('Enviada 12 dic 2026, 11:40 a. m.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver empresa/ })).toHaveAttribute('href', `/admin/empresas/${EMPRESA_RD}`);
  });

  it('A02 · «Ver» pide la URL firmada del documento de personal y la muestra solo en el visor', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: personal(),
      [`GET /admin/documentos/personal/${D_CEDULA}/url`]: urlDocumento('personal', D_CEDULA),
    });
    montar(`/admin/verificaciones/${V_MT}`);
    const fila = (await screen.findByText('Cédula de identidad')).closest('.drop') as HTMLElement;
    fireEvent.click(within(fila).getByRole('button', { name: /Ver/ }));

    const visor = await screen.findByRole('dialog');
    expect(within(visor).getAllByText('Cédula de identidad').length).toBeGreaterThanOrEqual(1);
    expect(within(visor).getByText('PDF · enviado 12 dic 2026')).toBeInTheDocument();
    expect(within(visor).getByRole('link', { name: /Abrir en pestaña nueva/ })).toHaveAttribute('href', `https://cdn.poppins.do/personal/${D_CEDULA}.pdf?firma=abc`);
    expect(peticiones('GET', '/admin/documentos/personal/')).toHaveLength(1);
    // La URL no se guarda: al cerrar el visor desaparece del documento.
    fireEvent.click(within(visor).getAllByRole('button', { name: /Cerrar/ })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.body.innerHTML).not.toContain('firma=abc');
  });

  it('si la URL del documento falla avisa y no abre el visor', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: personal(),
      [`GET /admin/documentos/personal/${D_CEDULA}/url`]: new ErrorFalso(404, 'not_found', 'El documento ya no existe'),
    });
    montar(`/admin/verificaciones/${V_MT}`);
    const fila = (await screen.findByText('Cédula de identidad')).closest('.drop') as HTMLElement;
    fireEvent.click(within(fila).getByRole('button', { name: /Ver/ }));
    await waitFor(() => expect(avisos().length).toBeGreaterThan(0));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('A03 · «Aprobar verificación» aprueba al personal, avisa y muestra el resultado', async () => {
    sesionAdmin('operaciones');
    let aprobada = false;
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: () =>
        aprobada ? personal({ estado: 'aprobada', fechaDecision: '2026-12-14T14:55:00-04:00' }) : personal(),
      [`POST /admin/verificaciones/personal/${V_MT}/aprobar`]: () => {
        aprobada = true;
        return personal({ estado: 'aprobada', fechaDecision: '2026-12-14T14:55:00-04:00' });
      },
    });
    montar(`/admin/verificaciones/${V_MT}`);
    fireEvent.click(await screen.findByRole('button', { name: /Aprobar verificación/ }));

    await waitFor(() => expect(peticiones('POST', '/admin/verificaciones/personal/')).toHaveLength(1));
    await waitFor(() => expect(avisos()).toContain('Aprobamos la verificación de Marisol Taveras.'));
    expect(await screen.findByText('Resultado')).toBeInTheDocument();
    expect(screen.getAllByText('Aprobada').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByRole('button', { name: /Aprobar verificación/ })).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/foto de la cédula/)).not.toBeInTheDocument();
  });

  it('A04 · «Rechazar» exige la observación (3 caracteres, el mínimo del contrato) y no llama a la API sin ella', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_MT}`]: personal() });
    montar(`/admin/verificaciones/${V_MT}`);
    const campo = await screen.findByPlaceholderText(/foto de la cédula/);

    fireEvent.click(screen.getByRole('button', { name: /Rechazar/ }));
    expect(avisos()).toContain('Escribe la observación para rechazar.');
    expect(campo).toHaveClass('err');
    fireEvent.change(campo, { target: { value: ' ab ' } });
    expect(campo).not.toHaveClass('err');
    fireEvent.click(screen.getByRole('button', { name: /Rechazar/ }));
    expect(campo).toHaveClass('err');
    expect(peticiones('POST', '/admin/verificaciones/')).toHaveLength(0);
  });

  it('A04 · rechazar con observación la envía, avisa y muestra el resultado con las observaciones', async () => {
    sesionAdmin('superadmin');
    const rechazada = personal({ estado: 'rechazada', observaciones: 'La foto de la cédula está borrosa.', fechaDecision: '2026-12-14T14:55:00-04:00' });
    let hecho = false;
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: () => (hecho ? rechazada : personal()),
      [`POST /admin/verificaciones/personal/${V_MT}/rechazar`]: () => {
        hecho = true;
        return rechazada;
      },
    });
    montar(`/admin/verificaciones/${V_MT}`);
    fireEvent.change(await screen.findByPlaceholderText(/foto de la cédula/), { target: { value: '  La foto de la cédula está borrosa.  ' } });
    fireEvent.click(screen.getByRole('button', { name: /Rechazar/ }));

    await waitFor(() => expect(avisos()).toContain('Rechazamos la verificación de Marisol Taveras.'));
    expect(peticiones('POST', '/admin/verificaciones/personal/')[0].cuerpo).toEqual({ observaciones: 'La foto de la cédula está borrosa.' });
    expect(await screen.findByText('La foto de la cédula está borrosa.')).toBeInTheDocument();
    expect(screen.getByText('Rechazada', { selector: '.badge' })).toHaveClass('b-bad');
  });

  it('si el servidor rechaza la decisión muestra el motivo y deja el formulario para reintentar', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: personal(),
      [`POST /admin/verificaciones/personal/${V_MT}/aprobar`]: new ErrorFalso(409, 'conflicto', 'El personal envió documentos nuevos'),
    });
    montar(`/admin/verificaciones/${V_MT}`);
    fireEvent.click(await screen.findByRole('button', { name: /Aprobar verificación/ }));
    await waitFor(() => expect(avisos().some((t) => t.startsWith('El personal envió documentos nuevos'))).toBe(true));
    expect(screen.getByRole('button', { name: /Aprobar verificación/ })).toBeEnabled();
  });

  it('un envío que ya no es el vigente se explica y no se puede decidir', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_MT}`]: personal({ vigente: false }) });
    montar(`/admin/verificaciones/${V_MT}`);
    expect(await screen.findByText(/Este envío ya no es el vigente/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Aprobar verificación/ })).not.toBeInTheDocument();
  });

  it('un nivel sin certificar ni ver documentos solo lee: sin «Ver», sin aprobar ni rechazar', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_MT}`]: personal() });
    montar(`/admin/verificaciones/${V_MT}`);
    expect(await screen.findByText(/Tu nivel de acceso no permite decidir/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ver$/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Aprobar verificación/ })).not.toBeInTheDocument();
  });

  it('un envío de personal que no existe muestra el aviso del enlace con la salida a Verificaciones, sin recorrer la lista', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_MT}`]: new ErrorFalso(404, 'not_found', 'No existe') });
    montar(`/admin/verificaciones/${V_MT}?tipo=personal`);
    expect(await screen.findByText('Verificación no encontrada')).toBeInTheDocument();
    expect(api!.peticiones.filter((p) => p.ruta === '/admin/verificaciones')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Volver a Verificaciones/ }));
    await waitFor(() => expect(ubicacion()).toBe('/admin/verificaciones'));
  });

  it('la bitácora llega plegada, sin pedir nada, y al mostrarla lee la bitácora de la verificación de personal', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      [`GET /admin/verificaciones/personal/${V_MT}`]: personal(),
      'GET /admin/bitacora': ejemploPaginaVacia(),
    });
    montar(`/admin/verificaciones/${V_MT}`);
    const boton = await screen.findByRole('button', { name: /Mostrar/ });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(peticiones('GET', '/admin/bitacora')).toHaveLength(0);
    fireEvent.click(boton);
    expect(await screen.findByText('Sin acciones administrativas registradas.')).toBeInTheDocument();
    expect(peticiones('GET', '/admin/bitacora')[0].consulta).toMatchObject({ entidad: 'verificacion_personal', idEntidad: V_MT });
    fireEvent.click(screen.getByRole('button', { name: /Ocultar/ }));
    expect(screen.queryByText('Sin acciones administrativas registradas.')).not.toBeInTheDocument();
  });
});

describe('M09 · Revisión de empresa (V02)', () => {
  it('con la pista de la lista no pregunta por personal: pide la empresa, muestra su expediente y el primer envío', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/empresas/${EMPRESA_CL}`]: fichaEmpresa() });
    const { container } = montar(`/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);

    expect(await screen.findByRole('heading', { name: 'Casa Limpia RD' })).toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta.startsWith('/admin/verificaciones'))).toBe(false);
    expect(screen.getByText('Verificación de empresa')).toBeInTheDocument();
    const hero = container.querySelector('.hero') as HTMLElement;
    expect(within(hero).getByText('Pendiente', { selector: '.stat .v' })).toBeInTheDocument();
    expect(within(hero).getByText('3')).toBeInTheDocument();
    expect(screen.getByText('Póliza de seguro')).toBeInTheDocument();
    expect(screen.getByText('Representante legal')).toBeInTheDocument();
    expect(screen.getByText('RNC')).toBeInTheDocument();
    expect(screen.getByText('Es el primer envío.')).toBeInTheDocument();
  });

  it('P01 · «Ver» la póliza abre el visor con «Casa Limpia RD · expediente de verificación» y pide la URL de empresa', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      [`GET /admin/empresas/${EMPRESA_CL}`]: fichaEmpresa(),
      [`GET /admin/documentos/empresa/${D_POLIZA}/url`]: urlDocumento('empresa', D_POLIZA),
    });
    montar(`/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);
    const fila = (await screen.findByText('Póliza de seguro')).closest('.drop') as HTMLElement;
    fireEvent.click(within(fila).getByRole('button', { name: /Ver/ }));
    const visor = await screen.findByRole('dialog');
    expect(within(visor).getAllByText('Póliza de seguro').length).toBeGreaterThanOrEqual(1);
    expect(within(visor).getByText('Casa Limpia RD · expediente de verificación')).toBeInTheDocument();
    expect(peticiones('GET', '/admin/documentos/empresa/')).toHaveLength(1);
  });

  it('A03 · «Aprobar verificación» certifica a la empresa (sin cuerpo)', async () => {
    sesionAdmin('superadmin');
    let certificada = false;
    api = instalarApiFalsa({
      [`GET /admin/empresas/${EMPRESA_CL}`]: () =>
        certificada ? fichaEmpresa([envioEmpresa({ estado: 'aprobada', fechaDecision: '2026-12-14T14:55:00-04:00' })], { estado: 'certificada' }) : fichaEmpresa(),
      [`POST /admin/empresas/${EMPRESA_CL}/certificar`]: () => {
        certificada = true;
        return fichaEmpresa([envioEmpresa({ estado: 'aprobada', fechaDecision: '2026-12-14T14:55:00-04:00' })], { estado: 'certificada' });
      },
    });
    montar(`/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);
    fireEvent.click(await screen.findByRole('button', { name: /Aprobar verificación/ }));
    await waitFor(() => expect(avisos()).toContain('Aprobamos la verificación de Casa Limpia RD.'));
    expect(peticiones('POST', `/admin/empresas/${EMPRESA_CL}/certificar`)).toHaveLength(1);
    expect(await screen.findByText('Resultado')).toBeInTheDocument();
    expect(screen.getByText('Certificada', { selector: '.stat .v' })).toBeInTheDocument();
  });

  it('A04 · «Rechazar» manda las observaciones a la empresa y la deja pendiente', async () => {
    sesionAdmin('operaciones');
    const rechazada = [envioEmpresa({ estado: 'rechazada', observaciones: 'La póliza está vencida.', fechaDecision: '2026-12-14T14:55:00-04:00' })];
    let hecho = false;
    api = instalarApiFalsa({
      [`GET /admin/empresas/${EMPRESA_CL}`]: () => fichaEmpresa(hecho ? rechazada : [envioEmpresa()]),
      [`POST /admin/empresas/${EMPRESA_CL}/rechazar`]: () => {
        hecho = true;
        return fichaEmpresa(rechazada);
      },
    });
    montar(`/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);
    fireEvent.change(await screen.findByPlaceholderText(/foto de la cédula/), { target: { value: 'La póliza está vencida.' } });
    fireEvent.click(screen.getByRole('button', { name: /Rechazar/ }));
    await waitFor(() => expect(avisos()).toContain('Rechazamos la verificación de Casa Limpia RD.'));
    expect(peticiones('POST', `/admin/empresas/${EMPRESA_CL}/rechazar`)[0].cuerpo).toEqual({ observaciones: 'La póliza está vencida.' });
    expect(await screen.findByText('La póliza está vencida.')).toBeInTheDocument();
  });

  it('enlace viejo sin la empresa: avisa con un botón para volver a la lista, sin recorrer páginas ni pedir la empresa', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/verificaciones/personal/${V_CL}`]: new ErrorFalso(404, 'not_found', 'No existe') });
    montar(`/admin/verificaciones/${V_CL}`);
    expect(await screen.findByText('Este enlace ya no sirve')).toBeInTheDocument();
    expect(screen.getByText(/No trae la empresa de la verificación/)).toBeInTheDocument();
    expect(api!.peticiones.filter((p) => p.ruta === '/admin/verificaciones')).toHaveLength(0);
    expect(peticiones('GET', '/admin/empresas/')).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: /Volver a Verificaciones/ }));
    await waitFor(() => expect(ubicacion()).toBe('/admin/verificaciones'));
  });

  it('`?tipo=empresa` sin el id de la empresa también avisa, sin pedir nada', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({});
    montar(`/admin/verificaciones/${V_CL}?tipo=empresa`);
    expect(await screen.findByText('Este enlace ya no sirve')).toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0);
  });

  it('la bitácora de una empresa se lee por el id de la empresa', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/empresas/${EMPRESA_CL}`]: fichaEmpresa(), 'GET /admin/bitacora': ejemploPaginaVacia() });
    montar(`/admin/verificaciones/${V_CL}?tipo=empresa&empresa=${EMPRESA_CL}`);
    fireEvent.click(await screen.findByRole('button', { name: /Mostrar/ }));
    await screen.findByText('Sin acciones administrativas registradas.');
    expect(peticiones('GET', '/admin/bitacora')[0].consulta).toMatchObject({ entidad: 'empresa', idEntidad: EMPRESA_CL });
  });

  it('con varios envíos el historial los lista del más nuevo al más viejo y el anterior ya no se decide', async () => {
    sesionAdmin('superadmin');
    const viejo = envioEmpresa({ idVerificacion: uuid(28), fechaEnvio: '2026-12-05T10:00:00-04:00' });
    api = instalarApiFalsa({ [`GET /admin/empresas/${EMPRESA_CL}`]: fichaEmpresa([viejo, envioEmpresa()]) });
    montar(`/admin/verificaciones/${uuid(28)}?tipo=empresa&empresa=${EMPRESA_CL}`);
    expect(await screen.findByText(/Este envío ya no es el vigente/)).toBeInTheDocument();
    const historial = screen.getByText('Historial').closest('section') as HTMLElement;
    const textos = within(historial).getAllByText(/^Enviada /).map((n) => n.textContent);
    expect(textos).toEqual(['Enviada 11 dic 2026, 02:22 p. m.', 'Enviada 5 dic 2026, 10:00 a. m.']);
  });
});
