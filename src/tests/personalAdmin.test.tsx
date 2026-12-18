/**
 * PW-69 a PW-72 (ORDEN-ALAN-WEB-5, Y5): personal desde el backoffice con las pantallas del portal de la empresa.
 * Alta sin contraseña ni documentos (le llega un correo), ficha con datos, zona, categorías, horario, disponibilidad,
 * foto y documentos, siempre con motivo. Rutas publicadas en el backend c5afc12 (BACKEND-3 G5); todas las peticiones
 * pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import { PERSONAL_OTRA_EMPRESA } from '@/features/staff/conflictos';
import { instalarApiFalsa, ErrorFalso, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const EMPRESA = uuid(170);
const ZONA = uuid(171);
const OTRA_ZONA = uuid(172);
const CATEGORIA = uuid(173);
const ANA = uuid(174);
const NUEVA = uuid(175);
const base = `/admin/empresas/${EMPRESA}`;
const MOTIVO = 'Lo pidió la empresa por correo';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

const persona = (sobre: Record<string, unknown> = {}) => ({
  idPersonal: ANA,
  nombres: 'Ana',
  apellidos: 'Gómez',
  correo: 'ana@brillante.do',
  fotoUrl: null,
  zona: { idZona: ZONA, nombre: 'Naco' },
  estadoCuenta: 'activa',
  estadoVerificacion: 'pendiente',
  estadoDisponibilidad: 'disponible',
  asignable: false,
  fechaCreacion: '2026-12-01T10:00:00-04:00',
  ...sobre,
});

const detalle = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/personal/{id}', {
    ...persona(),
    categorias: [CATEGORIA],
    horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }],
    verificaciones: [],
    ...sobre,
  });

/** Lo que pide la pestaña Personal de una empresa en el backoffice, más lo que cada prueba agregue. */
function apiPersonal(extra: Record<string, Respuesta> = {}) {
  return instalarApiFalsa({
    'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante', estado: 'certificada' }),
    [`GET ${base}`]: ejemplo('GET', '/admin/empresas/{id}', {
      idEmpresa: EMPRESA,
      razonSocial: 'Limpieza Brillante SRL',
      nombreComercial: 'Limpieza Brillante',
      estado: 'certificada',
      zonas: [],
      responsables: [],
      verificaciones: [],
    }),
    'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', {}, 0),
    [`GET ${base}/personal`]: [persona()],
    [`GET ${base}/zonas`]: [
      { idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional', personal: 1, idSector: uuid(176) },
      { idZona: OTRA_ZONA, zona: 'Piantini', provincia: 'Distrito Nacional', personal: 0, idSector: uuid(177) },
    ],
    'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
    [`GET ${base}/servicios`]: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true }],
    [`GET /admin/personal/${ANA}`]: detalle(),
    ...extra,
  });
}

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

/** Abre la ficha de la empresa y la pestaña Personal. */
async function abrirPersonal() {
  render(
    <MemoryRouter initialEntries={[`/admin/empresas?id=${EMPRESA}`]}>
      <Routes>
        <Route path="*" element={<AdminCompaniesPage />} />
      </Routes>
    </MemoryRouter>
  );
  const gestion = await screen.findByRole('region', { name: 'Gestión de la empresa' });
  fireEvent.click(within(gestion).getByRole('tab', { name: 'Personal' }));
  const panel = within(gestion).getByRole('tabpanel', { name: 'Personal' });
  expect(await within(panel).findByText('Ana Gómez')).toBeInTheDocument();
  return panel;
}

/** Abre la ficha de Ana (panel lateral). */
async function abrirFicha(panel: HTMLElement) {
  fireEvent.click(within(panel).getByRole('button', { name: 'Ver ficha' }));
  const datos = await screen.findByRole('region', { name: 'Datos de trabajo' });
  return datos.closest('[role="dialog"]') as HTMLElement;
}

/** Diálogo del motivo de las acciones de un clic: escribe el motivo y confirma. */
async function confirmarConMotivo(titulo: string, motivo = MOTIVO) {
  const dialogo = await screen.findByRole('dialog', { name: titulo });
  expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toBeInTheDocument();
  fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(dialogo).getByRole('button', { name: titulo }));
}

describe('PW-69 · Alta de trabajadora desde el backoffice con el mismo formulario de la empresa', () => {
  it('sin contraseña ni documentos; lleva versionPolitica, zona, categorías, horario y motivo; avisa si el correo no salió', async () => {
    sesionAdmin('operaciones');
    api = apiPersonal({
      [`POST ${base}/personal`]: ejemplo('POST', '/admin/empresas/{id}/personal', {
        ...persona({ idPersonal: NUEVA, nombres: 'Rosa', apellidos: 'Peña', correo: 'rosa@brillante.do' }),
        categorias: [CATEGORIA],
        horarios: [{ dia: 1, horaInicio: '08:00', horaFin: '17:00' }],
        verificaciones: [],
        correoEnviado: false,
      }),
    });
    const panel = await abrirPersonal();
    fireEvent.click(within(panel).getByRole('button', { name: '+ Nueva trabajadora' }));
    const cajon = (await screen.findByText('Nueva trabajadora', { selector: 'h2, h3, [id]' })).closest('[role="dialog"]') as HTMLElement;
    // El formulario es el del portal, sin los campos que el backoffice no envía.
    expect(within(cajon).queryByLabelText('Contraseña inicial (app móvil)')).not.toBeInTheDocument();
    expect(within(cajon).queryByLabelText(/Cédula de identidad/)).not.toBeInTheDocument();
    expect(within(cajon).queryByLabelText(/Antecedentes penales/)).not.toBeInTheDocument();

    fireEvent.change(within(cajon).getByLabelText('Nombres'), { target: { value: 'Rosa' } });
    fireEvent.change(within(cajon).getByLabelText('Apellidos'), { target: { value: 'Peña' } });
    fireEvent.change(within(cajon).getByLabelText('Correo electrónico'), { target: { value: 'rosa@brillante.do' } });
    const zona = within(cajon).getByLabelText('Zona habitual');
    await within(zona).findByRole('option', { name: /Naco/ });
    fireEvent.change(zona, { target: { value: ZONA } });
    fireEvent.click(within(cajon).getByRole('checkbox', { name: 'Limpieza general' }));
    fireEvent.click(within(cajon).getByRole('button', { name: '+ Agregar horario' }));
    fireEvent.click(within(cajon).getByRole('checkbox', { name: /política de privacidad/ }));

    // Sin motivo no se envía nada.
    fireEvent.click(within(cajon).getByRole('button', { name: 'Registrar personal' }));
    expect(await within(cajon).findByText('Escribe el motivo: queda en la bitácora.')).toBeInTheDocument();
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Alta pedida por la empresa' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Registrar personal' }));
    expect(await within(panel).findByText(AVISO_CORREO_NO_ENVIADO)).toBeInTheDocument();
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
  });
});

describe('PW-70 · Ficha del personal en el backoffice: datos, zona, disponibilidad, foto y documentos con motivo', () => {
  it('guarda solo lo que cambió con motivo; la foto y los documentos llevan el motivo como campo de texto', async () => {
    sesionAdmin('operaciones');
    api = apiPersonal({
      [`PATCH /admin/personal/${ANA}`]: detalle({ estadoDisponibilidad: 'vacaciones' }),
      [`PUT /admin/personal/${ANA}/foto`]: detalle({ fotoUrl: 'https://cdn.poppins.do/ana.jpg' }),
      [`POST /admin/personal/${ANA}/documentos`]: detalle({
        verificaciones: [{ idVerificacion: uuid(178), estado: 'pendiente', observaciones: null, fechaEnvio: '2026-12-11T10:00:00-04:00', fechaDecision: null, documentos: ['cedula', 'antecedentes_penales'] }],
      }),
    });
    const panel = await abrirPersonal();
    // Las acciones de la cuenta siguen en Cuentas, no en esta pestaña.
    expect(within(panel).queryByRole('button', { name: 'Suspender' })).not.toBeInTheDocument();
    const ficha = await abrirFicha(panel);
    expect(within(ficha).queryByRole('region', { name: 'Acceso a la app' })).not.toBeInTheDocument();
    expect(within(ficha).queryByRole('region', { name: 'Cuenta' })).not.toBeInTheDocument();
    expect(within(ficha).getByRole('link', { name: 'Abrir la cuenta' })).toHaveAttribute('href', `/admin/usuarios?id=personal.${ANA}`);

    fireEvent.change(within(ficha).getByLabelText('Disponibilidad'), { target: { value: 'vacaciones' } });
    fireEvent.click(within(ficha).getByRole('button', { name: 'Guardar datos' }));
    await confirmarConMotivo('Guardar datos del personal');
    await waitFor(() => expect(peticiones('PATCH', '/admin/personal')).toHaveLength(1));
    expect(peticiones('PATCH', '/admin/personal')[0].cuerpo).toEqual({ estadoDisponibilidad: 'vacaciones', motivo: MOTIVO });

    fireEvent.change(within(ficha).getByLabelText('Archivo de la foto'), { target: { files: [new File(['jpg'], 'ana.jpg', { type: 'image/jpeg' })] } });
    await confirmarConMotivo('Cambiar la foto');
    await waitFor(() => expect(peticiones('PUT', '/foto')).toHaveLength(1));
    expect(peticiones('PUT', '/foto')[0].formData?.get('motivo')).toBe(MOTIVO);

    // Sin envíos todavía: el backoffice sube los documentos por primera vez.
    const documentos = within(ficha).getByRole('form', { name: 'Subir documentos del personal' });
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    fireEvent.change(within(documentos).getByLabelText('Cédula de identidad'), { target: { files: [pdf('cedula.pdf')] } });
    fireEvent.change(within(documentos).getByLabelText('Antecedentes penales'), { target: { files: [pdf('antecedentes.pdf')] } });
    fireEvent.click(within(documentos).getByRole('button', { name: 'Subir documentos' }));
    await confirmarConMotivo('Subir documentos');
    await waitFor(() => expect(peticiones('POST', '/documentos')).toHaveLength(1));
    const envio = peticiones('POST', '/documentos')[0];
    expect(envio.ruta).toBe(`/admin/personal/${ANA}/documentos`);
    expect(envio.formData?.get('motivo')).toBe(MOTIVO);
    expect(envio.formData?.get('cedula')).toBeInstanceOf(File);
  });

  it('cerrar el diálogo del motivo no envía nada', async () => {
    sesionAdmin('operaciones');
    api = apiPersonal();
    const ficha = await abrirFicha(await abrirPersonal());
    fireEvent.change(within(ficha).getByLabelText('Disponibilidad'), { target: { value: 'vacaciones' } });
    fireEvent.click(within(ficha).getByRole('button', { name: 'Guardar datos' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Guardar datos del personal' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Guardar datos del personal' })).not.toBeInTheDocument());
    expect(peticiones('PATCH')).toHaveLength(0);
    expect(within(ficha).queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('PW-71 · Una trabajadora no cambia de empresa (409 staff_company_change)', () => {
  it('explica que hay que darla de baja en una y de alta en la otra', async () => {
    sesionAdmin('superadmin');
    api = apiPersonal({
      [`PATCH /admin/personal/${ANA}`]: new ErrorFalso(409, 'staff_company_change', 'La zona pertenece a otra empresa'),
    });
    const ficha = await abrirFicha(await abrirPersonal());
    const zona = within(ficha).getByLabelText('Zona');
    await within(zona).findByRole('option', { name: /Piantini/ });
    fireEvent.change(zona, { target: { value: OTRA_ZONA } });
    fireEvent.click(within(ficha).getByRole('button', { name: 'Guardar datos' }));
    await confirmarConMotivo('Guardar datos del personal');
    expect(await within(ficha).findByRole('alert')).toHaveTextContent(PERSONAL_OTRA_EMPRESA);
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ idZona: OTRA_ZONA, motivo: MOTIVO });
  });
});

describe('PW-72 · Soporte ve el personal sin botones (view_accounts sin manage_staff); finanzas no lo ve', () => {
  it('no hay alta, ni guardar, ni foto, ni documentos', async () => {
    sesionAdmin('soporte');
    api = apiPersonal();
    const panel = await abrirPersonal();
    expect(within(panel).queryByRole('button', { name: '+ Nueva trabajadora' })).not.toBeInTheDocument();
    const ficha = await abrirFicha(panel);
    expect(within(ficha).getByLabelText('Disponibilidad')).toBeDisabled();
    expect(within(ficha).queryByRole('button', { name: 'Guardar datos' })).not.toBeInTheDocument();
    expect(within(ficha).queryByRole('button', { name: /foto/ })).not.toBeInTheDocument();
    expect(within(ficha).queryByRole('form', { name: /documentos/ })).not.toBeInTheDocument();
    expect(['POST', 'PUT', 'PATCH', 'DELETE'].flatMap((m) => peticiones(m))).toHaveLength(0);
  });

  it('finanzas no ve la pestaña Personal (G8: leer el personal pide view_accounts)', async () => {
    sesionAdmin('finanzas');
    api = apiPersonal();
    render(
      <MemoryRouter initialEntries={[`/admin/empresas?id=${EMPRESA}`]}>
        <Routes>
          <Route path="*" element={<AdminCompaniesPage />} />
        </Routes>
      </MemoryRouter>
    );
    const gestion = await screen.findByRole('region', { name: 'Gestión de la empresa' });
    expect(within(gestion).getByRole('tab', { name: 'Cupos' })).toBeInTheDocument();
    expect(within(gestion).queryByRole('tab', { name: 'Personal' })).not.toBeInTheDocument();
    expect(peticiones('GET', '/personal')).toHaveLength(0);
  });
});
