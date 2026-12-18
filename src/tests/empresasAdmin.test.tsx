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
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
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

  it('la columna «Comisión» muestra el porcentaje propio y «General» cuando tasaComision es null (BE-018)', async () => {
    sesionAdmin('soporte');
    const OTRA = uuid(190);
    const pagina = ejemploPagina('GET', '/admin/empresas', fila(), 2) as { elementos: Record<string, unknown>[] };
    api = apiEmpresa({
      'GET /admin/empresas': {
        ...pagina,
        elementos: [
          { ...pagina.elementos[0], ...fila({ tasaComision: 12.5 }) },
          { ...pagina.elementos[0], ...fila({ idEmpresa: OTRA, nombreComercial: 'Casa Clara', razonSocial: 'Casa Clara SRL', rnc: '131234567', tasaComision: null }) },
        ],
      },
    });
    abrir('/admin/empresas');
    expect(await screen.findByText('Casa Clara')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Comisión' })).toBeInTheDocument();
    const filaDe = (nombre: string) => screen.getByText(nombre).closest('tr') as HTMLElement;
    expect(within(filaDe('Limpieza Brillante')).getByText('12.5%')).toBeInTheDocument();
    expect(within(filaDe('Casa Clara')).getByText('General')).toBeInTheDocument();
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
    api = apiEmpresa({ [`PATCH ${base}/comision`]: ejemplo('PATCH', '/admin/empresas/{id}/comision', { idEmpresa: EMPRESA, tasaComision: 12.5 }) });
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
    // Antes de enviar pide confirmar y avisa de la bitácora (el backend la registra como cambiar_comision).
    const confirmacion = await screen.findByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' });
    expect(within(confirmacion).getByText(/Este cambio queda registrado en la bitácora\./)).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(peticiones('PATCH', '/comision')).toHaveLength(1));
    expect(peticiones('PATCH', '/comision')[0].cuerpo).toEqual({ tasaComision: 12.5 });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /comisión/i })).not.toBeInTheDocument());
  });

  it('cancelar la confirmación no envía nada y deja el cajón abierto; un error del servidor se muestra en el cajón', async () => {
    sesionAdmin('finanzas');
    api = apiEmpresa({ [`PATCH ${base}/comision`]: new ErrorFalso(500, 'error_interno', 'Falla temporal') });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustar comisión' }));
    const cajon = await screen.findByRole('dialog', { name: /Comisión de Limpieza Brillante/ });
    fireEvent.click(within(cajon).getByRole('radio', { name: /Tasa propia/ }));
    fireEvent.change(within(cajon).getByLabelText('Comisión propia (%)'), { target: { value: '8' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    let confirmacion = await screen.findByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' });
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' })).not.toBeInTheDocument());
    expect(peticiones('PATCH')).toHaveLength(0);
    expect(screen.getByRole('dialog', { name: /Comisión de Limpieza Brillante/ })).toBeInTheDocument();

    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    confirmacion = await screen.findByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' });
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(peticiones('PATCH', '/comision')).toHaveLength(1));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' })).not.toBeInTheDocument());
    expect(screen.getByRole('dialog', { name: /Comisión de Limpieza Brillante/ })).toBeInTheDocument();
    expect(await within(cajon).findByRole('alert')).toBeInTheDocument();
  });

  it('«Usar la comisión general» envía tasaComision null', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({ [`PATCH ${base}/comision`]: ejemplo('PATCH', '/admin/empresas/{id}/comision', { idEmpresa: EMPRESA, tasaComision: null }) }, { tasaComision: 10 });
    abrirPerfil();
    fireEvent.click(await screen.findByRole('button', { name: 'Ajustar comisión' }));
    const cajon = await screen.findByRole('dialog', { name: /Comisión de Limpieza Brillante/ });
    fireEvent.click(within(cajon).getByRole('radio', { name: /Usar la comisión general/ }));
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar comisión' }));
    const confirmacion = await screen.findByRole('dialog', { name: '¿Cambiar la comisión de Limpieza Brillante?' });
    expect(within(confirmacion).getByText(/Pasará a usar la comisión general/)).toBeInTheDocument();
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Confirmar' }));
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

/* ------------------------------ V12 a V16 · gestión: lo común (un motivo, cambios sin guardar) ------------------------------ */

const S_PIANTINI = uuid(166);
const zonasDe = (...extra: Array<Record<string, unknown>>) => [
  { idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: S_NACO },
  ...extra,
];

/** Lo que pide «Datos, logo y zonas», más lo que cada prueba agregue. */
function apiDatos(extra: Record<string, Respuesta> = {}, sobreFicha: Record<string, unknown> = {}) {
  return apiEmpresa(
    {
      'GET /catalogo/sectores': {
        elementos: [
          { idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' },
          { idSector: S_PIANTINI, nombre: 'Piantini', provincia: 'Distrito Nacional' },
        ],
      },
      [`GET ${base}/zonas`]: zonasDe(),
      ...extra,
    },
    sobreFicha
  );
}

const abrirGestion = (seccion: string) => abrir(`/admin/empresas/${EMPRESA}/gestion/${seccion}`);
const guardarCambios = () => screen.getByRole('button', { name: 'Guardar cambios' });

/** Escribe el motivo en el diálogo único del guardado y confirma. */
async function confirmarMotivo(motivo = MOTIVO) {
  const dialogo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
  fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
}

describe('M08-V12 a V16 · Gestionar empresa: permisos y un solo motivo', () => {
  it('sin manage_companies la ruta lleva al perfil y no pide nada de gestión', async () => {
    sesionAdmin('soporte');
    api = apiDatos();
    abrirGestion('datos');
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
    expect(peticiones('GET', '/zonas')).toHaveLength(0);
  });

  it('una sección que no existe lleva a «Datos, logo y zonas»', async () => {
    sesionAdmin('operaciones');
    api = apiDatos();
    abrirGestion('inventada');
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}/gestion/datos`));
  });

  it('«Guardar cambios» espera un cambio; un solo motivo (5 a 500) para todo; manda solo lo que cambió y vuelve al perfil', async () => {
    sesionAdmin('operaciones');
    api = apiDatos({ [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}') });
    abrirGestion('datos');
    const telefono = await screen.findByLabelText(/Teléfono de contacto/);
    expect(guardarCambios()).toBeDisabled();
    expect(screen.getByText('Cambios sin guardar')).not.toHaveClass('on');

    fireEvent.change(telefono, { target: { value: '809-555-0199' } });
    expect(guardarCambios()).toBeEnabled();
    expect(screen.getByText('Cambios sin guardar')).toHaveClass('on');
    fireEvent.click(guardarCambios());

    const dialogo = await screen.findByRole('dialog', { name: 'Motivo del cambio' });
    expect(dialogo).toHaveTextContent('Vas a guardar cambios en «Datos, logo y zonas» de Limpieza Brillante');
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: 'corto' } });
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: 'sí' } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await within(dialogo).findByText(/al menos 5 caracteres/)).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: MOTIVO } });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar con este motivo' }));
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(peticiones('PATCH')).toHaveLength(1);
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ telefonoContacto: '809-555-0199', motivo: MOTIVO });
    expect(avisos()).toContain('Guardamos los cambios de Limpieza Brillante. Quedó en la bitácora.');
  });

  it('con view_audit_log, al guardar abre el historial', async () => {
    sesionAdmin('superadmin');
    api = apiDatos({ [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}') });
    abrirGestion('datos');
    fireEvent.change(await screen.findByLabelText(/Dirección fiscal/), { target: { value: 'Calle Nueva 5' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}?tab=historial`));
  });

  it('un RNC con 8 dígitos no se envía y se explica; la descripción vacía viaja como null', async () => {
    sesionAdmin('operaciones');
    api = apiDatos({ [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}') }, { descripcion: 'Limpiamos casas' });
    abrirGestion('datos');
    const rnc = await screen.findByLabelText(/^RNC/);
    fireEvent.change(rnc, { target: { value: '12345678' } });
    fireEvent.click(guardarCambios());
    expect(await screen.findByText('El RNC debe tener 9 u 11 dígitos.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Motivo del cambio' })).not.toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(rnc, { target: { value: '101234567' } });
    fireEvent.change(screen.getByLabelText('Descripción'), { target: { value: '' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ descripcion: null, motivo: MOTIVO });
  });

  it('salir con cambios pide confirmación: «Seguir editando» se queda y «Descartar cambios» sale sin enviar nada', async () => {
    sesionAdmin('operaciones');
    api = apiDatos();
    abrirGestion('datos');
    fireEvent.change(await screen.findByLabelText(/Teléfono de contacto/), { target: { value: '809-555-0199' } });
    fireEvent.click(screen.getByRole('link', { name: /Cancelar/ }));
    const aviso = await screen.findByRole('dialog', { name: 'Tienes cambios sin guardar' });
    fireEvent.click(within(aviso).getByRole('button', { name: 'Seguir editando' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Tienes cambios sin guardar' })).not.toBeInTheDocument());
    expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}/gestion/datos`);

    fireEvent.click(screen.getByRole('link', { name: /Cancelar/ }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Tienes cambios sin guardar' })).getByRole('button', { name: 'Descartar cambios' }));
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(escrituras()).toHaveLength(0);
  });

  it('sin cambios, Cancelar sale sin preguntar', async () => {
    sesionAdmin('operaciones');
    api = apiDatos();
    abrirGestion('datos');
    fireEvent.click(await screen.findByRole('link', { name: /Cancelar/ }));
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
  });

  it('si un paso falla a medias, dice cuál y al reintentar no repite el que ya salió', async () => {
    sesionAdmin('operaciones');
    let altas = 0;
    api = apiDatos({
      [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}'),
      [`POST ${base}/zonas`]: () => {
        altas += 1;
        return altas === 1 ? new ErrorFalso(409, 'duplicate_zone', 'Ya cubre esa zona') : ejemplo('POST', '/admin/empresas/{id}/zonas');
      },
    });
    abrirGestion('datos');
    fireEvent.change(await screen.findByLabelText(/Teléfono de contacto/), { target: { value: '809-555-0199' } });
    fireEvent.click(screen.getByRole('button', { name: /Agregar zona/ }));
    const selectores = screen.getAllByLabelText('Sector');
    fireEvent.change(selectores[selectores.length - 1], { target: { value: S_PIANTINI } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Agregar la zona Piantini');
    expect(peticiones('PATCH')).toHaveLength(1);
    expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}/gestion/datos`);

    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(peticiones('PATCH')).toHaveLength(1);
    expect(peticiones('POST', '/zonas')).toHaveLength(2);
  });
});

/* ------------------------------ V13 · zonas, P04 logo y P05 cuenta ------------------------------ */

describe('M08-V13 · Zonas, logo (P04) y cuenta (P05)', () => {
  it('agrega, cambia y borra zonas con el mismo motivo; la zona con personal no se borra', async () => {
    sesionAdmin('operaciones');
    const otra = uuid(167);
    api = apiDatos({
      [`GET ${base}/zonas`]: zonasDe({ idZona: otra, zona: 'Piantini', provincia: 'Distrito Nacional', personal: 2, idSector: S_PIANTINI }),
      [`POST ${base}/zonas`]: ejemplo('POST', '/admin/empresas/{id}/zonas'),
      [`PATCH ${base}/zonas/${ZONA}`]: ejemplo('PATCH', '/admin/empresas/{id}/zonas/{idZona}'),
      [`DELETE ${base}/zonas/${ZONA}`]: undefined,
    });
    abrirGestion('datos');
    await screen.findByText('Zona 2');
    const eliminar = screen.getAllByRole('button', { name: 'Eliminar' });
    expect(eliminar[0]).toBeEnabled();
    expect(eliminar[1]).toBeDisabled();
    fireEvent.click(eliminar[0]);
    fireEvent.click(screen.getByRole('button', { name: /Agregar zona/ }));
    // Sin sector elegido no se guarda.
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('Elige el sector de cada zona nueva.'));
    expect(screen.queryByRole('dialog', { name: 'Motivo del cambio' })).not.toBeInTheDocument();

    const selectores = screen.getAllByLabelText('Sector');
    fireEvent.change(selectores[selectores.length - 1], { target: { value: S_NACO } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    expect(peticiones('DELETE', '/zonas/').map((p) => p.cuerpo)).toEqual([{ motivo: MOTIVO }]);
    expect(peticiones('POST', '/zonas')[0].cuerpo).toEqual({ idSector: S_NACO, motivo: MOTIVO });
  });

  it('P04: pide la imagen y el motivo; rechaza lo que no es JPG o PNG y sube el logo como multipart con el motivo', async () => {
    sesionAdmin('operaciones');
    api = apiDatos({ [`PUT ${base}/logo`]: ejemplo('PUT', '/admin/empresas/{id}/logo') });
    abrirGestion('datos');
    fireEvent.click(await screen.findByRole('button', { name: /Subir logo/ }));
    const cajon = await screen.findByRole('dialog', { name: 'Subir logo' });
    const entrada = cajon.querySelector('input[name="logo"]') as HTMLInputElement;
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Logo nuevo de la empresa' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Subir' }));
    await waitFor(() => expect(avisos()).toContain('Elige la imagen.'));

    fireEvent.change(entrada, { target: { files: [new File(['gif'], 'logo.gif', { type: 'image/gif' })] } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Subir' }));
    expect(await within(cajon).findByText('El logo debe ser una imagen JPG o PNG.')).toBeInTheDocument();
    expect(peticiones('PUT')).toHaveLength(0);

    fireEvent.change(entrada, { target: { files: [new File(['png'], 'logo.png', { type: 'image/png' })] } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Subir' }));
    await waitFor(() => expect(peticiones('PUT', '/logo')).toHaveLength(1));
    expect(peticiones('PUT', '/logo')[0].formData?.get('motivo')).toBe('Logo nuevo de la empresa');
    expect(peticiones('PUT', '/logo')[0].formData?.get('logo')).toBeInstanceOf(File);
    await waitFor(() => expect(avisos()).toContain('Subimos el logo de Limpieza Brillante.'));
  });

  it('P05: el número se escribe dos veces; viaja completo con el banco y el motivo; el contrato exige 6 a 20 dígitos', async () => {
    sesionAdmin('operaciones');
    api = apiDatos({ [`PATCH ${base}`]: ejemplo('PATCH', '/admin/empresas/{id}') });
    abrirGestion('datos');
    fireEvent.click(await screen.findByRole('button', { name: /Cambiar cuenta/ }));
    const cajon = await screen.findByRole('dialog', { name: 'Cambiar cuenta para liquidaciones' });
    fireEvent.change(within(cajon).getByLabelText(/Banco/), { target: { value: 'Banreservas' } });
    fireEvent.change(within(cajon).getByLabelText(/Número de cuenta nuevo/), { target: { value: '123456789' } });
    fireEvent.change(within(cajon).getByLabelText(/Repite el número/), { target: { value: '123456780' } });
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Cambió de banco' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar cuenta' }));
    await waitFor(() => expect(avisos()).toContain('Los dos números no coinciden.'));
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(cajon).getByLabelText(/Repite el número/), { target: { value: '123456789' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar cuenta' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ banco: 'Banreservas', numeroCuenta: '123456789', motivo: 'Cambió de banco' });
  });
});

/* ------------------------------ V16 · servicios y adicionales ------------------------------ */

describe('M08-V16 · Servicios y adicionales', () => {
  const COCINA = uuid(168);
  const PLANCHA = uuid(169);
  const VENTANAS = uuid(170);
  const servicio = { idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true };
  const apiServicios = (extra: Record<string, Respuesta> = {}) =>
    apiEmpresa({
      'GET /catalogo/categorias': {
        elementos: [
          { idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' },
          { idCategoria: COCINA, nombre: 'Cocina profunda', descripcion: null, codigo: 'cocina_profunda' },
        ],
      },
      [`GET ${base}/servicios`]: [servicio],
      'GET /catalogo/servicios-adicionales': {
        elementos: [
          { idServicioAdicional: PLANCHA, nombre: 'Planchado' },
          { idServicioAdicional: VENTANAS, nombre: 'Ventanas' },
        ],
      },
      [`GET ${base}/servicios-adicionales`]: [{ idServicioAdicional: PLANCHA, nombre: 'Planchado', precioCentavos: 55000, activo: true }],
      ...extra,
    });

  it('cambia precio y duración con un solo motivo; el contrato recibe centavos, minutos y el motivo', async () => {
    sesionAdmin('operaciones');
    api = apiServicios({ [`PUT ${base}/servicios/${CATEGORIA}`]: servicio });
    abrirGestion('servicios');
    const precio = await screen.findByLabelText(/Precio base \(RD\$\)/, { selector: `#gs-precio-${CATEGORIA}` });
    expect(precio).toHaveValue('1800');
    fireEvent.change(precio, { target: { value: '2000' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo('Precio acordado con la empresa');
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}`));
    const envio = peticiones('PUT', `/servicios/${CATEGORIA}`)[0].cuerpo as Record<string, unknown>;
    expect(envio).toMatchObject({ precioCentavos: 200000, duracionMinutos: 180, motivo: 'Precio acordado con la empresa' });
    expect(peticiones('PUT')).toHaveLength(1);
  });

  it('ofrecer una categoría nueva exige precio y duración válidos antes de pedir el motivo', async () => {
    sesionAdmin('operaciones');
    api = apiServicios({ [`PUT ${base}/servicios/${COCINA}`]: { ...servicio, idCategoria: COCINA, nombre: 'Cocina profunda' } });
    abrirGestion('servicios');
    const interruptores = await screen.findAllByRole('checkbox', { name: 'Lo ofrece' });
    fireEvent.click(interruptores[1]);
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('Escribe el precio base de Cocina profunda (mayor que cero).'));
    fireEvent.change(document.getElementById(`gs-precio-${COCINA}`) as HTMLInputElement, { target: { value: '1500' } });
    fireEvent.change(document.getElementById(`gs-dur-${COCINA}`) as HTMLInputElement, { target: { value: '10' } });
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('La duración de Cocina profunda es de 15 a 1440 minutos.'));
    expect(screen.queryByRole('dialog', { name: 'Motivo del cambio' })).not.toBeInTheDocument();
    expect(escrituras()).toHaveLength(0);

    fireEvent.change(document.getElementById(`gs-dur-${COCINA}`) as HTMLInputElement, { target: { value: '120' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(peticiones('PUT', `/servicios/${COCINA}`)).toHaveLength(1));
    expect(peticiones('PUT', `/servicios/${COCINA}`)[0].cuerpo).toMatchObject({ precioCentavos: 150000, duracionMinutos: 120, motivo: MOTIVO });
  });

  it('dejar de ofrecer un servicio y un adicional, y ofrecer otro adicional, con el mismo motivo', async () => {
    sesionAdmin('superadmin');
    api = apiServicios({
      [`DELETE ${base}/servicios/${CATEGORIA}`]: undefined,
      [`DELETE ${base}/servicios-adicionales/${PLANCHA}`]: undefined,
      [`PUT ${base}/servicios-adicionales/${VENTANAS}`]: { idServicioAdicional: VENTANAS, nombre: 'Ventanas', precioCentavos: 25000, activo: true },
    });
    abrirGestion('servicios');
    const interruptores = await screen.findAllByRole('checkbox', { name: 'Lo ofrece' });
    fireEvent.click(interruptores[0]);
    fireEvent.click(screen.getByRole('button', { name: /Quitar/ }));
    // Planchado, recién quitado, también vuelve a ofrecerse: la segunda fila es Ventanas.
    fireEvent.click(screen.getAllByRole('button', { name: /Ofrecer/ })[1]);
    fireEvent.change(screen.getByLabelText('Precio de Ventanas'), { target: { value: '250' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo('Ajuste del catálogo pedido por la empresa');
    await waitFor(() => expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}?tab=historial`));
    expect(peticiones('DELETE').map((p) => p.cuerpo)).toEqual([
      { motivo: 'Ajuste del catálogo pedido por la empresa' },
      { motivo: 'Ajuste del catálogo pedido por la empresa' },
    ]);
    expect(peticiones('PUT', '/servicios-adicionales')[0].cuerpo).toMatchObject({ precioCentavos: 25000, motivo: 'Ajuste del catálogo pedido por la empresa' });
  });
});

/* ------------------------------ V12 · cupos ------------------------------ */

describe('M08-V12 · Cupos', () => {
  const conReservas = { idCupo: uuid(171), inicio: '2027-01-15T14:00:00-04:00', fin: '2027-01-15T17:00:00-04:00', capacidad: 4, ocupados: 2, libres: 2, reservas: 2 };
  const libre = { idCupo: CUPO, inicio: '2027-01-15T09:00:00-04:00', fin: '2027-01-15T12:00:00-04:00', capacidad: 3, ocupados: 0, libres: 3, reservas: 0 };
  const lista = (...elementos: Array<Record<string, unknown>>) => ({
    elementos,
    pagina: 1,
    limite: 20,
    total: elementos.length,
    desde: '2026-12-18T00:00:00-04:00',
    hasta: '2026-12-24T23:59:00-04:00',
  });

  it('un cupo con reservas no se elimina; borrar uno libre espera al guardado y avisa; el borrado lleva el motivo', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      [`GET ${base}/cupos`]: lista(libre, conReservas),
      [`DELETE ${base}/cupos/${CUPO}`]: undefined,
    });
    abrirGestion('cupos');
    expect(await screen.findByText('2 reservas')).toBeInTheDocument();
    const eliminar = screen.getAllByRole('button', { name: 'Eliminar' });
    expect(eliminar).toHaveLength(1);
    fireEvent.click(eliminar[0]);
    expect(avisos()).toContain('El cupo se borra al guardar los cambios.');
    expect(peticiones('DELETE')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();

    fireEvent.click(guardarCambios());
    await confirmarMotivo('Cierre por feriado');
    await waitFor(() => expect(peticiones('DELETE', `/cupos/${CUPO}`)).toHaveLength(1));
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: 'Cierre por feriado' });
  });

  it('la capacidad no baja de lo ocupado; el cambio válido manda solo ese cupo', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      [`GET ${base}/cupos`]: lista(conReservas),
      [`PATCH ${base}/cupos/${conReservas.idCupo}`]: ejemplo('PATCH', '/admin/empresas/{id}/cupos/{idCupo}'),
    });
    abrirGestion('cupos');
    const capacidad = await screen.findByLabelText(/Capacidad/);
    fireEvent.change(capacidad, { target: { value: '1' } });
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('La capacidad es de 2 a 50.'));
    expect(screen.queryByRole('dialog', { name: 'Motivo del cambio' })).not.toBeInTheDocument();

    fireEvent.change(capacidad, { target: { value: '6' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(peticiones('PATCH', '/cupos/')).toHaveLength(1));
    expect(peticiones('PATCH', '/cupos/')[0].cuerpo).toMatchObject({ capacidad: 6, motivo: MOTIVO });
  });

  it('un cupo nuevo valida la hora y la capacidad (1 a 50) y avisa si la capacidad supera al personal', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      [`GET ${base}/cupos`]: lista(),
      [`POST ${base}/cupos`]: { ...(ejemplo('POST', '/admin/empresas/{id}/cupos') as Record<string, unknown>), advertencia: 'La capacidad (8) supera al personal asignable (3)' },
    });
    abrirGestion('cupos');
    fireEvent.click(await screen.findByRole('button', { name: /Nuevo cupo/ }));
    expect(guardarCambios()).toBeEnabled();
    fireEvent.change(screen.getByLabelText(/Capacidad/), { target: { value: '80' } });
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('La capacidad es de 1 a 50.'));
    fireEvent.change(screen.getByLabelText(/Capacidad/), { target: { value: '8' } });
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '07:00' } });
    fireEvent.click(guardarCambios());
    await waitFor(() => expect(avisos()).toContain('La hora de fin tiene que ser después de la de inicio.'));
    expect(escrituras()).toHaveLength(0);

    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '12:00' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(peticiones('POST', '/cupos')).toHaveLength(1));
    expect(peticiones('POST', '/cupos')[0].cuerpo).toMatchObject({ capacidad: 8, motivo: MOTIVO });
    await waitFor(() => expect(avisos()).toContain('La capacidad (8) supera al personal asignable (3)'));
  });

  it('un rango de más de 31 días no se pide y se explica', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({ [`GET ${base}/cupos`]: lista() });
    abrirGestion('cupos');
    const hasta = await screen.findByLabelText('Hasta');
    await waitFor(() => expect(peticiones('GET', '/cupos')).toHaveLength(1));
    fireEvent.change(hasta, { target: { value: '2027-06-30' } });
    expect(await screen.findByText('Elige un rango de fechas de 1 a 31 días.')).toBeInTheDocument();
    expect(peticiones('GET', '/cupos')).toHaveLength(1);
  });
});

/* ------------------------------ V14 · personal y P08 ------------------------------ */

describe('M08-V14 · Personal y alta (P08)', () => {
  const persona = (sobre: Record<string, unknown> = {}) => ({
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
    ...sobre,
  });
  const detalle = (sobre: Record<string, unknown> = {}) =>
    ejemplo('GET', '/admin/personal/{id}', { ...persona(), categorias: [CATEGORIA], horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }], verificaciones: [], ...sobre });
  const apiPersonal = (extra: Record<string, Respuesta> = {}) =>
    apiEmpresa({
      [`GET ${base}/personal`]: [persona()],
      [`GET /admin/personal/${ANA}`]: detalle(),
      'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
      ...extra,
    });

  it('guarda solo lo que cambió de la ficha con un motivo; el enlace lleva a la cuenta', async () => {
    sesionAdmin('operaciones');
    api = apiPersonal({ [`PATCH /admin/personal/${ANA}`]: detalle({ estadoDisponibilidad: 'vacaciones' }) });
    abrirGestion('personal');
    const disponibilidad = await screen.findByLabelText('Disponibilidad');
    expect(screen.getByRole('link', { name: 'Abrir la cuenta' })).toHaveAttribute('href', `/admin/usuarios/personal/${ANA}`);
    fireEvent.change(disponibilidad, { target: { value: 'vacaciones' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    await waitFor(() => expect(peticiones('PATCH', '/admin/personal')).toHaveLength(1));
    expect(peticiones('PATCH', '/admin/personal')[0].cuerpo).toEqual({ estadoDisponibilidad: 'vacaciones', motivo: MOTIVO });
  });

  it('una zona de otra empresa (409 staff_company_change) se explica en palabras simples y no sale de la pantalla', async () => {
    sesionAdmin('superadmin');
    api = apiPersonal({
      [`PATCH /admin/personal/${ANA}`]: new ErrorFalso(409, 'staff_company_change', 'La zona pertenece a otra empresa'),
      [`GET ${base}`]: ficha({ zonas: [{ idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional' }, { idZona: OTRA_ZONA, zona: 'Piantini', provincia: 'Distrito Nacional' }] }),
    });
    abrirGestion('personal');
    fireEvent.change(await screen.findByLabelText('Zona'), { target: { value: OTRA_ZONA } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo();
    expect(await screen.findByRole('alert')).toHaveTextContent(PERSONAL_OTRA_EMPRESA);
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ idZona: OTRA_ZONA, motivo: MOTIVO });
    expect(urlActual()).toBe(`/admin/empresas/${EMPRESA}/gestion/personal`);
  });

  it('P08: sin contraseña ni documentos; pide servicio, horario válido y motivo; avisa si el correo no salió', async () => {
    sesionAdmin('operaciones');
    api = apiPersonal({
      [`POST ${base}/personal`]: {
        ...(ejemplo('POST', '/admin/empresas/{id}/personal') as Record<string, unknown>),
        ...detalle({ idPersonal: uuid(172), nombres: 'Rosa', apellidos: 'Peña', correo: 'rosa@brillante.do' }),
        correoEnviado: false,
      },
    });
    abrirGestion('personal');
    fireEvent.click(await screen.findByRole('button', { name: /Dar de alta/ }));
    const cajon = await screen.findByRole('dialog', { name: 'Dar de alta personal' });
    expect(within(cajon).queryByLabelText(/Contraseña/)).not.toBeInTheDocument();
    expect(within(cajon).queryByLabelText(/Cédula/)).not.toBeInTheDocument();
    fireEvent.change(within(cajon).getByLabelText(/^Nombres/), { target: { value: 'Rosa' } });
    fireEvent.change(within(cajon).getByLabelText(/^Apellidos/), { target: { value: 'Peña' } });
    fireEvent.change(within(cajon).getByLabelText(/Correo para la app/), { target: { value: 'rosa@brillante.do' } });
    fireEvent.change(within(cajon).getByLabelText(/^Zona/), { target: { value: ZONA } });
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Alta pedida por la empresa' } });

    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear personal' }));
    await waitFor(() => expect(avisos()).toContain('Elige al menos un servicio.'));
    fireEvent.click(await within(cajon).findByRole('checkbox', { name: 'Limpieza general' }));
    fireEvent.change(within(cajon).getByLabelText('Fin'), { target: { value: '07:00' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear personal' }));
    await waitFor(() => expect(within(cajon).getByLabelText('Fin')).toHaveClass('err'));
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(cajon).getByLabelText('Fin'), { target: { value: '17:00' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Crear personal' }));
    await waitFor(() => expect(peticiones('POST', '/personal')).toHaveLength(1));
    expect(peticiones('POST', '/personal')[0].cuerpo).toEqual({
      nombres: 'Rosa',
      apellidos: 'Peña',
      correo: 'rosa@brillante.do',
      versionPolitica: '1.0',
      idZona: ZONA,
      categorias: [CATEGORIA],
      horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }],
      motivo: 'Alta pedida por la empresa',
    });
    await waitFor(() => expect(avisos()).toContain('Creamos a Rosa, pero el correo no salió. Pídele que use «Olvidé mi contraseña».'));
  });
});

/* ------------------------------ V15 · responsables ------------------------------ */

describe('M08-V15 · Responsables', () => {
  const responsable = { idResponsable: RESPONSABLE, nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', telefono: '809-555-0101', estado: 'activo', fechaInvitacion: '2026-11-01T10:00:00-04:00', fechaActivacion: '2026-11-02T10:00:00-04:00' };
  const apiResponsables = (extra: Record<string, Respuesta> = {}) =>
    apiEmpresa({ [`GET ${base}/responsables`]: [responsable], [`PATCH /admin/responsables/${RESPONSABLE}`]: ejemplo('PATCH', '/admin/responsables/{id}'), ...extra });

  it('editar manda solo lo que cambió; vaciar el teléfono lo borra (null); el correo no se edita aquí', async () => {
    sesionAdmin('operaciones');
    api = apiResponsables();
    abrirGestion('responsables');
    expect(await screen.findByLabelText(/^Correo/, { selector: `#gr-mail-${RESPONSABLE}` })).toHaveAttribute('readonly');
    fireEvent.change(screen.getByLabelText(/^Teléfono/, { selector: `#gr-tel-${RESPONSABLE}` }), { target: { value: '' } });
    fireEvent.click(guardarCambios());
    await confirmarMotivo('Ya no usa ese número');
    await waitFor(() => expect(peticiones('PATCH', '/admin/responsables')).toHaveLength(1));
    expect(peticiones('PATCH', '/admin/responsables')[0].cuerpo).toMatchObject({ telefono: null, motivo: 'Ya no usa ese número' });
  });

  it('invitar no pide contraseña, lleva versionPolitica y su propio motivo, y avisa si el correo no salió', async () => {
    sesionAdmin('superadmin');
    api = apiResponsables({
      [`POST ${base}/responsables`]: { ...(ejemplo('POST', '/admin/empresas/{id}/responsables') as Record<string, unknown>), idResponsable: uuid(173), nombres: 'Pedro', apellidos: 'Gómez', correo: 'pedro@brillante.do', correoEnviado: false },
    });
    abrirGestion('responsables');
    const invitar = (await screen.findByText('Invitar responsable')).closest('section') as HTMLElement;
    expect(within(invitar).queryByLabelText(/Contraseña/)).not.toBeInTheDocument();
    fireEvent.change(within(invitar).getByLabelText(/^Nombres/), { target: { value: 'Pedro' } });
    fireEvent.change(within(invitar).getByLabelText(/^Apellidos/), { target: { value: 'Gómez' } });
    fireEvent.change(within(invitar).getByLabelText(/^Correo/), { target: { value: 'sin-arroba' } });
    fireEvent.click(within(invitar).getByRole('button', { name: /Enviar invitación|Invitar/ }));
    await waitFor(() => expect(avisos()).toContain('Escribe nombres, apellidos y un correo válido.'));
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(invitar).getByLabelText(/^Correo/), { target: { value: 'pedro@brillante.do' } });
    fireEvent.click(within(invitar).getByRole('button', { name: /Enviar invitación|Invitar/ }));
    await confirmarMotivo('Nuevo encargado de la empresa');
    await waitFor(() => expect(peticiones('POST', '/responsables')).toHaveLength(1));
    expect(peticiones('POST', '/responsables')[0].cuerpo).toEqual({
      nombres: 'Pedro',
      apellidos: 'Gómez',
      correo: 'pedro@brillante.do',
      versionPolitica: '1.0',
      motivo: 'Nuevo encargado de la empresa',
    });
    await waitFor(() => expect(avisos()).toContain(AVISO_CORREO_RESPONSABLE));
    // La invitación no es un cambio pendiente de «Guardar cambios».
    expect(guardarCambios()).toBeDisabled();
  });
});

/* ------------------------------ La bitácora reconoce las acciones de empresas ------------------------------ */

describe('PW-68 · La auditoría nombra las acciones nuevas y filtra por entidad en el servidor', () => {
  it('crear_cupo se reconoce y el filtro «Entidad» viaja a la API', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', { accion: 'crear_cupo', entidad: 'cupo', idEntidad: CUPO }),
    });
    const router = createMemoryRouter([{ path: '/admin/auditoria', element: <AdminAuditPage /> }], { initialEntries: ['/admin/auditoria'] });
    render(<RouterProvider router={router} />);
    expect(await screen.findByText('Abrió un cupo')).toBeInTheDocument();
    expect(screen.getByText('crear_cupo')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Entidad'), { target: { value: 'cupo' } });
    await waitFor(() => expect(api!.ultima().consulta.entidad).toBe('cupo'));
  });
});
