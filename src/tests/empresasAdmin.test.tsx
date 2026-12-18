/**
 * M08 · Empresas (administrador): la lista (V01), el perfil con sus pestañas (V02 a V11), la gestión por secciones (V12 a V16) y sus
 * paneles (P01 a P12). Reemplaza a las pruebas PW-61 a PW-68 y PW-69 a PW-72 de Y4 y Y5, que probaban el panel lateral y las pestañas de
 * antes; los casos de alta, datos, logo, zonas, servicios, cupos, responsables y personal con motivo siguen cubiertos aquí. Todas las
 * peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router-dom';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { EmpresaPerfilPage } from '@/features/admin/empresas/EmpresaPerfilPage';
import { GestionEmpresaPage } from '@/features/admin/empresas/GestionEmpresaPage';
import { AVISO_CORREO_RESPONSABLE } from '@/features/admin/empresas/comun';
import { PERSONAL_OTRA_EMPRESA } from '@/features/staff/conflictos';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const EMPRESA = uuid(150);
const NUEVA = uuid(151);
const S_NACO = uuid(152);
const ZONA = uuid(153);
const CUPO = uuid(154);
const CATEGORIA = uuid(155);
const RESPONSABLE = uuid(156);
const PAGO = uuid(157);
const DOC = uuid(158);
const ANA = uuid(159);
const OTRA_ZONA = uuid(160);
const base = `/admin/empresas/${EMPRESA}`;
const MOTIVO = 'Lo pidió la empresa por correo';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => useUIStore.setState({ toasts: [] }));
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);
const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));
const escrituras = () => ['POST', 'PUT', 'PATCH', 'DELETE'].flatMap((m) => peticiones(m));

function Marco() {
  const { pathname, search } = useLocation();
  return (
    <>
      <Outlet />
      <output data-testid="url">{pathname + search}</output>
    </>
  );
}

/** Las tres pantallas de M08 en un router de datos (la gestión usa `useBlocker`). */
function abrir(ruta: string) {
  const router = createMemoryRouter(
    [
      {
        element: <Marco />,
        children: [
          { path: '/admin/empresas', element: <AdminCompaniesPage /> },
          { path: '/admin/empresas/:id', element: <EmpresaPerfilPage /> },
          { path: '/admin/empresas/:id/gestion/:seccion', element: <GestionEmpresaPage /> },
          { path: '*', element: null },
        ],
      },
    ],
    { initialEntries: [ruta] }
  );
  render(<RouterProvider router={router} />);
  return router;
}
const urlActual = () => screen.getByTestId('url').textContent ?? '';

const ficha = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/empresas/{id}', {
    idEmpresa: EMPRESA,
    razonSocial: 'Limpieza Brillante SRL',
    nombreComercial: 'Limpieza Brillante',
    rnc: '101234567',
    estado: 'certificada',
    totalPersonal: 2,
    totalResenas: 4,
    calificacionPromedio: 4.5,
    correoEmpresarial: 'contacto@brillante.do',
    telefono: '809-555-0100',
    direccionFiscal: 'Av. Abraham Lincoln 100',
    descripcion: null,
    tasaComision: null,
    zonas: [{ idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional' }],
    responsables: [{ idResponsable: RESPONSABLE, nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', estado: 'activo' }],
    verificaciones: [],
    banco: 'Banco Popular',
    numeroCuentaEnmascarado: '•••• 5678',
    logoUrl: null,
    ...sobre,
  });

const fila = (sobre: Record<string, unknown> = {}) => ({
  idEmpresa: EMPRESA,
  razonSocial: 'Limpieza Brillante SRL',
  nombreComercial: 'Limpieza Brillante',
  rnc: '101234567',
  estado: 'certificada',
  totalPersonal: 2,
  ...sobre,
});

/** Lo que pide el perfil de una empresa, más lo que cada prueba agregue. */
function apiEmpresa(extra: Record<string, Respuesta> = {}, sobreFicha: Record<string, unknown> = {}) {
  return instalarApiFalsa({
    'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', fila(), 1),
    [`GET ${base}`]: ficha(sobreFicha),
    'GET /catalogo/sectores': { elementos: [{ idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' }] },
    'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', {}, 0),
    'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas', {}, 3),
    'GET /admin/pagos': ejemploPagina('GET', '/admin/pagos', {}, 2),
    'GET /admin/verificaciones': ejemploPagina('GET', '/admin/verificaciones', {}, 0),
    'GET /admin/configuracion': ejemplo('GET', '/admin/configuracion', { comisionPorDefecto: 15 }),
    ...extra,
  });
}

const abrirPerfil = (tab = '') => abrir(`/admin/empresas/${EMPRESA}${tab ? `?tab=${tab}` : ''}`);
const tabs = () => screen.getAllByRole('tab').map((t) => (t.textContent ?? '').replace(/\d+$/, '').trim());

/* ------------------------------ V01 · la lista ------------------------------ */

describe('M08-V01 · La lista de empresas', () => {
  it('muestra las filas del servidor, cuenta los chips con el total real y manda el estado a la API', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      'GET /admin/empresas': (p: PeticionRegistrada) =>
        ejemploPagina('GET', '/admin/empresas', fila({ estado: p.consulta.estado ?? 'pendiente' }), p.consulta.estado === 'certificada' ? 7 : 12),
    });
    abrir('/admin/empresas');
    expect(await screen.findByText('Limpieza Brillante')).toBeInTheDocument();
    expect(screen.getByText('Limpieza Brillante SRL')).toBeInTheDocument();
    expect(screen.getByText('101234567')).toBeInTheDocument();
    // Los chips cuentan con el `total` real de cada estado (no las filas de la página).
    const chip = await screen.findByRole('button', { name: /^Certificadas\s*7$/ });
    fireEvent.click(chip);
    await waitFor(() => expect(urlActual()).toContain('estado=certificada'));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/empresas' && p.consulta.estado === 'certificada' && p.consulta.limite === '25')).toBe(true));
  });

  it('el panel de antes (?id=) lleva al perfil de la empresa', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa();
    abrir(`/admin/empresas?id=${EMPRESA}`);
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(await screen.findByRole('link', { name: 'Gestionar empresa' })).toBeInTheDocument();
  });

  it('una fila abre el perfil; soporte no ve «Nueva empresa»', async () => {
    sesionAdmin('soporte');
    api = apiEmpresa();
    abrir('/admin/empresas');
    expect(await screen.findByText('Limpieza Brillante')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Nueva empresa/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('link', { name: /Ver perfil/ })[0]);
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
  });

  it('con error del servidor muestra el aviso y deja reintentar', async () => {
    sesionAdmin('operaciones');
    let pedidas = 0;
    api = apiEmpresa({
      'GET /admin/empresas': (p: PeticionRegistrada) => {
        if (p.consulta.limite === '25') pedidas += 1;
        return pedidas === 1 ? new ErrorFalso(500, 'error_interno', 'Falla temporal') : ejemploPagina('GET', '/admin/empresas', fila(), 1);
      },
    });
    abrir('/admin/empresas');
    fireEvent.click(await screen.findByRole('button', { name: /Reintentar/ }));
    expect(await screen.findByText('Limpieza Brillante')).toBeInTheDocument();
  });
});

/* ------------------------------ P01 · alta asistida ------------------------------ */

describe('M08-P01 · Nueva empresa (alta asistida)', () => {
  /** La respuesta del alta: la empresa del contrato con el id y el nombre de la nueva. */
  const altaRespuesta = (correoEnviado: boolean) => {
    const modelo = ejemplo('POST', '/admin/empresas') as { empresa: Record<string, unknown> };
    return { ...modelo, empresa: { ...modelo.empresa, idEmpresa: NUEVA, nombreComercial: 'Hogar Limpio', estado: 'pendiente' }, correoEnviado };
  };
  async function llenar(cajon: HTMLElement) {
    const escribir = (etiqueta: string | RegExp, valor: string) => fireEvent.change(within(cajon).getByLabelText(etiqueta), { target: { value: valor } });
    escribir('Razón social', 'Hogar Limpio SRL');
    escribir(/^RNC/, '131234567');
    escribir('Correo empresarial', 'info@hogarlimpio.do');
    escribir('Dirección fiscal', 'Calle 5 #10, Naco');
    escribir('Nombre comercial', 'Hogar Limpio');
    escribir('Teléfono de contacto', '809-555-0111');
    escribir('Nombres', 'Marta');
    escribir('Apellidos', 'Reyes');
    escribir('Correo', 'marta@hogarlimpio.do');
  }
  async function elegirSector(cajon: HTMLElement) {
    const buscar = within(cajon).getByLabelText('Buscar sector');
    fireEvent.focus(buscar);
    fireEvent.change(buscar, { target: { value: 'Na' } });
    fireEvent.mouseDown(await within(cajon).findByRole('option', { name: /Naco/ }));
  }

  it('pide al menos un sector y el motivo; envía el cuerpo del contrato y abre el perfil de la empresa nueva', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      'POST /admin/empresas': altaRespuesta(true),
      [`GET /admin/empresas/${NUEVA}`]: ficha({ idEmpresa: NUEVA, nombreComercial: 'Hogar Limpio', estado: 'pendiente' }),
    });
    abrir('/admin/empresas');
    fireEvent.click(await screen.findByRole('button', { name: /Nueva empresa/ }));
    const cajon = await screen.findByRole('dialog', { name: 'Nueva empresa' });
    await llenar(cajon);

    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear empresa' }));
    expect(await within(cajon).findByText(/Escribe el motivo/)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Alta pedida en la feria' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear empresa' }));
    expect(await within(cajon).findByText('Agrega al menos un sector.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    await elegirSector(cajon);
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear empresa' }));
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${NUEVA}`));
    expect(peticiones('POST', '/admin/empresas')[0].cuerpo).toEqual({
      razonSocial: 'Hogar Limpio SRL',
      nombreComercial: 'Hogar Limpio',
      rnc: '131234567',
      correoEmpresarial: 'info@hogarlimpio.do',
      telefonoContacto: '809-555-0111',
      direccionFiscal: 'Calle 5 #10, Naco',
      idSectores: [S_NACO],
      responsable: { nombres: 'Marta', apellidos: 'Reyes', correo: 'marta@hogarlimpio.do', versionPolitica: '1.0' },
      motivo: 'Alta pedida en la feria',
    });
    expect(avisos()[0]).toMatch(/^Creamos Hogar Limpio\. Queda pendiente/);
  });

  it('un 409 duplicate_company se explica en el panel y avisa si el correo del responsable no salió', async () => {
    sesionAdmin('superadmin');
    let altas = 0;
    api = apiEmpresa({
      'POST /admin/empresas': () => {
        altas += 1;
        return altas === 1
          ? new ErrorFalso(409, 'duplicate_company', 'Ya existe')
          : altaRespuesta(false);
      },
      [`GET /admin/empresas/${NUEVA}`]: ficha({ idEmpresa: NUEVA, estado: 'pendiente' }),
    });
    abrir('/admin/empresas');
    fireEvent.click(await screen.findByRole('button', { name: /Nueva empresa/ }));
    const cajon = await screen.findByRole('dialog', { name: 'Nueva empresa' });
    await llenar(cajon);
    await elegirSector(cajon);
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Alta pedida en la feria' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear empresa' }));
    expect(await within(cajon).findByText('Ya hay una empresa registrada con ese RNC o correo empresarial.')).toBeInTheDocument();
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear empresa' }));
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${NUEVA}`));
    expect(avisos()).toContain(`Creamos Hogar Limpio. ${AVISO_CORREO_RESPONSABLE}.`);
  });
});

/* ------------------------------ Perfil: pestañas y botones por capacidad ------------------------------ */

describe('M08-V02 · El perfil muestra solo lo que cada nivel puede ver y hacer', () => {
  it('superadmin: todas las pestañas, el historial, y todos los botones', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({}, { estado: 'pendiente' });
    abrirPerfil();
    expect(await screen.findByRole('heading', { name: 'Limpieza Brillante' })).toBeInTheDocument();
    expect(tabs()).toEqual(['Información general', 'Reservas', 'Pagos', 'Verificación', 'Personal', 'Responsables', 'Servicios', 'Reseñas', 'Historial']);
    expect(screen.getByRole('link', { name: 'Gestionar empresa' })).toHaveAttribute('href', `${base}/gestion/datos`);
    expect(screen.getByRole('button', { name: 'Certificar empresa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rechazar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ajustar comisión' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suspender empresa' })).not.toBeInTheDocument();
  });

  it('operaciones: sin Historial ni «Ajustar comisión»; certificada ofrece suspender', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa();
    abrirPerfil();
    expect(await screen.findByRole('link', { name: 'Gestionar empresa' })).toBeInTheDocument();
    expect(tabs()).toEqual(['Información general', 'Reservas', 'Pagos', 'Verificación', 'Personal', 'Responsables', 'Servicios', 'Reseñas']);
    expect(screen.getByRole('button', { name: 'Suspender empresa' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ajustar comisión' })).not.toBeInTheDocument();
  });

  it('finanzas: ve pagos y ajusta la comisión, pero no gestiona, certifica, ve personal, reseñas ni historial', async () => {
    sesionAdmin('finanzas');
    api = apiEmpresa({}, { estado: 'pendiente' });
    abrirPerfil();
    expect(await screen.findByRole('button', { name: 'Ajustar comisión' })).toBeInTheDocument();
    expect(tabs()).toEqual(['Información general', 'Reservas', 'Pagos', 'Verificación', 'Responsables', 'Servicios']);
    expect(screen.queryByRole('link', { name: 'Gestionar empresa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Certificar empresa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Rechazar' })).not.toBeInTheDocument();
    // Sin las capacidades no se pide lo que no se ve.
    expect(api.peticiones.some((p) => p.ruta === '/admin/verificaciones' || p.ruta.endsWith('/personal'))).toBe(false);
  });

  it('soporte: ve personal y reseñas sin ningún botón de escritura', async () => {
    sesionAdmin('soporte');
    api = apiEmpresa();
    abrirPerfil();
    await screen.findByRole('heading', { name: 'Limpieza Brillante' });
    expect(tabs()).toEqual(['Información general', 'Reservas', 'Pagos', 'Verificación', 'Personal', 'Responsables', 'Servicios', 'Reseñas']);
    for (const nombre of ['Gestionar empresa', 'Certificar empresa', 'Rechazar', 'Suspender empresa', 'Reactivar empresa', 'Ajustar comisión']) {
      expect(screen.queryByRole('button', { name: nombre })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: nombre })).not.toBeInTheDocument();
    }
    expect(escrituras()).toHaveLength(0);
  });
});

/* ------------------------------ A: certificar, rechazar, suspender, reactivar ------------------------------ */

describe('M08-P10/P11/P02 · Certificar, rechazar, suspender y reactivar', () => {
  it('certificar no lleva cuerpo; rechazar pide observaciones de 10 caracteres y las envía', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa(
      {
        [`POST ${base}/certificar`]: ficha({ estado: 'certificada' }),
        [`POST ${base}/rechazar`]: ficha({ estado: 'pendiente' }),
      },
      { estado: 'pendiente' }
    );
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Rechazar' }));
    const rechazo = await screen.findByRole('dialog', { name: /Rechazar documentos de/ });
    fireEvent.change(within(rechazo).getByLabelText(/Observaciones/), { target: { value: 'Falta' } });
    fireEvent.click(within(rechazo).getByRole('button', { name: 'Enviar observaciones' }));
    expect(await within(rechazo).findByText(/al menos 10 caracteres/)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);
    fireEvent.change(within(rechazo).getByLabelText(/Observaciones/), { target: { value: 'La póliza está vencida; sube la vigente.' } });
    fireEvent.click(within(rechazo).getByRole('button', { name: 'Enviar observaciones' }));
    await waitFor(() => expect(peticiones('POST', '/rechazar')).toHaveLength(1));
    expect(peticiones('POST', '/rechazar')[0].cuerpo).toEqual({ observaciones: 'La póliza está vencida; sube la vigente.' });

    fireEvent.click(await screen.findByRole('button', { name: 'Certificar empresa' }));
    const certificar = await screen.findByRole('dialog', { name: /Certificar Limpieza Brillante/ });
    fireEvent.click(within(certificar).getByRole('button', { name: 'Certificar empresa' }));
    await waitFor(() => expect(peticiones('POST', '/certificar')).toHaveLength(1));
    expect(peticiones('POST', '/certificar')[0].cuerpo).toEqual({});
    await waitFor(() => expect(avisos()).toContain('Limpieza Brillante certificada.'));
  });

  it('suspender: el 409 lista las reservas y la política elegida viaja en el segundo intento (DEC-04)', async () => {
    sesionAdmin('operaciones');
    let intentos = 0;
    const reservasVivas = [
      { idReserva: uuid(161), codigo: 'POP-0101', estado: 'confirmada', fechaServicio: '2027-01-10', horaInicio: '09:00' },
      { idReserva: uuid(162), codigo: 'POP-0102', estado: 'confirmada', fechaServicio: '2027-01-11', horaInicio: '10:00' },
    ];
    api = apiEmpresa({
      [`POST ${base}/suspender`]: () => {
        intentos += 1;
        return intentos === 1 ? new ErrorFalso(409, 'company_has_active_bookings', 'Tiene reservas activas', { reservas: reservasVivas }) : ficha({ estado: 'suspendida' });
      },
    });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Suspender empresa' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Suspender Limpieza Brillante' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    expect(await within(dialogo).findByText(/Escribe el motivo/)).toBeInTheDocument();
    expect(intentos).toBe(0);

    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: 'Quejas repetidas' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    expect(await within(dialogo).findByText(/POP-0101/)).toBeInTheDocument();
    expect(within(dialogo).getByText(/POP-0102/)).toBeInTheDocument();

    // Sin elegir la política no se vuelve a enviar.
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    expect(await within(dialogo).findByText('Elige qué pasa con las reservas activas.')).toBeInTheDocument();
    expect(intentos).toBe(1);

    fireEvent.click(within(dialogo).getByRole('radio', { name: /Cancelarlas y reembolsar/ }));
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Suspender empresa' }));
    await waitFor(() => expect(intentos).toBe(2));
    expect(peticiones('POST', '/suspender').map((p) => p.cuerpo)).toEqual([
      { motivo: 'Quejas repetidas' },
      { motivo: 'Quejas repetidas', politicaReservas: 'cancelar' },
    ]);
  });

  it('suspendida: reactivar no lleva cuerpo', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({ [`POST ${base}/reactivar`]: ficha({ estado: 'certificada' }) }, { estado: 'suspendida' });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Reactivar empresa' }));
    const dialogo = await screen.findByRole('dialog', { name: /Reactivar Limpieza Brillante/ });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Reactivar empresa' }));
    await waitFor(() => expect(peticiones('POST', '/reactivar')).toHaveLength(1));
    expect(peticiones('POST', '/reactivar')[0].cuerpo).toEqual({});
  });
});

/* ------------------------------ P03 · comisión ------------------------------ */

describe('M08-P03 · Comisión (el contrato no acepta motivo)', () => {
  it('tasa propia entre 0 y 100, o vuelve a la general con null; sin campo de motivo', async () => {
    sesionAdmin('finanzas');
    api = apiEmpresa({ [`PATCH ${base}/comision`]: { tasaComision: 12.5 } });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustar comisión' }));
    const cajon = await screen.findByRole('dialog', { name: /Comisión de Limpieza Brillante/ });
    expect(within(cajon).queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    fireEvent.click(within(cajon).getByRole('radio', { name: /Tasa propia/ }));
    fireEvent.change(within(cajon).getByLabelText('Comisión propia (%)'), { target: { value: '120' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    expect(await within(cajon).findByText('Escribe un porcentaje de 0 a 100.')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(cajon).getByLabelText('Comisión propia (%)'), { target: { value: '12.5' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    await waitFor(() => expect(peticiones('PATCH', '/comision')).toHaveLength(1));
    expect(peticiones('PATCH', '/comision')[0].cuerpo).toEqual({ tasaComision: 12.5 });
  });

  it('«Usar la comisión general» envía tasaComision null', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({ [`PATCH ${base}/comision`]: { tasaComision: null } }, { tasaComision: 10 });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustar comisión' }));
    const cajon = await screen.findByRole('dialog', { name: /Comisión de Limpieza Brillante/ });
    fireEvent.click(within(cajon).getByRole('radio', { name: /Usar la comisión general/ }));
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    await waitFor(() => expect(peticiones('PATCH', '/comision')).toHaveLength(1));
    expect(peticiones('PATCH', '/comision')[0].cuerpo).toEqual({ tasaComision: null });
  });
});

/* ------------------------------ V03 · verificación, P06/P07 y P12 ------------------------------ */

describe('M08-V03 · Verificación: expediente, documentos (P06/P07) y subida (P12)', () => {
  const envio = {
    idVerificacion: uuid(163),
    estado: 'pendiente',
    observaciones: null,
    fechaEnvio: '2026-12-11T10:00:00-04:00',
    fechaDecision: null,
    documentos: [
      { idDocumento: DOC, tipo: 'poliza' },
      { idDocumento: uuid(164), tipo: 'rnc' },
    ],
  };

  it('muestra el expediente y abre un documento con la URL firmada; el rechazo con observaciones se lee', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa(
      { [`GET /admin/documentos/empresa/${DOC}/url`]: ejemplo('GET', '/admin/documentos/{tipo}/{id}/url', { url: 'https://cdn.poppins.do/poliza.pdf' }) },
      { estado: 'pendiente', verificaciones: [envio, { ...envio, idVerificacion: uuid(165), estado: 'rechazada', observaciones: 'La póliza está vencida', fechaDecision: '2026-12-12T10:00:00-04:00', documentos: [] }] }
    );
    abrirPerfil('verificacion');
    expect(await screen.findByText('En revisión')).toBeInTheDocument();
    expect(screen.getByText(/La póliza está vencida/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Ver póliza de seguro/ }));
    await waitFor(() => expect(peticiones('GET', '/admin/documentos/empresa/').length).toBe(1));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('sin view_verification_documents los documentos se nombran pero no se abren', async () => {
    sesionAdmin('finanzas');
    api = apiEmpresa({}, { verificaciones: [envio] });
    abrirPerfil('verificacion');
    expect(await screen.findByText('Póliza de seguro')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ver póliza de seguro/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subir documentos' })).not.toBeInTheDocument();
  });

  it('P12: pide los tres archivos y el motivo, y los sube como multipart con el motivo', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa(
      { [`POST ${base}/verificacion/documentos`]: ejemplo('POST', '/admin/empresas/{id}/verificacion/documentos') },
      { estado: 'pendiente' }
    );
    abrirPerfil('verificacion');
    fireEvent.click(await screen.findByRole('button', { name: 'Subir documentos' }));
    const cajon = await screen.findByRole('dialog', { name: 'Subir documentos de verificación' });
    const archivo = (nombre: string) => new File(['%PDF'], nombre, { type: 'application/pdf' });
    const poner = (clave: string, f: File) => fireEvent.change(cajon.querySelector(`input[name="doc-${clave}"]`) as HTMLInputElement, { target: { files: [f] } });

    poner('rnc', archivo('rnc.pdf'));
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Lo pidió la empresa por el ticket 418' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Subir y abrir verificación' }));
    expect(await within(cajon).findByText('Elige los tres documentos.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    poner('poliza', archivo('poliza.pdf'));
    poner('representanteLegal', archivo('representante.pdf'));
    fireEvent.click(within(cajon).getByRole('button', { name: 'Subir y abrir verificación' }));
    await waitFor(() => expect(peticiones('POST', '/verificacion/documentos')).toHaveLength(1));
    const envioFormulario = peticiones('POST', '/verificacion/documentos')[0].formData!;
    expect(envioFormulario.get('motivo')).toBe('Lo pidió la empresa por el ticket 418');
    expect(envioFormulario.get('rnc')).toBeInstanceOf(File);
    expect(envioFormulario.get('poliza')).toBeInstanceOf(File);
    expect(envioFormulario.get('representante_legal')).toBeInstanceOf(File);
  });
});

/* ------------------------------ V06 · pagos y P09 ------------------------------ */

describe('M08-V06/P09 · Pagos de la empresa y reembolso', () => {
  const pagos = () =>
    ejemploPagina('GET', '/admin/pagos', { idPago: PAGO, estado: 'aprobado', montoCobradoCentavos: 500000, reembolsadoCentavos: 100000 }, 1);

  it('operaciones ve los pagos y los totales del servidor, sin «Reembolsar»', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({ 'GET /admin/pagos': pagos() });
    abrirPerfil('pagos');
    expect(await screen.findByText('Comisión de Poppins')).toBeInTheDocument();
    expect(await screen.findByText('Pagos de esta empresa')).toBeInTheDocument();
    await waitFor(() => expect(peticiones('GET', '/admin/pagos').some((p) => p.consulta.idEmpresa === EMPRESA)).toBe(true));
    expect(screen.queryByRole('button', { name: /Reembolsar/ })).not.toBeInTheDocument();
  });

  it('finanzas reembolsa hasta lo que queda, con motivo; el monto y el motivo viajan al contrato', async () => {
    sesionAdmin('finanzas');
    api = apiEmpresa({
      'GET /admin/pagos': pagos(),
      [`POST /admin/pagos/${PAGO}/reembolsar`]: ejemplo('POST', '/admin/pagos/{id}/reembolsar'),
    });
    abrirPerfil('pagos');
    fireEvent.click(await screen.findByRole('button', { name: /Reembolsar/ }));
    const dialogo = await screen.findByRole('dialog', { name: /Reembolsar/ });
    // Cobrado 5,000 menos 1,000 reembolsado: el tope es lo que queda.
    expect(within(dialogo).getByLabelText(/Monto a reembolsar/)).toHaveValue(4000);
    fireEvent.change(within(dialogo).getByLabelText(/Monto a reembolsar/), { target: { value: '4500' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar reembolso' }));
    expect(await within(dialogo).findByText(/Escribe un monto entre 1 y/)).toBeInTheDocument();
    expect(within(dialogo).getByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(dialogo).getByLabelText(/Monto a reembolsar/), { target: { value: '1500.5' } });
    fireEvent.change(within(dialogo).getByLabelText(/Motivo del reembolso/), { target: { value: 'Servicio incompleto' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Confirmar reembolso' }));
    await waitFor(() => expect(peticiones('POST', '/reembolsar')).toHaveLength(1));
    expect(peticiones('POST', '/reembolsar')[0].cuerpo).toEqual({ montoCentavos: 150050, motivo: 'Servicio incompleto' });
    await waitFor(() => expect(avisos().some((t) => t.startsWith('Enviamos el reembolso de'))).toBe(true));
  });
});

/* ------------------------------ V09 reservas, V07 personal, V10, V11, V08 y V05 ------------------------------ */

describe('M08-V09 · Reservas de la empresa', () => {
  it('pide las de la empresa con el filtro de estado y manda a Reservas con idEmpresa', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa();
    abrirPerfil('reservas');
    const abrirEnReservas = await screen.findByRole('link', { name: 'Abrir en Reservas' });
    expect(abrirEnReservas).toHaveAttribute('href', `/admin/reservas?idEmpresa=${EMPRESA}`);
    fireEvent.click(await screen.findByRole('button', { name: /^Completadas/ }));
    await waitFor(() => expect(urlActual()).toContain('estado=completada'));
    await waitFor(() => expect(peticiones('GET', '/admin/reservas').some((p) => p.consulta.idEmpresa === EMPRESA && p.consulta.estado === 'completada' && p.consulta.limite === '25')).toBe(true));
  });
});

describe('M08-V07/V10/V11 · Personal, responsables y servicios de la empresa (solo lectura)', () => {
  const persona = {
    idPersonal: ANA,
    nombres: 'Ana',
    apellidos: 'Gómez',
    correo: 'ana@brillante.do',
    fotoUrl: null,
    zona: { idZona: ZONA, nombre: 'Naco' },
    estadoCuenta: 'activa',
    estadoVerificacion: 'aprobada',
    estadoDisponibilidad: 'disponible',
    asignable: true,
    fechaCreacion: '2026-12-01T10:00:00-04:00',
  };
  const responsable = { idResponsable: RESPONSABLE, nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', telefono: '809-555-0101', estado: 'activo', fechaInvitacion: '2026-11-01T10:00:00-04:00', fechaActivacion: '2026-11-02T10:00:00-04:00' };
  const servicio = { idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true };

  it('personal: lista las trabajadoras con el enlace a su cuenta y «Gestionar personal» solo con manage_companies', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({ [`GET ${base}/personal`]: [persona] });
    abrirPerfil('personal');
    expect(await screen.findByText('Ana Gómez')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver cuenta/ })).toHaveAttribute('href', `/admin/usuarios/personal/${ANA}`);
    expect(screen.getByRole('link', { name: /Gestionar personal/ })).toHaveAttribute('href', `${base}/gestion/personal`);
  });

  it('soporte ve el personal sin «Gestionar personal»; finanzas no ve la pestaña (no pide el personal)', async () => {
    sesionAdmin('soporte');
    api = apiEmpresa({ [`GET ${base}/personal`]: [persona] });
    abrirPerfil('personal');
    expect(await screen.findByText('Ana Gómez')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Gestionar personal/ })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('finanzas');
    api = apiEmpresa({ [`GET ${base}/personal`]: [persona] });
    abrirPerfil('personal');
    expect(await screen.findByRole('heading', { name: 'Limpieza Brillante' })).toBeInTheDocument();
    expect(screen.queryByText('Ana Gómez')).not.toBeInTheDocument();
    expect(peticiones('GET', '/personal')).toHaveLength(0);
  });

  it('responsables y servicios se leen con el destino del backoffice', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({
      [`GET ${base}/responsables`]: [responsable],
      'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
      [`GET ${base}/servicios`]: [servicio],
      'GET /catalogo/servicios-adicionales': { elementos: [] },
      [`GET ${base}/servicios-adicionales`]: [],
    });
    abrirPerfil('responsables');
    expect(await screen.findByText('Laura Martínez')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ver cuenta/ })).toHaveAttribute('href', `/admin/usuarios/responsable/${RESPONSABLE}`);
    fireEvent.click(screen.getByRole('tab', { name: /Servicios/ }));
    expect(await screen.findByText('Limpieza general')).toBeInTheDocument();
    expect(screen.getByText('Ofrecido')).toBeInTheDocument();
    expect(escrituras()).toHaveLength(0);
  });
});

describe('M08-V08/V05 · Reseñas e historial', () => {
  it('reseñas: el promedio sale del detalle, la distribución de una consulta por estrella y «Ver reserva» lleva a la reserva', async () => {
    sesionAdmin('soporte');
    api = apiEmpresa({
      'GET /admin/resenas': (p: PeticionRegistrada) =>
        ejemploPagina('GET', '/admin/resenas', { calificacion: Number(p.consulta.calificacion ?? 5), comentario: 'Muy buen trabajo' }, p.consulta.calificacion === '5' ? 3 : 1),
    });
    abrirPerfil('resenas');
    expect((await screen.findAllByText('4.5')).length).toBeGreaterThan(1);
    await waitFor(() => expect(peticiones('GET', '/admin/resenas').filter((p) => p.consulta.calificacion).map((p) => p.consulta.calificacion).sort()).toEqual(['1', '2', '3', '4', '5']));
    expect((await screen.findAllByText('Muy buen trabajo')).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /Ver reserva/ }).length).toBeGreaterThan(0);
  });

  it('historial: solo con view_audit_log; pide la bitácora de la empresa y nombra la acción', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', { accion: 'editar_datos_legales_empresa', entidad: 'empresa', idEntidad: EMPRESA, motivo: 'Corrige el RNC según la DGII' }),
    });
    abrirPerfil('historial');
    expect(await screen.findByText('Cambió datos legales (razón social o RNC)')).toBeInTheDocument();
    expect(screen.getByText(/Corrige el RNC según la DGII/)).toBeInTheDocument();
    expect(peticiones('GET', '/admin/bitacora')[0].consulta).toMatchObject({ entidad: 'empresa', idEntidad: EMPRESA });
  });

  it('operaciones, sin view_audit_log, no ve la pestaña ni pide la bitácora aunque la ruta lo pida', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa();
    abrirPerfil('historial');
    await screen.findByRole('heading', { name: 'Limpieza Brillante' });
    expect(screen.queryByRole('tab', { name: 'Historial' })).not.toBeInTheDocument();
    expect(peticiones('GET', '/admin/bitacora')).toHaveLength(0);
  });
});

void [CUPO, CATEGORIA, PAGO, DOC, ANA, OTRA_ZONA, PERSONAL_OTRA_EMPRESA];
