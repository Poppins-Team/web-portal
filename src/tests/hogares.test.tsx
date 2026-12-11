/**
 * PW-57 a PW-60 (ORDEN-ALAN-WEB-5, Y3): hogares desde el backoffice. Alta y edición, direcciones, teléfonos y métodos
 * de pago, siempre con motivo. Rutas publicadas en el backend 1913594 (BACKEND-3 G3); todas las peticiones pasan por
 * `validarContrato`.
 */
import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

const HOGAR = uuid(120);
const NUEVO = uuid(121);
const S_NACO = uuid(122);
const D_CASA = uuid(123);
const D_VIEJA = uuid(124);
const D_NUEVA = uuid(125);
const T_UNO = uuid(126);
const T_NUEVO = uuid(127);
const M_VISA = uuid(128);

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
              <AdminUsersPage />
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const cuenta = (id: string, sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/cuentas/{rol}/{id}', {
    id,
    rol: 'hogar',
    nombres: 'Ana',
    apellidos: 'Pérez',
    correo: 'ana@correo.do',
    estado: 'activa',
    nivel: null,
    idEmpresa: null,
    empresa: null,
    telefono: '809-555-0101',
    totalReservas: 3,
    tickets: [],
    incidencias: [],
    ...sobre,
  });

interface DireccionFalsa {
  idDireccion: string;
  alias: string | null;
  calle: string;
  sector: string;
  ciudad: string;
  principal: boolean;
  latitud: null;
  longitud: null;
  idSector: string | null;
}

interface Estado {
  telefonos?: number;
}

/** Un hogar en memoria: lo que se escribe se ve en la siguiente lectura, como en el servidor. */
function apiHogar({ telefonos = 1 }: Estado = {}) {
  let datos = cuenta(HOGAR) as Record<string, unknown>;
  let direcciones: DireccionFalsa[] = [
    { idDireccion: D_CASA, alias: 'Casa', calle: 'Calle 1 #2', sector: 'Naco', ciudad: 'Santo Domingo', principal: true, latitud: null, longitud: null, idSector: S_NACO },
    { idDireccion: D_VIEJA, alias: null, calle: 'Av. Duarte 10', sector: 'Villa Consuelo', ciudad: 'Santo Domingo', principal: false, latitud: null, longitud: null, idSector: null },
  ];
  let fonos = Array.from({ length: telefonos }, (_, i) => ({
    idTelefono: i === 0 ? T_UNO : uuid(140 + i),
    numero: `809-555-01${String(i).padStart(2, '0')}`,
    tipo: 'movil',
    principal: i === 0,
  }));
  let metodos = [
    { idMetodoPago: M_VISA, tipo: 'tarjeta_credito', marca: 'Visa', ultimosDigitos: '4242', vencimiento: '12/28', predeterminado: true },
  ];

  const respuestas: Record<string, unknown> = {
    'GET /admin/cuentas': () => ejemploPagina('GET', '/admin/cuentas', { id: HOGAR, rol: 'hogar', nombres: 'Ana', apellidos: 'Pérez', estado: 'activa', nivel: null }),
    'GET /catalogo/sectores': { elementos: [{ idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' }] },
    [`GET /admin/cuentas/hogar/${HOGAR}`]: () => datos,
    [`PATCH /admin/cuentas/hogar/${HOGAR}`]: (p: PeticionRegistrada) => {
      const { motivo: _m, ...cambios } = p.cuerpo as Record<string, unknown>;
      void _m;
      datos = { ...datos, ...cambios };
      return datos;
    },
    [`GET /admin/cuentas/hogar/${HOGAR}/direcciones`]: () => ({ elementos: direcciones }),
    [`POST /admin/cuentas/hogar/${HOGAR}/direcciones`]: (p: PeticionRegistrada) => {
      const c = p.cuerpo as { calle: string; ciudad: string; alias?: string; principal?: boolean; idSector: string };
      const nueva = { idDireccion: D_NUEVA, alias: c.alias ?? null, calle: c.calle, sector: 'Naco', ciudad: c.ciudad, principal: c.principal ?? false, latitud: null, longitud: null, idSector: c.idSector };
      direcciones = [...direcciones, nueva];
      return nueva;
    },
    [`PATCH /admin/cuentas/hogar/${HOGAR}/direcciones/${D_VIEJA}`]: (p: PeticionRegistrada) => {
      const c = p.cuerpo as { idSector?: string };
      direcciones = direcciones.map((d) => (d.idDireccion === D_VIEJA && c.idSector ? { ...d, idSector: c.idSector, sector: 'Naco' } : d));
      return direcciones.find((d) => d.idDireccion === D_VIEJA);
    },
    [`DELETE /admin/cuentas/hogar/${HOGAR}/direcciones/${D_VIEJA}`]: () => {
      direcciones = direcciones.filter((d) => d.idDireccion !== D_VIEJA);
      return undefined;
    },
    [`GET /admin/cuentas/hogar/${HOGAR}/telefonos`]: () => ({ elementos: fonos }),
    [`POST /admin/cuentas/hogar/${HOGAR}/telefonos`]: (p: PeticionRegistrada) => {
      // Otro administrador pudo haber llenado el cupo mientras tanto: el servidor es quien decide.
      if (fonos.length >= 4) return new ErrorFalso(409, 'phone_limit', 'Un hogar guarda como máximo 5 teléfonos');
      const c = p.cuerpo as { numero: string; tipo: string; principal?: boolean };
      const nuevo = { idTelefono: T_NUEVO, numero: c.numero, tipo: c.tipo, principal: c.principal ?? false };
      fonos = [...fonos, nuevo];
      return nuevo;
    },
    [`PATCH /admin/cuentas/hogar/${HOGAR}/telefonos/${T_NUEVO}`]: (p: PeticionRegistrada) => {
      const { motivo: _m, ...cambios } = p.cuerpo as Record<string, unknown>;
      void _m;
      fonos = fonos.map((t) => (t.idTelefono === T_NUEVO ? { ...t, ...cambios } : cambios.principal ? { ...t, principal: false } : t));
      return fonos.find((t) => t.idTelefono === T_NUEVO);
    },
    [`DELETE /admin/cuentas/hogar/${HOGAR}/telefonos/${T_UNO}`]: () => {
      fonos = fonos.filter((t) => t.idTelefono !== T_UNO);
      return undefined;
    },
    [`GET /admin/cuentas/hogar/${HOGAR}/metodos-pago`]: () => ({ elementos: metodos }),
    [`DELETE /admin/cuentas/hogar/${HOGAR}/metodos-pago/${M_VISA}`]: () => {
      metodos = [];
      return undefined;
    },
  };
  return respuestas;
}

const peticiones = (metodo: string, parte = '') => api!.peticiones.filter((p) => p.metodo === metodo && p.ruta.includes(parte));
const seccion = (nombre: string) => screen.getByRole('region', { name: nombre });

/** Abre la acción, escribe el motivo y confirma. */
function confirmarAccion(contenedor: HTMLElement, etiqueta: string, motivo: string) {
  fireEvent.click(within(contenedor).getByRole('button', { name: etiqueta }));
  // El panel lateral también es un diálogo y contiene al de confirmación: se usa el más interno.
  const dialogo = screen.getAllByRole('dialog').filter((d) => within(d).queryByLabelText('Motivo')).pop()!;
  fireEvent.change(within(dialogo).getByLabelText('Motivo'), { target: { value: motivo } });
  fireEvent.click(within(dialogo).getByRole('button', { name: etiqueta }));
  return dialogo;
}

describe('PW-57 · Hogares: alta y edición con motivo', () => {
  it('alta: valida antes de enviar, el 409 queda junto al correo y con correoEnviado: false muestra el aviso', async () => {
    sesionAdmin('operaciones');
    let intento = 0;
    api = instalarApiFalsa({
      ...apiHogar(),
      'POST /admin/cuentas/hogar': () =>
        ++intento === 1
          ? new ErrorFalso(409, 'account_not_created', 'No se pudo crear la cuenta con esos datos')
          : { ...cuenta(NUEVO, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@correo.do', telefono: null }), correoEnviado: false },
      [`GET /admin/cuentas/hogar/${NUEVO}`]: cuenta(NUEVO, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@correo.do', telefono: null }),
      [`GET /admin/cuentas/hogar/${NUEVO}/direcciones`]: { elementos: [] },
      [`GET /admin/cuentas/hogar/${NUEVO}/telefonos`]: { elementos: [] },
      [`GET /admin/cuentas/hogar/${NUEVO}/metodos-pago`]: { elementos: [] },
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: '+ Nuevo hogar' }));
    const form = screen.getByRole('form', { name: 'Nuevo hogar' });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear hogar' }));
    expect(within(form).getByLabelText('Nombres')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Motivo')).toHaveAttribute('aria-invalid', 'true');
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.change(within(form).getByLabelText('Nombres'), { target: { value: ' Luis ' } });
    fireEvent.change(within(form).getByLabelText('Apellidos'), { target: { value: 'Gómez' } });
    fireEvent.change(within(form).getByLabelText('Correo'), { target: { value: 'luis@correo.do' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Lo pidió por teléfono' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear hogar' }));
    await waitFor(() => expect(within(form).getByLabelText('Correo')).toHaveAccessibleDescription(/No se pudo crear la cuenta con esos datos/));
    // Sin teléfono no viaja el campo; versionPolitica va siempre.
    expect(peticiones('POST')[0].cuerpo).toEqual({
      nombres: 'Luis',
      apellidos: 'Gómez',
      correo: 'luis@correo.do',
      versionPolitica: '1.0',
      motivo: 'Lo pidió por teléfono',
    });

    fireEvent.click(within(form).getByRole('button', { name: 'Crear hogar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(AVISO_CORREO_NO_ENVIADO);
    expect(AVISO_CORREO_NO_ENVIADO).toBe('La cuenta se creó, pero el correo no salió. Pídele que use «Olvidé mi contraseña»');
    expect(screen.getByTestId('url')).toHaveTextContent(`id=hogar.${NUEVO}`);
  });

  it('alta con correoEnviado: true no muestra el aviso; el teléfono opcional viaja si se escribe', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      ...apiHogar(),
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', {}, 0),
      'POST /admin/cuentas/hogar': { ...cuenta(HOGAR), correoEnviado: true },
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: '+ Nuevo hogar' }));
    const form = screen.getByRole('form', { name: 'Nuevo hogar' });
    fireEvent.change(within(form).getByLabelText('Nombres'), { target: { value: 'Ana' } });
    fireEvent.change(within(form).getByLabelText('Apellidos'), { target: { value: 'Pérez' } });
    fireEvent.change(within(form).getByLabelText('Correo'), { target: { value: 'ana@correo.do' } });
    fireEvent.change(within(form).getByLabelText('Teléfono (opcional)'), { target: { value: '809-555-0101' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Alta pedida en la oficina' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Crear hogar' }));
    expect(await screen.findByRole('button', { name: 'Editar datos del hogar' })).toBeInTheDocument();
    expect(peticiones('POST')[0].cuerpo).toMatchObject({ telefono: '809-555-0101' });
    expect(screen.queryByText(AVISO_CORREO_NO_ENVIADO)).not.toBeInTheDocument();
  });

  it('editar: solo viajan los campos que cambiaron; vaciar el teléfono lo borra (null)', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar datos del hogar' }));
    const form = screen.getByRole('form', { name: 'Editar Ana Pérez' });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('No hay cambios que guardar.');

    fireEvent.change(within(form).getByLabelText('Nombres'), { target: { value: 'Ana María' } });
    fireEvent.change(within(form).getByLabelText('Teléfono principal'), { target: { value: '' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Corrige el nombre y quita el teléfono' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.queryByRole('form', { name: 'Editar Ana Pérez' })).not.toBeInTheDocument());
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ nombres: 'Ana María', telefono: null, motivo: 'Corrige el nombre y quita el teléfono' });
    expect(await screen.findByText('Teléfono: —')).toBeInTheDocument();
  });

  it('soporte ve el hogar sin botones; finanzas (sin view_accounts) no ve las secciones ni las pide', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    expect(await within(await screen.findByRole('region', { name: 'Direcciones' })).findByText(/Calle 1 #2/)).toBeInTheDocument();
    await within(seccion('Métodos de pago')).findByText(/4242/);
    await within(seccion('Teléfonos')).findByText(/809-555-0100/);
    expect(screen.queryByRole('button', { name: '+ Nuevo hogar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar datos del hogar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agregar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Borrar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('finanzas');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    await screen.findByText('Reservas: 3');
    expect(screen.queryByRole('region', { name: 'Direcciones' })).not.toBeInTheDocument();
    expect(api.peticiones.some((p) => /direcciones|telefonos|metodos-pago/.test(p.ruta))).toBe(false);
  });
});

describe('PW-58 · Direcciones del hogar: SelectorSector, idSector y borrado físico', () => {
  it('agregar pide un sector de la lista y envía idSector; editar una dirección escrita a mano le pone sector', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const direcciones = await screen.findByRole('region', { name: 'Direcciones' });
    const vieja = await within(direcciones).findByRole('listitem', { name: /Av\. Duarte 10/ });
    expect(vieja).toHaveTextContent('Sin sector del catálogo');

    fireEvent.click(within(direcciones).getByRole('button', { name: '+ Agregar dirección' }));
    const form = within(direcciones).getByRole('form', { name: 'Nueva dirección' });
    expect(within(form).queryByRole('textbox', { name: 'Sector' })).not.toBeInTheDocument();
    fireEvent.change(within(form).getByLabelText('Calle y número'), { target: { value: 'Calle 5 #8' } });
    fireEvent.change(within(form).getByLabelText('Ciudad'), { target: { value: 'Santo Domingo' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Se mudó a otra casa' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Agregar dirección' }));
    expect(within(form).getByLabelText('Sector')).toHaveAttribute('aria-invalid', 'true');
    expect(within(form).getByLabelText('Sector')).toHaveAccessibleDescription(/Obligatorio\./);
    expect(peticiones('POST')).toHaveLength(0);

    fireEvent.click(await within(form).findByRole('button', { name: 'Naco · Distrito Nacional' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Agregar dirección' }));
    expect(await within(direcciones).findByRole('listitem', { name: /Calle 5 #8/ })).toBeInTheDocument();
    expect(peticiones('POST')[0].cuerpo).toEqual({
      calle: 'Calle 5 #8',
      idSector: S_NACO,
      ciudad: 'Santo Domingo',
      principal: false,
      motivo: 'Se mudó a otra casa',
    });

    fireEvent.click(within(within(direcciones).getByRole('listitem', { name: /Av\. Duarte 10/ })).getByRole('button', { name: 'Editar' }));
    const editar = within(direcciones).getByRole('form', { name: 'Editar Av. Duarte 10' });
    fireEvent.click(await within(editar).findByRole('button', { name: 'Naco · Distrito Nacional' }));
    fireEvent.change(within(editar).getByLabelText('Motivo'), { target: { value: 'Le pone el sector del catálogo' } });
    fireEvent.click(within(editar).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(within(direcciones).queryByText('Sin sector del catálogo: edítala para escogerlo.')).not.toBeInTheDocument());
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ idSector: S_NACO, motivo: 'Le pone el sector del catálogo' });
  });

  it('borrar avisa que es para siempre, lleva el motivo en el DELETE y la dirección desaparece', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const direcciones = await screen.findByRole('region', { name: 'Direcciones' });
    const vieja = await within(direcciones).findByRole('listitem', { name: /Av\. Duarte 10/ });
    fireEvent.click(within(vieja).getByRole('button', { name: 'Borrar' }));
    expect(within(screen.getByRole('dialog', { name: /Borrar Av\. Duarte 10/ })).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent(
      'se borra para siempre'
    );
    fireEvent.click(within(screen.getByRole('dialog', { name: /Borrar Av\. Duarte 10/ })).getByRole('button', { name: 'Cancelar' }));
    confirmarAccion(vieja, 'Borrar', 'Ya no vive ahí');
    await waitFor(() => expect(within(direcciones).queryByRole('listitem', { name: /Av\. Duarte 10/ })).not.toBeInTheDocument());
    expect(peticiones('DELETE')[0]).toMatchObject({ ruta: `/admin/cuentas/hogar/${HOGAR}/direcciones/${D_VIEJA}`, cuerpo: { motivo: 'Ya no vive ahí' } });
  });
});

describe('PW-59 · Teléfonos del hogar: máximo 5 y 409 phone_limit', () => {
  it('agregar, hacer principal y borrar, cada uno con motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const telefonos = await screen.findByRole('region', { name: 'Teléfonos' });
    expect(await within(telefonos).findByText('Teléfonos (1 de 5)')).toBeInTheDocument();

    fireEvent.click(within(telefonos).getByRole('button', { name: '+ Agregar teléfono' }));
    const form = within(telefonos).getByRole('form', { name: 'Nuevo teléfono' });
    fireEvent.change(within(form).getByLabelText('Número'), { target: { value: '829-555-0199' } });
    fireEvent.change(within(form).getByLabelText('Tipo'), { target: { value: 'casa' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Número de la casa' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Agregar teléfono' }));
    const nuevo = await within(telefonos).findByRole('listitem', { name: '829-555-0199 · Casa' });
    expect(peticiones('POST')[0].cuerpo).toEqual({ numero: '829-555-0199', tipo: 'casa', principal: false, motivo: 'Número de la casa' });
    expect(within(telefonos).getByText('Teléfonos (2 de 5)')).toBeInTheDocument();

    confirmarAccion(nuevo, 'Hacer principal', 'Es el que contesta');
    await waitFor(() => expect(within(within(telefonos).getByRole('listitem', { name: '829-555-0199 · Casa' })).getByText('Principal')).toBeInTheDocument());
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ principal: true, motivo: 'Es el que contesta' });

    const viejo = within(telefonos).getByRole('listitem', { name: '809-555-0100 · Móvil' });
    confirmarAccion(viejo, 'Borrar', 'Ya no lo usa');
    await waitFor(() => expect(within(telefonos).queryByRole('listitem', { name: '809-555-0100 · Móvil' })).not.toBeInTheDocument());
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: 'Ya no lo usa' });
  });

  it('el 409 phone_limit se muestra junto al número; con 5 teléfonos no se ofrece agregar', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar({ telefonos: 4 }));
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const telefonos = await screen.findByRole('region', { name: 'Teléfonos' });
    await within(telefonos).findByText('Teléfonos (4 de 5)');
    fireEvent.click(within(telefonos).getByRole('button', { name: '+ Agregar teléfono' }));
    const form = within(telefonos).getByRole('form', { name: 'Nuevo teléfono' });
    fireEvent.change(within(form).getByLabelText('Número'), { target: { value: '829-555-0199' } });
    fireEvent.change(within(form).getByLabelText('Motivo'), { target: { value: 'Otro número' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Agregar teléfono' }));
    await waitFor(() => expect(within(form).getByLabelText('Número')).toHaveAccessibleDescription('El hogar ya tiene 5 teléfonos. Borra uno antes de agregar otro.'));
    cleanup();
    api.restaurar();

    api = instalarApiFalsa(apiHogar({ telefonos: 5 }));
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const llenos = await screen.findByRole('region', { name: 'Teléfonos' });
    expect(await within(llenos).findByText('Llegó al máximo de 5.')).toBeInTheDocument();
    expect(within(llenos).queryByRole('button', { name: '+ Agregar teléfono' })).not.toBeInTheDocument();
  });
});

describe('PW-60 · Métodos de pago del hogar: enmascarados, sin agregar, borrar con motivo', () => {
  it('lista lo que manda el servidor, no ofrece agregar y borra con motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    const metodos = await screen.findByRole('region', { name: 'Métodos de pago' });
    const visa = await within(metodos).findByRole('listitem', { name: 'Tarjeta de crédito · Visa · •••• 4242 · vence 12/28' });
    expect(visa).toHaveTextContent('Predeterminado');
    expect(within(metodos).queryByRole('button', { name: /Agregar/ })).not.toBeInTheDocument();
    expect(within(metodos).queryByRole('form')).not.toBeInTheDocument();

    const dialogo = confirmarAccion(visa, 'Borrar', 'Tarjeta reportada como robada');
    expect(within(dialogo).getByRole('list', { name: 'Qué va a pasar' })).toHaveTextContent('agregarlo otra vez desde la app');
    expect(await within(metodos).findByText('Este hogar no tiene métodos de pago guardados.')).toBeInTheDocument();
    expect(peticiones('DELETE')[0]).toMatchObject({ ruta: `/admin/cuentas/hogar/${HOGAR}/metodos-pago/${M_VISA}`, cuerpo: { motivo: 'Tarjeta reportada como robada' } });
  });
});
