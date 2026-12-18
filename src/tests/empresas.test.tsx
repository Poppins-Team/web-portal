/**
 * PW-61 a PW-68 (ORDEN-ALAN-WEB-5, Y4): empresas y responsables desde el backoffice. Alta asistida, datos de la
 * empresa (solo lo que cambió), logo y documentos (multipart con el motivo como campo de texto), zonas, servicios,
 * cupos y responsables, siempre con motivo, con las pantallas del portal. Rutas publicadas en el backend caf1bdf
 * (BACKEND-3 G4); todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import { ZONA_CON_PERSONAL } from '@/features/company-profile/ZonasEmpresa';
import { AVISO_PRECIO_RESERVAS } from '@/repositories';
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
const base = `/admin/empresas/${EMPRESA}`;
const MOTIVO = 'Lo pidió la empresa por correo';

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

function MostrarUrl() {
  const { search } = useLocation();
  return <output data-testid="url">{search}</output>;
}

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <AdminCompaniesPage />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const ficha = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/empresas/{id}', {
    idEmpresa: EMPRESA,
    razonSocial: 'Limpieza Brillante SRL',
    nombreComercial: 'Limpieza Brillante',
    rnc: '101234567',
    estado: 'certificada',
    correoEmpresarial: 'contacto@brillante.do',
    telefono: '809-555-0100',
    direccionFiscal: 'Av. Abraham Lincoln 100',
    descripcion: null,
    tasaComision: null,
    zonas: [],
    responsables: [],
    verificaciones: [],
    // Adenda de G7 (backend 1c02c0c): la ficha trae banco, cuenta enmascarada y logo.
    banco: 'Banco Popular',
    numeroCuentaEnmascarado: '•••• 5678',
    logoUrl: null,
    ...sobre,
  });

const perfil = (sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/empresa/perfil', {
    idEmpresa: EMPRESA,
    razonSocial: 'Limpieza Brillante SRL',
    nombreComercial: 'Limpieza Brillante',
    rnc: '101234567',
    correoEmpresarial: 'contacto@brillante.do',
    telefonoContacto: '809-555-0100',
    direccionFiscal: 'Av. Abraham Lincoln 100',
    descripcion: null,
    logoUrl: null,
    banco: 'Banco Popular',
    numeroCuentaEnmascarado: '•••• 1234',
    estado: 'certificada',
    ...sobre,
  });

const sinMotivo = (cuerpo: unknown) => {
  const copia = { ...(cuerpo as Record<string, unknown>) };
  delete copia.motivo;
  return copia;
};

/** Lo que pide la ficha de una empresa en el backoffice, más lo que cada prueba agregue. */
function apiEmpresa(extra: Record<string, Respuesta> = {}, sobreFicha: Record<string, unknown> = {}) {
  return instalarApiFalsa({
    'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante', estado: 'certificada' }),
    [`GET ${base}`]: ficha(sobreFicha),
    'GET /catalogo/sectores': { elementos: [{ idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' }] },
    'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', {}, 0),
    ...extra,
  });
}

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));

/** Abre la ficha y la pestaña de gestión pedida. */
async function abrirPestana(nombre: string) {
  abrir(`/admin/empresas?id=${EMPRESA}`);
  const gestion = await screen.findByRole('region', { name: 'Gestión de la empresa' });
  fireEvent.click(within(gestion).getByRole('tab', { name: nombre }));
  return within(gestion).getByRole('tabpanel');
}

/** Diálogo del motivo de las acciones de un clic: escribe el motivo y confirma. */
async function confirmarConMotivo(titulo: string, motivo = MOTIVO) {
  const dialogo = await screen.findByRole('dialog', { name: titulo });
  expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toBeInTheDocument();
  fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(dialogo).getByRole('button', { name: titulo }));
}

/** Llena la alta asistida con datos válidos (sin enviar). */
async function llenarAlta(form: HTMLElement) {
  const campo = (etiqueta: string | RegExp, valor: string) => fireEvent.change(within(form).getByLabelText(etiqueta), { target: { value: valor } });
  campo('Razón social', 'Brillo Total SRL');
  campo('Nombre comercial', 'Brillo Total');
  campo('RNC', '131234567');
  campo('Correo empresarial', 'contacto@brillototal.do');
  campo('Teléfono', '809-555-0200');
  campo('Dirección fiscal', 'Calle El Conde 5');
  fireEvent.click(await within(form).findByRole('button', { name: 'Naco · Distrito Nacional' }));
  campo('Nombres', 'Laura');
  campo('Apellidos', 'Martínez');
  campo('Correo', 'laura@brillototal.do');
  campo(/Motivo/, 'Alta pedida en la oficina');
}

const empresaCreada = (correoEnviado: boolean) => ({
  empresa: perfil({ idEmpresa: NUEVA, nombreComercial: 'Brillo Total', estado: 'pendiente' }),
  idResponsable: RESPONSABLE,
  correoEnviado,
});

describe('PW-61 · Alta asistida de una empresa', () => {
  it('valida antes de enviar, arma el responsable anidado con idSectores y, con correoEnviado: false, muestra el aviso', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      'POST /admin/empresas': empresaCreada(false),
      [`GET /admin/empresas/${NUEVA}`]: ficha({ idEmpresa: NUEVA, nombreComercial: 'Brillo Total', estado: 'pendiente' }),
    });
    abrir('/admin/empresas');
    fireEvent.click(await screen.findByRole('button', { name: '+ Nueva empresa' }));
    const form = screen.getByRole('form', { name: 'Nueva empresa' });

    fireEvent.click(within(form).getByRole('button', { name: 'Crear empresa' }));
    expect(within(form).getByLabelText('RNC')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Sectores que cubre')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText(/Motivo/)).toHaveAttribute('aria-invalid', 'true');
    expect(peticiones('POST')).toHaveLength(0);

    await llenarAlta(form);
    fireEvent.change(within(form).getByLabelText('RNC'), { target: { value: '13-123' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear empresa' }));
    expect(within(form).getByLabelText('RNC')).toHaveAccessibleDescription(/Revisa el formato/);
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText('RNC'), { target: { value: '131234567' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear empresa' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(AVISO_CORREO_NO_ENVIADO);
    // Sin descripción ni teléfono del responsable no viajan; la versión de la política va fija.
    expect(peticiones('POST')[0].cuerpo).toEqual({
      razonSocial: 'Brillo Total SRL',
      nombreComercial: 'Brillo Total',
      rnc: '131234567',
      correoEmpresarial: 'contacto@brillototal.do',
      telefonoContacto: '809-555-0200',
      direccionFiscal: 'Calle El Conde 5',
      idSectores: [S_NACO],
      responsable: { nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillototal.do', versionPolitica: '1.0' },
      motivo: 'Alta pedida en la oficina',
    });
    expect(screen.getByTestId('url')).toHaveTextContent(`id=${NUEVA}`);
  });

  it('con correoEnviado: true no hay aviso; el 409 duplicate_company sale junto al RNC y al correo empresarial', async () => {
    sesionAdmin('superadmin');
    let intento = 0;
    api = apiEmpresa({
      'POST /admin/empresas': () =>
        ++intento === 1 ? new ErrorFalso(409, 'duplicate_company', 'Ya existe una empresa registrada con ese RNC o correo empresarial') : empresaCreada(true),
      [`GET /admin/empresas/${NUEVA}`]: ficha({ idEmpresa: NUEVA, nombreComercial: 'Brillo Total', estado: 'pendiente' }),
    });
    abrir('/admin/empresas');
    fireEvent.click(await screen.findByRole('button', { name: '+ Nueva empresa' }));
    const form = screen.getByRole('form', { name: 'Nueva empresa' });
    await llenarAlta(form);
    fireEvent.click(within(form).getByRole('button', { name: 'Crear empresa' }));
    await waitFor(() => expect(within(form).getByLabelText('RNC')).toHaveAccessibleDescription(/Ya hay una empresa registrada con ese RNC o correo/));
    expect(within(form).getByLabelText('Correo empresarial')).toHaveAccessibleDescription(/Ya hay una empresa registrada/);
    expect(within(form).getByLabelText('Nombre comercial')).not.toHaveAttribute('aria-invalid');

    fireEvent.click(within(form).getByRole('button', { name: 'Crear empresa' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(`id=${NUEVA}`));
    expect(screen.queryByText(AVISO_CORREO_NO_ENVIADO)).not.toBeInTheDocument();
  });
});

describe('PW-62 · Datos de la empresa: el mismo formulario del portal, solo lo que cambió', () => {
  it('edita datos legales con motivo y envía solo los campos tocados; el 409 duplicate_company queda en RNC y correo', async () => {
    sesionAdmin('operaciones');
    let intento = 0;
    api = apiEmpresa({
      [`GET ${base}/zonas`]: [],
      [`PATCH ${base}`]: (p: PeticionRegistrada) =>
        ++intento === 1
          ? new ErrorFalso(409, 'duplicate_company', 'Ya existe una empresa registrada con ese RNC o correo empresarial')
          : perfil({ ...sinMotivo(p.cuerpo) }),
    });
    const panel = await abrirPestana('Datos, logo y zonas');
    const form = await within(panel).findByRole('form', { name: 'Perfil de la empresa' });
    // En el backoffice los datos legales se editan; la ficha trae el banco y la cuenta enmascarada (adenda de G7).
    expect(within(form).getByLabelText('Razón social')).toHaveValue('Limpieza Brillante SRL');
    expect(within(form).getByLabelText('Banco')).toHaveValue('Banco Popular');
    expect(within(form).getByText('•••• 5678')).toBeInTheDocument();

    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    expect(await within(form).findByRole('alert')).toHaveTextContent('No hay cambios que guardar.');

    fireEvent.change(within(form).getByLabelText('RNC'), { target: { value: '131234567' } });
    fireEvent.change(within(form).getByLabelText('Nombre comercial'), { target: { value: 'Brillante Plus' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    expect(within(form).getByLabelText(/Motivo/)).toHaveAttribute('aria-invalid', 'true');
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText(/Motivo/), { target: { value: 'Corrige el RNC según la DGII' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(within(form).getByLabelText('RNC')).toHaveAccessibleDescription(/Ya hay otra empresa con ese RNC o correo/));
    expect(within(form).getByLabelText('Correo empresarial')).toHaveAccessibleDescription(/Ya hay otra empresa/);
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ rnc: '131234567', nombreComercial: 'Brillante Plus', motivo: 'Corrige el RNC según la DGII' });

    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    // El perfil que devuelve el PATCH sí trae la cuenta enmascarada.
    expect(await within(panel).findByText('•••• 1234')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(2);
  });
});

describe('PW-63 · Logo y documentos a nombre de la empresa (multipart con motivo)', () => {
  it('el logo y los tres documentos llevan el motivo como campo de texto; cancelar el motivo no envía nada', async () => {
    sesionAdmin('operaciones');
    const verificacion = ejemplo('POST', '/admin/empresas/{id}/verificacion/documentos', { estado: 'pendiente' });
    api = apiEmpresa(
      {
        [`GET ${base}/zonas`]: [],
        [`PUT ${base}/logo`]: perfil({ logoUrl: 'https://cdn.poppins.do/logo.png', estado: 'pendiente' }),
        [`POST ${base}/verificacion/documentos`]: verificacion,
      },
      { estado: 'pendiente', verificaciones: [] }
    );
    const panel = await abrirPestana('Datos, logo y zonas');
    const logo = await within(panel).findByLabelText('Archivo del logo');
    const png = new File(['png'], 'logo.png', { type: 'image/png' });

    fireEvent.change(logo, { target: { files: [png] } });
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Cambiar el logo' })).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Cambiar el logo' })).not.toBeInTheDocument());
    expect(peticiones('PUT')).toHaveLength(0);

    fireEvent.change(logo, { target: { files: [png] } });
    await confirmarConMotivo('Cambiar el logo');
    await waitFor(() => expect(peticiones('PUT')).toHaveLength(1));
    expect(peticiones('PUT')[0].formData?.get('motivo')).toBe(MOTIVO);
    expect(peticiones('PUT')[0].formData?.get('logo')).toBeInstanceOf(File);

    // Empresa pendiente: la sección de verificación deja subir los tres documentos.
    const seccion = within(panel).getByRole('region', { name: 'Verificación' });
    const pdf = (n: string) => new File(['%PDF'], n, { type: 'application/pdf' });
    fireEvent.change(within(seccion).getByLabelText('Certificado RNC'), { target: { files: [pdf('rnc.pdf')] } });
    fireEvent.change(within(seccion).getByLabelText('Póliza de seguro'), { target: { files: [pdf('poliza.pdf')] } });
    fireEvent.change(within(seccion).getByLabelText('Documento del representante legal'), { target: { files: [pdf('rep.pdf')] } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Reenviar documentos' }));
    await confirmarConMotivo('Subir documentos a nombre de la empresa');
    await waitFor(() => expect(peticiones('POST', '/verificacion/documentos')).toHaveLength(1));
    const envio = peticiones('POST', '/verificacion/documentos')[0].formData!;
    expect(envio.get('motivo')).toBe(MOTIVO);
    expect(['rnc', 'poliza', 'representante_legal'].every((k) => envio.get(k) instanceof File)).toBe(true);
  });
});

describe('PW-64 · Zonas, servicios y adicionales con motivo', () => {
  it('borrar una zona con personal explica el 409 zone_has_staff con palabras simples', async () => {
    sesionAdmin('operaciones');
    api = apiEmpresa({
      [`GET ${base}/zonas`]: [{ idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional', personal: 2, idSector: S_NACO }],
      [`DELETE ${base}/zonas/${ZONA}`]: new ErrorFalso(409, 'zone_has_staff', 'La zona tiene personal asignado: muévalo a otra zona antes de borrarla'),
    });
    const panel = await abrirPestana('Datos, logo y zonas');
    const zonas = await within(panel).findByRole('region', { name: 'Zonas de cobertura' });
    fireEvent.click(within(await within(zonas).findByTestId('zona')).getByRole('button', { name: 'Borrar' }));
    await confirmarConMotivo('Borrar zona');
    expect(await within(zonas).findByRole('alert')).toHaveTextContent(ZONA_CON_PERSONAL);
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: MOTIVO });
    expect(within(zonas).getByText('Naco')).toBeInTheDocument();
  });

  it('editar un servicio avisa que el precio nuevo no toca las reservas y envía el motivo', async () => {
    sesionAdmin('operaciones');
    const servicio = { idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true };
    api = apiEmpresa({
      'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
      [`GET ${base}/servicios`]: [servicio],
      'GET /catalogo/servicios-adicionales': { elementos: [] },
      [`GET ${base}/servicios-adicionales`]: [],
      [`PUT ${base}/servicios/${CATEGORIA}`]: (p: PeticionRegistrada) => ({ ...servicio, ...sinMotivo(p.cuerpo) }),
    });
    const panel = await abrirPestana('Servicios y adicionales');
    expect(within(panel).queryByRole('button', { name: 'Solicitar una categoría' })).not.toBeInTheDocument();
    fireEvent.click(await within(panel).findByRole('button', { name: 'Editar' }));
    // El cajón del portal no tiene nombre accesible: se ubica por su título.
    const cajon = (await screen.findByText('Editar: Limpieza general')).closest<HTMLElement>('[role="dialog"]')!;
    expect(within(cajon).getByRole('note')).toHaveTextContent(AVISO_PRECIO_RESERVAS);
    fireEvent.change(within(cajon).getByLabelText('Precio base (RD$, sin ITBIS)'), { target: { value: '2000' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar' }));
    expect(within(cajon).getByLabelText(/Motivo/)).toHaveAttribute('aria-invalid', 'true');
    expect(peticiones('PUT')).toHaveLength(0);
    fireEvent.change(within(cajon).getByLabelText(/Motivo/), { target: { value: 'Precio acordado con la empresa' } });
    fireEvent.click(within(cajon).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(peticiones('PUT')).toHaveLength(1));
    expect(peticiones('PUT')[0].cuerpo).toMatchObject({ precioCentavos: 200000, motivo: 'Precio acordado con la empresa' });
  });
});

describe('PW-65 · Cupos: advertencia de capacidad y los 409', () => {
  it('crea con advertencia (no bloquea) y explica duplicate_slot, slot_in_past y slot_has_bookings', async () => {
    sesionAdmin('operaciones');
    const cupo = { idCupo: CUPO, inicio: '2027-01-15T09:00:00-04:00', fin: '2027-01-15T12:00:00-04:00', capacidad: 2, ocupados: 1, libres: 1, reservas: 1 };
    let altas = 0;
    api = apiEmpresa({
      [`GET ${base}/cupos`]: { elementos: [cupo], pagina: 1, limite: 20, total: 1, desde: '2026-12-11T00:00:00-04:00', hasta: '2027-01-10T23:59:00-04:00' },
      [`POST ${base}/cupos`]: () => {
        altas += 1;
        if (altas === 1) return new ErrorFalso(409, 'duplicate_slot', 'Ya hay un cupo en esa franja');
        if (altas === 2) return new ErrorFalso(400, 'slot_in_past', 'El cupo debe empezar en el futuro');
        return { ...cupo, idCupo: uuid(157), capacidad: 8, ocupados: 0, libres: 8, reservas: 0, advertencia: 'La capacidad (8) supera al personal asignable (3)' };
      },
      [`PATCH ${base}/cupos/${CUPO}`]: new ErrorFalso(409, 'slot_has_bookings', 'El cupo tiene reservas'),
      [`DELETE ${base}/cupos/${CUPO}`]: new ErrorFalso(409, 'slot_has_bookings', 'El cupo tiene reservas'),
    });
    const panel = await abrirPestana('Cupos');
    expect(await within(panel).findByTestId('cupo')).toHaveTextContent('09:00 – 12:00');

    fireEvent.click(within(panel).getByRole('button', { name: '+ Abrir cupo' }));
    const alta = within(panel).getByRole('form', { name: 'Abrir cupo' });
    fireEvent.change(within(alta).getByLabelText(/Capacidad/), { target: { value: '8' } });
    fireEvent.change(within(alta).getByLabelText(/Motivo/), { target: { value: 'Temporada alta' } });
    fireEvent.click(within(alta).getByRole('button', { name: 'Crear cupo' }));
    expect(await within(alta).findByRole('alert')).toHaveTextContent('Ya hay un cupo en esa franja. Cambia la hora');
    fireEvent.click(within(alta).getByRole('button', { name: 'Crear cupo' }));
    await waitFor(() => expect(within(alta).getByRole('alert')).toHaveTextContent('Esa fecha y hora ya pasaron'));
    fireEvent.click(within(alta).getByRole('button', { name: 'Crear cupo' }));
    expect(await within(alta).findByRole('status')).toHaveTextContent('La capacidad (8) supera al personal asignable (3)');
    expect(within(alta).queryByRole('button', { name: 'Crear cupo' })).not.toBeInTheDocument();
    expect(peticiones('POST', '/cupos').map((p) => (p.cuerpo as { motivo: string; capacidad: number }).motivo)).toEqual([
      'Temporada alta',
      'Temporada alta',
      'Temporada alta',
    ]);
    fireEvent.click(within(alta).getByRole('button', { name: 'Cerrar' }));

    fireEvent.click(within(panel).getByRole('button', { name: /Editar cupo del 2027-01-15 a las 09:00/ }));
    const edicion = within(panel).getByRole('form', { name: 'Editar cupo' });
    fireEvent.change(within(edicion).getByLabelText('Inicio'), { target: { value: '10:00' } });
    fireEvent.change(within(edicion).getByLabelText(/Motivo/), { target: { value: 'Cambio de horario' } });
    fireEvent.click(within(edicion).getByRole('button', { name: 'Guardar cambios' }));
    expect(await within(edicion).findByRole('alert')).toHaveTextContent('Este cupo ya tiene reservas: no se puede borrar ni cambiar de horario');
    fireEvent.click(within(edicion).getByRole('button', { name: 'Eliminar' }));
    await waitFor(() => expect(peticiones('DELETE')).toHaveLength(1));
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: 'Cambio de horario' });
    expect(within(edicion).getByRole('alert')).toHaveTextContent('Este cupo ya tiene reservas');
  });
});

describe('PW-66 · Responsables: invitar sin contraseña y editar con PATCH /admin/responsables/{id}', () => {
  it('la invitación no pide contraseña, lleva versionPolitica y motivo, y avisa si el correo no salió', async () => {
    sesionAdmin('operaciones');
    const responsable = { idResponsable: RESPONSABLE, nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', telefono: '809-555-0101', estado: 'activo', fechaInvitacion: '2026-11-01T10:00:00-04:00', fechaActivacion: '2026-11-02T10:00:00-04:00' };
    api = apiEmpresa({
      [`GET ${base}/responsables`]: [responsable],
      [`POST ${base}/responsables`]: { ...responsable, idResponsable: uuid(158), nombres: 'Pedro', apellidos: 'Gómez', correo: 'pedro@brillante.do', telefono: null, estado: 'invitado', fechaActivacion: null, correoEnviado: false },
      [`PATCH /admin/responsables/${RESPONSABLE}`]: ejemplo('PATCH', '/admin/responsables/{id}'),
    });
    const panel = await abrirPestana('Responsables');
    expect(await within(panel).findByTestId('responsable')).toHaveTextContent('Laura Martínez');
    // Suspender, reactivar y borrar siguen en Usuarios.
    expect(within(panel).getByRole('link', { name: 'Cuenta' })).toHaveAttribute('href', `/admin/usuarios?id=responsable.${RESPONSABLE}`);

    const invitar = within(panel).getByRole('region', { name: 'Invitar responsable' });
    expect(within(invitar).queryByLabelText('Contraseña inicial')).not.toBeInTheDocument();
    fireEvent.change(within(invitar).getByLabelText('Nombres'), { target: { value: 'Pedro' } });
    fireEvent.change(within(invitar).getByLabelText('Apellidos'), { target: { value: 'Gómez' } });
    fireEvent.change(within(invitar).getByLabelText('Correo'), { target: { value: 'pedro@brillante.do' } });
    fireEvent.click(within(invitar).getByRole('checkbox'));
    fireEvent.change(within(invitar).getByLabelText(/Motivo/), { target: { value: 'Nuevo encargado de la empresa' } });
    fireEvent.click(within(invitar).getByRole('button', { name: 'Invitar' }));
    expect(await within(panel).findByRole('alert')).toHaveTextContent(AVISO_CORREO_NO_ENVIADO);
    expect(peticiones('POST', '/responsables')[0].cuerpo).toEqual({
      nombres: 'Pedro',
      apellidos: 'Gómez',
      correo: 'pedro@brillante.do',
      versionPolitica: '1.0',
      motivo: 'Nuevo encargado de la empresa',
    });

    fireEvent.click(within(panel).getByRole('button', { name: 'Editar: Laura Martínez' }));
    const form = within(panel).getByRole('form', { name: 'Editar a Laura Martínez' });
    fireEvent.change(within(form).getByLabelText('Teléfono (opcional)'), { target: { value: '' } });
    fireEvent.change(within(form).getByLabelText(/Motivo/), { target: { value: 'Ya no usa ese número' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(peticiones('PATCH', '/admin/responsables')).toHaveLength(1));
    // Solo lo que cambió: vaciar el teléfono lo borra (null).
    expect(peticiones('PATCH', '/admin/responsables')[0].cuerpo).toEqual({ telefono: null, motivo: 'Ya no usa ese número' });
  });
});

describe('PW-67 · Soporte ve la empresa sin botones (view_companies sin manage_companies)', () => {
  it('no hay alta, ni guardar, ni logo, ni zonas nuevas, ni cupos nuevos, ni invitaciones, ni ediciones', async () => {
    sesionAdmin('soporte');
    const responsable = { idResponsable: RESPONSABLE, nombres: 'Laura', apellidos: 'Martínez', correo: 'laura@brillante.do', telefono: null, estado: 'activo', fechaInvitacion: '2026-11-01T10:00:00-04:00', fechaActivacion: null };
    api = apiEmpresa({
      [`GET ${base}/zonas`]: [{ idZona: ZONA, zona: 'Naco', provincia: 'Distrito Nacional', personal: 0, idSector: S_NACO }],
      [`GET ${base}/cupos`]: { elementos: [], pagina: 1, limite: 20, total: 0, desde: '2026-12-11T00:00:00-04:00', hasta: '2027-01-10T23:59:00-04:00' },
      [`GET ${base}/responsables`]: [responsable],
      'GET /catalogo/categorias': { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', descripcion: null, codigo: 'limpieza_general' }] },
      [`GET ${base}/servicios`]: [{ idCategoria: CATEGORIA, nombre: 'Limpieza general', precioCentavos: 180000, duracionMinutos: 180, precioReferencialCentavos: null, duracionReferencialMinutos: null, descripcion: null, activo: true }],
      'GET /catalogo/servicios-adicionales': { elementos: [] },
      [`GET ${base}/servicios-adicionales`]: [],
    });
    const panel = await abrirPestana('Datos, logo y zonas');
    expect(screen.queryByRole('button', { name: '+ Nueva empresa' })).not.toBeInTheDocument();
    const form = await within(panel).findByRole('form', { name: 'Perfil de la empresa' });
    expect(within(form).getByText('Limpieza Brillante SRL')).toBeInTheDocument();
    expect(within(form).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(form).queryByRole('button')).not.toBeInTheDocument();
    expect(within(panel).queryByLabelText('Archivo del logo')).not.toBeInTheDocument();
    const zonas = within(panel).getByRole('region', { name: 'Zonas de cobertura' });
    expect(await within(zonas).findByText('Naco')).toBeInTheDocument();
    expect(within(zonas).queryByRole('button')).not.toBeInTheDocument();

    const gestion = screen.getByRole('region', { name: 'Gestión de la empresa' });
    fireEvent.click(within(gestion).getByRole('tab', { name: 'Servicios y adicionales' }));
    expect(await within(gestion).findByText('Limpieza general')).toBeInTheDocument();
    expect(within(gestion).queryByRole('button', { name: /Editar|Ofrecer|Dejar de ofrecer/ })).not.toBeInTheDocument();

    fireEvent.click(within(gestion).getByRole('tab', { name: 'Cupos' }));
    expect(await within(gestion).findByText('No hay cupos en estos días.')).toBeInTheDocument();
    expect(within(gestion).queryByRole('button', { name: '+ Abrir cupo' })).not.toBeInTheDocument();

    fireEvent.click(within(gestion).getByRole('tab', { name: 'Responsables' }));
    expect(await within(gestion).findByTestId('responsable')).toHaveTextContent('Laura Martínez');
    expect(within(gestion).queryByRole('region', { name: 'Invitar responsable' })).not.toBeInTheDocument();
    expect(within(gestion).queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(['POST', 'PUT', 'PATCH', 'DELETE'].flatMap((m) => peticiones(m))).toHaveLength(0);
  });
});

describe('PW-68 · Bitácora: las acciones de G4 se reconocen', () => {
  it('el historial nombra editar_datos_legales_empresa y lo resalta', async () => {
    sesionAdmin('superadmin');
    api = apiEmpresa({
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', {
        accion: 'editar_datos_legales_empresa',
        entidad: 'empresa',
        idEntidad: EMPRESA,
        motivo: 'Corrige el RNC según la DGII',
      }),
    });
    abrir(`/admin/empresas?id=${EMPRESA}`);
    expect(await screen.findByText('Cambió datos legales (razón social o RNC)')).toBeInTheDocument();
    expect(screen.getByText('Dato legal')).toBeInTheDocument();
    expect(screen.getByText(/Motivo: Corrige el RNC según la DGII/)).toBeInTheDocument();
  });

  it('la auditoría nombra las acciones nuevas y filtra por las entidades nuevas en el servidor', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', { accion: 'crear_cupo', entidad: 'cupo', idEntidad: CUPO }),
    });
    render(
      <MemoryRouter initialEntries={['/admin/auditoria']}>
        <AdminAuditPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Abrió un cupo')).toBeInTheDocument();
    expect(screen.getByText('crear_cupo')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Entidad'), { target: { value: 'cupo' } });
    await waitFor(() => expect(api!.ultima().consulta.entidad).toBe('cupo'));
  });
});
