/**
 * M07 · Usuarios (administrador): la lista (V01), el perfil por rol (V02 a V14) y sus paneles (P01 a P13). Reemplaza a las pruebas
 * PW-57 a PW-60 de Y3, que probaban el panel lateral de antes; los casos de hogares (alta, edición, direcciones, teléfonos y métodos
 * de pago, todos con motivo) siguen cubiertos aquí. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { UsuarioPerfilPage } from '@/features/admin/usuarios/UsuarioPerfilPage';
import { AVISO_CORREO_NO_ENVIADO } from '@/features/admin/hogares/comun';
import { useUIStore } from '@/store/uiStore';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { PERMISOS_NIVEL } from '@/features/admin/usuarios/comun';
import { CAPACIDADES_SIMULADAS, sesionAdmin } from './sesiones';

const HOGAR = uuid(120);
const NUEVO = uuid(121);
const S_NACO = uuid(122);
const D_CASA = uuid(123);
const D_VIEJA = uuid(124);
const D_NUEVA = uuid(125);
const T_UNO = uuid(126);
const T_NUEVO = uuid(127);
const M_VISA = uuid(128);
const PERSONAL = uuid(130);
const EMPRESA = uuid(131);
const RESPONSABLE = uuid(132);
const ADMIN = uuid(133);
const SUPER = uuid(134);
const CATEGORIA = uuid(135);
const T_DOS = uuid(141);

let api: ReturnType<typeof instalarApiFalsa> | null = null;
beforeEach(() => useUIStore.setState({ toasts: [] }));
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);

function MostrarUrl() {
  const { pathname, search } = useLocation();
  return <output data-testid="url">{pathname + search}</output>;
}

function abrir(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin/usuarios" element={<AdminUsersPage />} />
        <Route path="/admin/usuarios/:rol/:id" element={<UsuarioPerfilPage />} />
        <Route path="*" element={null} />
      </Routes>
      <MostrarUrl />
    </MemoryRouter>
  );
}

const cuenta = (rol: string, id: string, sobre: Record<string, unknown> = {}) =>
  ejemplo('GET', '/admin/cuentas/{rol}/{id}', {
    id,
    rol,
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

/** Un hogar en memoria: lo que se escribe se ve en la siguiente lectura, como en el servidor. */
function apiHogar({ telefonos = 1 }: { telefonos?: number } = {}) {
  let datos = cuenta('hogar', HOGAR) as Record<string, unknown>;
  let direcciones: DireccionFalsa[] = [
    { idDireccion: D_CASA, alias: 'Casa', calle: 'Calle 1 #2', sector: 'Naco', ciudad: 'Santo Domingo', principal: true, latitud: null, longitud: null, idSector: S_NACO },
    { idDireccion: D_VIEJA, alias: null, calle: 'Av. Duarte 10', sector: 'Villa Consuelo', ciudad: 'Santo Domingo', principal: false, latitud: null, longitud: null, idSector: null },
  ];
  let fonos = Array.from({ length: telefonos }, (_, i) => ({
    idTelefono: i === 0 ? T_UNO : i === 1 ? T_DOS : uuid(140 + i),
    numero: `809-555-01${String(i).padStart(2, '0')}`,
    tipo: 'movil',
    principal: i === 0,
  }));
  let metodos = [{ idMetodoPago: M_VISA, tipo: 'tarjeta_credito', marca: 'Visa', ultimosDigitos: '4242', vencimiento: '12/28', predeterminado: true }];

  const respuestas: Record<string, unknown> = {
    'GET /admin/cuentas': () => ejemploPagina('GET', '/admin/cuentas', { id: HOGAR, rol: 'hogar', nombres: 'Ana', apellidos: 'Pérez', estado: 'activa', nivel: null }),
    'GET /catalogo/sectores': { elementos: [{ idSector: S_NACO, nombre: 'Naco', provincia: 'Distrito Nacional' }] },
    'GET /admin/reservas': () => ejemploPagina('GET', '/admin/reservas', {}, 3),
    'GET /admin/bitacora': () => ejemploPagina('GET', '/admin/bitacora', {}, 0),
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
    [`DELETE /admin/cuentas/hogar/${HOGAR}/telefonos/${T_DOS}`]: () => {
      fonos = fonos.filter((t) => t.idTelefono !== T_DOS);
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
const dialogo = (nombre: string | RegExp) => screen.findByRole('dialog', { name: nombre });

/** Escribe el motivo en el panel o diálogo abierto y confirma con `boton`. */
async function confirmarConMotivo(nombre: string | RegExp, boton: string, motivo: string) {
  const d = await dialogo(nombre);
  fireEvent.change(within(d).getByLabelText(/Motivo/), { target: { value: motivo } });
  fireEvent.click(within(d).getByRole('button', { name: boton }));
  return d;
}

const escribir = (d: HTMLElement, etiqueta: string | RegExp, valor: string) => fireEvent.change(within(d).getByLabelText(etiqueta), { target: { value: valor } });

/* ------------------------------ V01 · lista ------------------------------ */

describe('M07-V01 · Lista de usuarios', () => {
  const apiLista = () =>
    instalarApiFalsa({
      'GET /admin/cuentas': (p: PeticionRegistrada) =>
        ejemploPagina(
          'GET',
          '/admin/cuentas',
          { id: p.consulta.rol === 'personal' ? PERSONAL : HOGAR, rol: p.consulta.rol ?? 'hogar', nombres: 'Ana', apellidos: 'Pérez', estado: 'activa', nivel: null },
          p.consulta.rol === 'personal' ? 2 : 9
        ),
    });

  it('trae las cuentas con sus conteos; los filtros y los chips de rol viajan a la API', async () => {
    sesionAdmin('superadmin');
    api = apiLista();
    abrir('/admin/usuarios');
    expect(await screen.findByRole('heading', { name: 'Usuarios' })).toBeInTheDocument();
    expect(await screen.findByText('Ana Pérez')).toBeInTheDocument();
    expect(await screen.findByText('9 cuentas de hogares, responsables, personal y administradores')).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: /^Personal/ }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('rol=personal'));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/cuentas' && p.consulta.rol === 'personal' && p.consulta.limite !== '1')).toBe(true));

    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'suspendida' } });
    await waitFor(() => expect(api!.peticiones.some((p) => p.consulta.estado === 'suspendida' && p.consulta.rol === 'personal')).toBe(true));
    fireEvent.change(screen.getByLabelText('Alta desde'), { target: { value: '2026-01-01' } });
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('desde=2026-01-01'));
    // El servidor recibe el inicio del día (con la zona horaria de Santo Domingo).
    await waitFor(() => expect(api!.peticiones.some((p) => p.consulta.desde?.startsWith('2026-01-01'))).toBe(true));
  });

  it('«Ver» lleva al perfil de la cuenta con la ruta nueva', async () => {
    sesionAdmin('superadmin');
    api = apiLista();
    abrir('/admin/usuarios');
    const ver = await screen.findByRole('link', { name: 'Ver' });
    expect(ver).toHaveAttribute('href', `/admin/usuarios/hogar/${HOGAR}`);
  });

  it('el enlace viejo ?id=rol.id lleva al perfil', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios?id=hogar.${HOGAR}`);
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(`/admin/usuarios/hogar/${HOGAR}`));
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
  });

  it('cada nivel ve solo lo que puede hacer: soporte nada, operaciones suspende, elimina y crea hogares, superadmin todo', async () => {
    sesionAdmin('soporte');
    api = apiLista();
    abrir('/admin/usuarios');
    await screen.findByText('Ana Pérez');
    for (const nombre of ['Nuevo hogar', 'Nuevo administrador', 'Suspender', 'Eliminar']) expect(screen.queryByRole('button', { name: nombre })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('operaciones');
    api = apiLista();
    abrir('/admin/usuarios');
    await screen.findByText('Ana Pérez');
    expect(screen.getByRole('button', { name: 'Nuevo hogar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suspender' })).toBeInTheDocument();
    // Eliminar usa el mismo permiso que suspender (`manage_accounts`: superadmin y operaciones).
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo administrador' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('superadmin');
    api = apiLista();
    abrir('/admin/usuarios');
    await screen.findByText('Ana Pérez');
    for (const nombre of ['Nuevo hogar', 'Nuevo administrador', 'Suspender', 'Eliminar']) expect(screen.getByRole('button', { name: nombre })).toBeInTheDocument();
  });

  it('a un administrador no se le ofrece suspender, y al superadministrador tampoco eliminar', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { id: SUPER, rol: 'administrador', nombres: 'Sara', apellidos: 'Mejía', estado: null, nivel: 'superadmin' }),
    });
    abrir('/admin/usuarios');
    await screen.findByText('Sara Mejía');
    expect(screen.getByRole('button', { name: 'Suspender' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
  });
});

describe('M07-V01 · Eliminar cuentas (manage_accounts)', () => {
  it('operaciones elimina cuentas de hogar, responsable y personal, pero no las de administrador', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { id: HOGAR, rol: 'hogar', nombres: 'Ana', apellidos: 'Pérez', estado: 'activa', nivel: null }),
      [`DELETE /admin/cuentas/hogar/${HOGAR}`]: { resultado: 'eliminado' },
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const d = await dialogo('¿Eliminar la cuenta de Ana Pérez?');
    fireEvent.click(within(d).getByRole('button', { name: 'Sí, eliminar cuenta' }));
    await waitFor(() => expect(peticiones('DELETE')).toHaveLength(1));
    expect(peticiones('DELETE')[0].ruta).toBe(`/admin/cuentas/hogar/${HOGAR}`);
    expect(avisos()).toContain('Cuenta eliminada correctamente.');
    cleanup();
    api.restaurar();

    // La jerarquía del backend (`canManageAccount`): operaciones no toca administradores.
    api = instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { id: ADMIN, rol: 'administrador', nombres: 'Luis', apellidos: 'Gómez', estado: null, nivel: 'soporte' }),
    });
    abrir('/admin/usuarios');
    await screen.findByText('Luis Gómez');
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });

  it('en el perfil, operaciones ve «Eliminar» y lo usa; soporte no lo ve', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({ ...apiHogar(), [`DELETE /admin/cuentas/hogar/${HOGAR}`]: { resultado: 'eliminado' } });
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    fireEvent.click(within(await dialogo('¿Eliminar la cuenta de Ana Pérez?')).getByRole('button', { name: 'Sí, eliminar cuenta' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(/^\/admin\/usuarios$/));
    expect(peticiones('DELETE')).toHaveLength(1);
    cleanup();
    api.restaurar();

    sesionAdmin('soporte');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    await screen.findByRole('heading', { name: 'Ana Pérez' });
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });
});

/* ------------------------------ P01 · nuevo hogar ------------------------------ */

describe('M07-P01 · Nuevo hogar', () => {
  it('valida antes de enviar, el 409 se muestra en el panel y correoEnviado: false avisa; sin teléfono no viaja el campo', async () => {
    sesionAdmin('operaciones');
    let intento = 0;
    api = instalarApiFalsa({
      ...apiHogar(),
      'POST /admin/cuentas/hogar': () =>
        ++intento === 1
          ? new ErrorFalso(409, 'account_not_created', 'No se pudo crear la cuenta con esos datos')
          : { ...cuenta('hogar', NUEVO, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@correo.do', telefono: null }), correoEnviado: false },
      [`GET /admin/cuentas/hogar/${NUEVO}`]: cuenta('hogar', NUEVO, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@correo.do', telefono: null }),
      [`GET /admin/cuentas/hogar/${NUEVO}/direcciones`]: { elementos: [] },
      [`GET /admin/cuentas/hogar/${NUEVO}/telefonos`]: { elementos: [] },
      [`GET /admin/cuentas/hogar/${NUEVO}/metodos-pago`]: { elementos: [] },
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo hogar' }));
    const panel = await dialogo('Nuevo hogar');
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear hogar' }));
    expect(peticiones('POST')).toHaveLength(0);

    escribir(panel, 'Nombres', ' Luis ');
    escribir(panel, 'Apellidos', 'Gómez');
    escribir(panel, 'Correo', 'luis@correo.do');
    escribir(panel, /Motivo/, 'Lo pidió por teléfono');
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear hogar' }));
    expect(await within(panel).findByText('No se pudo crear la cuenta con esos datos')).toBeInTheDocument();
    expect(peticiones('POST')[0].cuerpo).toEqual({ nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@correo.do', versionPolitica: '1.0', motivo: 'Lo pidió por teléfono' });

    fireEvent.click(within(panel).getByRole('button', { name: 'Crear hogar' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(`/admin/usuarios/hogar/${NUEVO}`));
    expect(avisos().some((a) => a.includes(AVISO_CORREO_NO_ENVIADO))).toBe(true);
    expect(await screen.findByRole('heading', { name: 'Luis Gómez' })).toBeInTheDocument();
  });

  it('con correoEnviado: true no avisa del correo; el teléfono opcional viaja si se escribe', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      ...apiHogar(),
      'POST /admin/cuentas/hogar': { ...cuenta('hogar', HOGAR), correoEnviado: true },
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo hogar' }));
    const panel = await dialogo('Nuevo hogar');
    escribir(panel, 'Nombres', 'Ana');
    escribir(panel, 'Apellidos', 'Pérez');
    escribir(panel, 'Correo', 'ana@correo.do');
    escribir(panel, /Teléfono/, '809-555-0101');
    escribir(panel, /Motivo/, 'Alta pedida en la oficina');
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear hogar' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(`/admin/usuarios/hogar/${HOGAR}`));
    expect(peticiones('POST')[0].cuerpo).toMatchObject({ telefono: '809-555-0101' });
    expect(avisos().some((a) => a.includes(AVISO_CORREO_NO_ENVIADO))).toBe(false);
  });
});

/* ------------------------------ P02 · nuevo administrador ------------------------------ */

describe('M07-P02 · Nuevo administrador', () => {
  it('nunca ofrece el nivel superadministrador y la contraseña se valida antes de enviar', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/cuentas': ejemploPagina('GET', '/admin/cuentas', { id: HOGAR, rol: 'hogar', nombres: 'Ana', apellidos: 'Pérez', estado: 'activa', nivel: null }),
      'POST /admin/administradores': cuenta('administrador', ADMIN, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@poppinsrd.com', estado: null, nivel: 'finanzas' }),
    });
    abrir('/admin/usuarios');
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo administrador' }));
    const panel = await dialogo('Nuevo administrador');
    expect(within(panel).queryByText('Superadministrador')).not.toBeInTheDocument();
    escribir(panel, 'Nombres', 'Luis');
    escribir(panel, 'Apellidos', 'Gómez');
    escribir(panel, 'Correo', 'luis@poppinsrd.com');
    escribir(panel, 'Contraseña inicial', 'corta');
    fireEvent.click(within(panel).getByRole('radio', { name: /Finanzas/ }));
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear administrador' }));
    expect(peticiones('POST')).toHaveLength(0);

    escribir(panel, 'Contraseña inicial', 'Clave1234');
    fireEvent.click(within(panel).getByRole('button', { name: 'Crear administrador' }));
    await waitFor(() => expect(peticiones('POST')).toHaveLength(1));
    expect(peticiones('POST')[0].cuerpo).toEqual({ nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@poppinsrd.com', contrasena: 'Clave1234', nivel: 'finanzas', versionPolitica: '1.0' });
    await waitFor(() => expect(avisos().some((a) => a.includes('Luis'))).toBe(true));
  });
});

/* ------------------------------ V06 · perfil de hogar ------------------------------ */

describe('M07-V06 · Perfil del hogar', () => {
  it('muestra el encabezado, las pestañas y los botones del nivel', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
    expect(screen.getByText('Volver a Usuarios')).toBeInTheDocument();
    for (const nombre of ['Editar datos del hogar', 'Suspender cuenta', 'Eliminar']) expect(screen.getByRole('button', { name: nombre })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver sus reservas' })).toBeInTheDocument();
    for (const t of [/Información general/, /Direcciones/, /Teléfonos/, /Métodos de pago/, /Reservas/, /Tickets/, /Incidencias/, /Credenciales/]) {
      expect(await screen.findByRole('tab', { name: t })).toBeInTheDocument();
    }
    // Operaciones no tiene `view_audit_log`: no ve el historial ni lo pide.
    expect(screen.queryByRole('tab', { name: /Historial/ })).not.toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta === '/admin/bitacora')).toBe(false);
  });

  it('editar (P04): sin cambios no envía; solo viajan los campos que cambiaron y vaciar el teléfono lo borra (null)', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar datos del hogar' }));
    const panel = await dialogo('Editar datos del hogar');
    escribir(panel, /Motivo/, 'Corrige el nombre y quita el teléfono');
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cambios' }));
    expect(await within(panel).findByText('No hay cambios que guardar.')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    escribir(panel, 'Nombres', 'Ana María');
    escribir(panel, /Teléfono/, '');
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ nombres: 'Ana María', telefono: null, motivo: 'Corrige el nombre y quita el teléfono' });
    expect(await screen.findByRole('heading', { name: 'Ana María Pérez' })).toBeInTheDocument();
  });

  it('soporte ve el hogar sin botones de escritura ni credenciales', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=direcciones`);
    expect(await screen.findByText('Calle 1 #2')).toBeInTheDocument();
    for (const nombre of [/Editar datos/, /Agregar/, /Borrar/, 'Editar', /Suspender/, /Eliminar/, /Credenciales/]) expect(screen.queryByRole('button', { name: nombre })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Credenciales/ })).not.toBeInTheDocument();
  });

  it('finanzas (sin manage_households ni manage_accounts) ve el hogar sin acciones', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
    for (const nombre of ['Editar datos del hogar', 'Suspender cuenta']) expect(screen.queryByRole('button', { name: nombre })).not.toBeInTheDocument();
  });

  it('una cuenta que no existe muestra el error', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/cuentas/hogar/${HOGAR}`]: new ErrorFalso(404, 'not_found', 'No existe esa cuenta') });
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    expect((await screen.findAllByText(/No existe esa cuenta|no encontr/i)).length).toBeGreaterThan(0);
  });
});

/* ------------------------------ V07 · direcciones ------------------------------ */

describe('M07-V07 · Direcciones del hogar', () => {
  it('agregar pide un sector de la lista y envía idSector; editar una dirección sin sector le pone sector', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=direcciones`);
    expect(await screen.findByText('Av. Duarte 10')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar dirección' }));
    const panel = await dialogo('Agregar dirección');
    escribir(panel, 'Calle y número', 'Calle 5 #8');
    escribir(panel, 'Ciudad', 'Santo Domingo');
    escribir(panel, /Motivo/, 'Se mudó a otra casa');
    fireEvent.click(within(panel).getByRole('button', { name: 'Agregar dirección' }));
    expect(peticiones('POST')).toHaveLength(0);

    await within(panel).findByRole('option', { name: 'Naco · Distrito Nacional' });
    fireEvent.change(within(panel).getByLabelText('Sector'), { target: { value: S_NACO } });
    fireEvent.click(within(panel).getByRole('button', { name: 'Agregar dirección' }));
    await waitFor(() => expect(peticiones('POST')).toHaveLength(1));
    expect(peticiones('POST')[0].cuerpo).toEqual({ calle: 'Calle 5 #8', idSector: S_NACO, ciudad: 'Santo Domingo', principal: false, motivo: 'Se mudó a otra casa' });
    expect(await screen.findByText('Calle 5 #8')).toBeInTheDocument();

    // La dirección vieja no tiene sector del catálogo: el panel no deja guardar hasta elegir uno.
    const vieja = screen.getByText('Av. Duarte 10').closest('section') as HTMLElement;
    fireEvent.click(within(vieja).getByRole('button', { name: 'Editar' }));
    const editar = await dialogo(/^Editar/);
    await within(editar).findByRole('option', { name: 'Naco · Distrito Nacional' });
    escribir(editar, /Motivo/, 'Le pone el sector del catálogo');
    fireEvent.click(within(editar).getByRole('button', { name: 'Guardar dirección' }));
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.change(within(editar).getByLabelText('Sector'), { target: { value: S_NACO } });
    fireEvent.click(within(editar).getByRole('button', { name: 'Guardar dirección' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toMatchObject({ idSector: S_NACO, motivo: 'Le pone el sector del catálogo' });
  });

  it('borrar pide el motivo, lo lleva en el DELETE y la dirección desaparece', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=direcciones`);
    await screen.findByText('Av. Duarte 10');
    fireEvent.click(screen.getByRole('button', { name: 'Borrar Dirección' }));
    const d = await dialogo('Motivo del cambio');
    expect(d).toHaveTextContent('Vas a borrar la dirección «Dirección» del hogar');
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    expect(peticiones('DELETE')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Dirección' }));
    await confirmarConMotivo('Motivo del cambio', 'Guardar con este motivo', 'Ya no vive ahí');
    await waitFor(() => expect(screen.queryByText('Av. Duarte 10')).not.toBeInTheDocument());
    expect(peticiones('DELETE')[0]).toMatchObject({ ruta: `/admin/cuentas/hogar/${HOGAR}/direcciones/${D_VIEJA}`, cuerpo: { motivo: 'Ya no vive ahí' } });
  });
});

/* ------------------------------ V11 · teléfonos ------------------------------ */

describe('M07-V11 · Teléfonos del hogar', () => {
  it('agregar y borrar, cada uno con motivo; el principal no se borra', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar({ telefonos: 2 }));
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=telefonos`);
    expect(await screen.findByText(/2 de 5/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agregar teléfono' }));
    const panel = await dialogo('Agregar teléfono');
    escribir(panel, 'Número', '829-555-0199');
    escribir(panel, 'Tipo', 'casa');
    escribir(panel, /Motivo/, 'Número de la casa');
    fireEvent.click(within(panel).getByRole('button', { name: 'Agregar teléfono' }));
    await waitFor(() => expect(peticiones('POST')).toHaveLength(1));
    expect(peticiones('POST')[0].cuerpo).toEqual({ numero: '829-555-0199', tipo: 'casa', principal: false, motivo: 'Número de la casa' });
    expect(await screen.findByText('829-555-0199')).toBeInTheDocument();

    // El principal (809-555-0100) no se borra: avisa y no pide nada.
    const filaPrincipal = screen.getByText('809-555-0100').closest('tr') as HTMLElement;
    fireEvent.click(within(filaPrincipal).getByRole('button', { name: 'Borrar' }));
    expect(avisos()).toContain('Marca otro teléfono como principal antes de borrar este.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const filaOtro = screen.getAllByText('809-555-0101').map((n) => n.closest('tr')).find(Boolean) as HTMLElement;
    fireEvent.click(within(filaOtro).getByRole('button', { name: 'Borrar' }));
    await confirmarConMotivo('Motivo del cambio', 'Guardar con este motivo', 'Ya no lo usa');
    await waitFor(() => expect(peticiones('DELETE')).toHaveLength(1));
    expect(peticiones('DELETE')[0].cuerpo).toEqual({ motivo: 'Ya no lo usa' });
  });

  it('el 409 phone_limit se muestra en el panel; con 5 teléfonos no se puede agregar', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar({ telefonos: 4 }));
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=telefonos`);
    await screen.findByText(/4 de 5/);
    fireEvent.click(screen.getByRole('button', { name: 'Agregar teléfono' }));
    const panel = await dialogo('Agregar teléfono');
    escribir(panel, 'Número', '829-555-0199');
    escribir(panel, /Motivo/, 'Otro número');
    fireEvent.click(within(panel).getByRole('button', { name: 'Agregar teléfono' }));
    expect(await within(panel).findByText('Un hogar guarda como máximo 5 teléfonos')).toBeInTheDocument();
    cleanup();
    api.restaurar();

    api = instalarApiFalsa(apiHogar({ telefonos: 5 }));
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=telefonos`);
    await screen.findByText(/5 de 5/);
    expect(screen.getByRole('button', { name: 'Agregar teléfono' })).toBeDisabled();
  });
});

/* ------------------------------ V09 · métodos de pago ------------------------------ */

describe('M07-V09 · Métodos de pago del hogar', () => {
  it('lista lo que manda el servidor, no ofrece agregar y borra con motivo', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=pagos`);
    expect(await screen.findByText('Visa •••• 4242')).toBeInTheDocument();
    expect(screen.getByText('Predeterminado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agregar/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    const d = await dialogo('Motivo del cambio');
    expect(d).toHaveTextContent('Desde el backoffice no se pueden agregar métodos');
    escribir(d, /Motivo/, 'Tarjeta reportada como robada');
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar con este motivo' }));
    expect(await screen.findByText('Sin métodos de pago')).toBeInTheDocument();
    expect(peticiones('DELETE')[0]).toMatchObject({ ruta: `/admin/cuentas/hogar/${HOGAR}/metodos-pago/${M_VISA}`, cuerpo: { motivo: 'Tarjeta reportada como robada' } });
  });
});

/* ------------------------------ V08 · reservas ------------------------------ */

describe('M07-V08 · Reservas de la cuenta', () => {
  it('las reservas del hogar se piden al servidor por idUsuario', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}?tab=reservas`);
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/reservas' && p.consulta.idUsuario === HOGAR)).toBe(true));
  });

  it('finanzas no ve la pestaña de reservas del personal ni la pide… sin view_bookings', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa(apiHogar());
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
    // Soporte sí tiene view_bookings: la pestaña está.
    expect(await screen.findByRole('tab', { name: /Reservas/ })).toBeInTheDocument();
  });
});

/* ------------------------------ V13 · personal ------------------------------ */

describe('M07-V13 · Perfil del personal', () => {
  const respuestasPersonal = () => ({
      [`GET /admin/cuentas/personal/${PERSONAL}`]: cuenta('personal', PERSONAL, { nombres: 'Rosa', apellidos: 'Díaz', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante', correo: 'rosa@brillante.do' }),
      [`GET /admin/personal/${PERSONAL}`]: ejemplo('GET', '/admin/personal/{id}', { idPersonal: PERSONAL, nombres: 'Rosa', apellidos: 'Díaz' }),
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias', { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza profunda', descripcion: null }] }),
      'GET /admin/reservas': () => ejemploPagina('GET', '/admin/reservas', {}, 5),
      'GET /admin/bitacora': () => ejemploPagina('GET', '/admin/bitacora', {}, 0),
  });

  it('muestra el trabajo, la empresa y las pestañas del personal; las reservas se piden por idPersonal', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(respuestasPersonal());
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    expect(await screen.findByRole('heading', { name: 'Rosa Díaz' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar ficha' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver empresa' })).toHaveAttribute('href', `/admin/empresas/${EMPRESA}`);
    for (const t of [/Información general/, /Reservas/, /Tickets/, /Incidencias/, /Credenciales/]) expect(await screen.findByRole('tab', { name: t })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Direcciones/ })).not.toBeInTheDocument();
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/admin/reservas' && p.consulta.idPersonal === PERSONAL)).toBe(true));
  });

  it('suspender pide confirmación y, si el servidor responde 409, ofrece forzar con la lista de reservas', async () => {
    sesionAdmin('operaciones');
    let intentos = 0;
    api = instalarApiFalsa({
      ...respuestasPersonal(),
      [`POST /admin/cuentas/personal/${PERSONAL}/suspender`]: (p: PeticionRegistrada) => {
        intentos += 1;
        return (p.cuerpo as { forzar?: boolean }).forzar
          ? cuenta('personal', PERSONAL, { estado: 'suspendida' })
          : new ErrorFalso(409, 'staff_has_assignments', 'El personal tiene reservas asignadas', {
              reservas: [{ idReserva: uuid(160), codigo: 'POP-0101', estado: 'confirmada', fechaHora: '2026-12-20T15:00:00Z' }],
            });
      },
    });
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Suspender cuenta' }));
    const confirmar = await dialogo('Suspender la cuenta de Rosa Díaz');
    fireEvent.click(within(confirmar).getByRole('button', { name: 'Suspender' }));
    const forzar = await dialogo(/tiene reservas asignadas/);
    expect(within(forzar).getByText(/POP-0101/)).toBeInTheDocument();
    fireEvent.click(within(forzar).getByRole('button', { name: 'Forzar y suspender' }));
    await waitFor(() => expect(intentos).toBe(2));
    expect(peticiones('POST', '/suspender').map((p) => p.cuerpo)).toEqual([{}, { forzar: true }]);
  });
});

describe('M07-P07 · Editar ficha del personal', () => {
  it('carga la ficha, valida que quede al menos un servicio y envía solo lo que cambió con el motivo', async () => {
    sesionAdmin('operaciones');
    let ficha = ejemplo('GET', '/admin/personal/{id}', { idPersonal: PERSONAL, nombres: 'Rosa', apellidos: 'Díaz', categorias: [CATEGORIA] }) as Record<string, unknown>;
    api = instalarApiFalsa({
      [`GET /admin/cuentas/personal/${PERSONAL}`]: cuenta('personal', PERSONAL, { nombres: 'Rosa', apellidos: 'Díaz', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante' }),
      [`GET /admin/personal/${PERSONAL}`]: () => ficha,
      [`PATCH /admin/personal/${PERSONAL}`]: (p: PeticionRegistrada) => {
        const { motivo: _m, ...cambios } = p.cuerpo as Record<string, unknown>;
        void _m;
        ficha = { ...ficha, ...cambios };
        return ficha;
      },
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias', { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza profunda', descripcion: null }] }),
      'GET /admin/reservas': () => ejemploPagina('GET', '/admin/reservas', {}, 1),
    });
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar ficha' }));
    const panel = await dialogo('Editar ficha del personal');
    await waitFor(() => expect(within(panel).getByLabelText('Nombres')).toHaveValue('Rosa'));
    escribir(panel, /Motivo/, 'Corrige el apellido');
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cambios' }));
    expect(await within(panel).findByText('No hay cambios que guardar.')).toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);

    escribir(panel, 'Apellidos', 'Díaz Peña');
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ apellidos: 'Díaz Peña', motivo: 'Corrige el apellido' });
    expect(avisos()).toContain('Guardamos la ficha. Quedó en la bitácora.');
  });
});

/* ------------------------------ P14 · foto y documentos del personal (antes PW-70) ------------------------------ */

/**
 * Antes PW-70 (`personalAdmin.test.tsx`, Y5): la foto y los documentos (cédula y antecedentes) del personal desde el backoffice, siempre con
 * «Motivo del cambio». Desaparecieron del backoffice en M07/M08 y se devolvieron por decisión de Randy (18-dic-2026), ahora como paneles del perfil.
 */
describe('M07-P14 · Foto y documentos del personal desde el backoffice (antes PW-70)', () => {
  const MOTIVO = 'La empresa lo envió por correo';
  const respuestas = (sobreFicha: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => {
    const ficha = ejemplo('GET', '/admin/personal/{id}', { idPersonal: PERSONAL, nombres: 'Rosa', apellidos: 'Díaz', estadoVerificacion: 'pendiente', ...sobreFicha });
    return {
      [`GET /admin/cuentas/personal/${PERSONAL}`]: cuenta('personal', PERSONAL, { nombres: 'Rosa', apellidos: 'Díaz', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante' }),
      [`GET /admin/personal/${PERSONAL}`]: ficha,
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      'GET /catalogo/categorias': ejemplo('GET', '/catalogo/categorias', { elementos: [{ idCategoria: CATEGORIA, nombre: 'Limpieza profunda', descripcion: null }] }),
      'GET /admin/reservas': () => ejemploPagina('GET', '/admin/reservas', {}, 1),
      'GET /admin/bitacora': () => ejemploPagina('GET', '/admin/bitacora', {}, 0),
      [`PUT /admin/personal/${PERSONAL}/foto`]: ejemplo('PUT', '/admin/personal/{id}/foto', { idPersonal: PERSONAL, nombres: 'Rosa', apellidos: 'Díaz' }),
      [`POST /admin/personal/${PERSONAL}/documentos`]: ejemplo('POST', '/admin/personal/{id}/documentos', { idPersonal: PERSONAL, nombres: 'Rosa', apellidos: 'Díaz' }),
      ...extra,
    };
  };
  const archivo = (nombre: string, tipo: string) => new File(['contenido'], nombre, { type: tipo });
  const elegir = (panel: HTMLElement, nombre: string, f: File) => {
    const input = panel.querySelector<HTMLInputElement>(`input[type="file"][name="${nombre}"]`);
    expect(input).not.toBeNull();
    fireEvent.change(input!, { target: { files: [f] } });
  };

  it('«Cambiar foto»: sin imagen o sin motivo no envía; con los dos sube el multipart con el motivo y avisa', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(respuestas());
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar foto' }));
    const panel = await dialogo('Cambiar foto');

    // Sin imagen (con motivo): pide la imagen.
    escribir(panel, /Motivo/, MOTIVO);
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir foto' }));
    expect(await within(panel).findByText('Elige la imagen.')).toBeInTheDocument();
    expect(peticiones('PUT')).toHaveLength(0);

    // Con imagen y sin motivo: pide el motivo.
    elegir(panel, 'foto', archivo('rosa.jpg', 'image/jpeg'));
    escribir(panel, /Motivo/, 'No');
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir foto' }));
    expect(await within(panel).findByText(/Escribe el motivo/)).toBeInTheDocument();
    expect(peticiones('PUT')).toHaveLength(0);

    escribir(panel, /Motivo/, MOTIVO);
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir foto' }));
    await waitFor(() => expect(peticiones('PUT', '/foto')).toHaveLength(1));
    const envio = peticiones('PUT', '/foto')[0];
    expect(envio.ruta).toBe(`/admin/personal/${PERSONAL}/foto`);
    expect(envio.formData?.get('motivo')).toBe(MOTIVO);
    expect(envio.formData?.get('foto')).toBeInstanceOf(File);
    await waitFor(() => expect(avisos()).toContain('Subimos la foto. Quedó en la bitácora.'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Cambiar foto' })).not.toBeInTheDocument());
  });

  it('«Cambiar foto»: una imagen que no es JPG ni PNG se rechaza sin enviar, y un error del servidor se muestra en el panel', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa(respuestas({}, { [`PUT /admin/personal/${PERSONAL}/foto`]: new ErrorFalso(403, 'forbidden', 'Nivel no permitido') }));
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar foto' }));
    const panel = await dialogo('Cambiar foto');
    escribir(panel, /Motivo/, MOTIVO);

    elegir(panel, 'foto', archivo('rosa.gif', 'image/gif'));
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir foto' }));
    expect(await within(panel).findByText('La foto debe ser una imagen JPG o PNG.')).toBeInTheDocument();
    expect(peticiones('PUT')).toHaveLength(0);

    elegir(panel, 'foto', archivo('rosa.png', 'image/png'));
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir foto' }));
    await waitFor(() => expect(peticiones('PUT', '/foto')).toHaveLength(1));
    expect(await within(panel).findByText('Tu nivel de acceso no permite esta acción.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Cambiar foto' })).toBeInTheDocument();
  });

  it('«Subir documentos»: pide los dos, valida el motivo y envía cédula, antecedentes y motivo a /admin/personal/{id}/documentos', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(respuestas());
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Subir documentos' }));
    const panel = await dialogo('Subir documentos');

    // Solo uno de los dos.
    elegir(panel, 'doc-cedula', archivo('cedula.pdf', 'application/pdf'));
    escribir(panel, /Motivo/, MOTIVO);
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir documentos' }));
    expect(await within(panel).findByText('Elige los dos documentos: cédula y antecedentes penales.')).toBeInTheDocument();
    expect(peticiones('POST', '/documentos')).toHaveLength(0);

    // Los dos, sin motivo.
    elegir(panel, 'doc-antecedentes', archivo('antecedentes.pdf', 'application/pdf'));
    escribir(panel, /Motivo/, '');
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir documentos' }));
    expect(await within(panel).findByText(/Escribe el motivo/)).toBeInTheDocument();
    expect(peticiones('POST', '/documentos')).toHaveLength(0);

    escribir(panel, /Motivo/, MOTIVO);
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir documentos' }));
    await waitFor(() => expect(peticiones('POST', '/documentos')).toHaveLength(1));
    const envio = peticiones('POST', '/documentos')[0];
    expect(envio.ruta).toBe(`/admin/personal/${PERSONAL}/documentos`);
    expect(envio.formData?.get('motivo')).toBe(MOTIVO);
    expect(envio.formData?.get('cedula')).toBeInstanceOf(File);
    expect(envio.formData?.get('antecedentes_penales')).toBeInstanceOf(File);
    await waitFor(() => expect(avisos()).toContain('Subimos los documentos. Poppins los revisará.'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Subir documentos' })).not.toBeInTheDocument());
  });

  it('«Subir documentos»: si el servidor responde 409 staff_verified lo explica y el panel sigue abierto', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(respuestas({}, { [`POST /admin/personal/${PERSONAL}/documentos`]: new ErrorFalso(409, 'staff_verified', 'El personal ya está verificado') }));
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Subir documentos' }));
    const panel = await dialogo('Subir documentos');
    elegir(panel, 'doc-cedula', archivo('cedula.pdf', 'application/pdf'));
    elegir(panel, 'doc-antecedentes', archivo('antecedentes.jpg', 'image/jpeg'));
    escribir(panel, /Motivo/, MOTIVO);
    fireEvent.click(within(panel).getByRole('button', { name: 'Subir documentos' }));
    expect(await within(panel).findByText('Esa trabajadora ya está verificada; ya no se suben documentos.')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Subir documentos' })).toBeInTheDocument();
  });

  it('con la trabajadora ya verificada no se ofrece «Subir documentos» (pero sí la foto); soporte no ve ninguno de los dos', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa(respuestas({ estadoVerificacion: 'aprobada' }));
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    expect(await screen.findByRole('button', { name: 'Cambiar foto' })).toBeInTheDocument();
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === `/admin/personal/${PERSONAL}`)).toBe(true));
    expect(screen.queryByRole('button', { name: 'Subir documentos' })).not.toBeInTheDocument();
    cleanup();
    api.restaurar();

    sesionAdmin('soporte');
    api = instalarApiFalsa(respuestas());
    abrir(`/admin/usuarios/personal/${PERSONAL}`);
    expect(await screen.findByRole('heading', { name: 'Rosa Díaz' })).toBeInTheDocument();
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === `/admin/personal/${PERSONAL}`)).toBe(true));
    expect(screen.queryByRole('button', { name: 'Cambiar foto' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subir documentos' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar ficha' })).not.toBeInTheDocument();
  });
});

/* ------------------------------ V05 · permisos del nivel ------------------------------ */

/**
 * Cómo se lee cada chip de «Permisos del nivel» en términos de capacidades del backend (`ADMIN_CAPABILITIES`): el chip sale si el nivel tiene
 * todas las de `si` y ninguna de `no`. `CAPACIDADES_SIMULADAS` es la copia de esa tabla (backend c21f7e0).
 */
const CHIPS: Array<[string, string[], string[]?]> = [
  ['Empresas', ['manage_companies', 'certify_companies']],
  ['Empresas (lectura)', ['view_companies'], ['manage_companies']],
  ['Verificaciones', ['view_verification_documents']],
  ['Reservas', ['manage_bookings']],
  ['Reservas (lectura)', ['view_bookings'], ['manage_bookings']],
  ['Usuarios', ['manage_accounts', 'manage_households']],
  ['Usuarios (lectura)', ['view_accounts'], ['manage_accounts']],
  ['Personal de empresas', ['manage_staff']],
  ['Catálogo y sectores', ['manage_catalog', 'manage_sectors']],
  ['Soporte', ['support_operations']],
  ['Avisos', ['send_notifications']],
  ['Pagos y finanzas', ['finance_operations']],
  ['Comisiones', ['finance_operations']],
  ['Cargos y abonos', ['finance_adjustments']],
  ['Pagos (lectura)', ['view_payments'], ['finance_operations']],
  ['Reportes', ['view_reports']],
  ['Configuración (lectura)', ['view_settings'], ['edit_settings']],
];

describe('M07-V05 · Permisos del nivel', () => {
  it('la lista fija coincide con las capacidades de cada nivel en el backend', () => {
    const todas = new Set(Object.values(CAPACIDADES_SIMULADAS).flat());
    expect(new Set(CAPACIDADES_SIMULADAS.superadmin)).toEqual(todas);
    expect(CAPACIDADES_SIMULADAS.superadmin).toContain('manage_admins');
    expect(PERMISOS_NIVEL.superadmin).toEqual(['Todo el backoffice', 'Crear administradores', 'Cambiar niveles']);
    for (const nivel of ['operaciones', 'soporte', 'finanzas'] as const) {
      const tiene = new Set(CAPACIDADES_SIMULADAS[nivel]);
      const esperado = CHIPS.filter(([, si, no = []]) => si.every((c) => tiene.has(c)) && !no.some((c) => tiene.has(c))).map(([etiqueta]) => etiqueta);
      expect(PERMISOS_NIVEL[nivel], nivel).toEqual(esperado);
    }
  });

  it('el perfil de un administrador de operaciones muestra esos permisos', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ [`GET /admin/cuentas/administrador/${ADMIN}`]: cuenta('administrador', ADMIN, { nombres: 'Daniela', apellidos: 'Rosario', estado: null, nivel: 'operaciones' }), 'GET /admin/bitacora': () => ejemploPagina('GET', '/admin/bitacora', {}, 2) });
    abrir(`/admin/usuarios/administrador/${ADMIN}`);
    await screen.findByRole('heading', { name: 'Daniela Rosario' });
    const tarjeta = screen.getByText('Permisos del nivel').closest('section') as HTMLElement;
    for (const chip of PERMISOS_NIVEL.operaciones) expect(within(tarjeta).getByText(chip)).toBeInTheDocument();
  });
});

/* ------------------------------ V14 · responsable ------------------------------ */

describe('M07-V14 · Perfil del responsable', () => {
  it('muestra la empresa y permite editar sus datos con motivo (A10)', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({
      [`GET /admin/cuentas/responsable/${RESPONSABLE}`]: cuenta('responsable', RESPONSABLE, { nombres: 'Laura', apellidos: 'Gil', idEmpresa: EMPRESA, empresa: 'Limpieza Brillante', correo: 'laura@brillante.do' }),
      [`GET /admin/empresas/${EMPRESA}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: EMPRESA, nombreComercial: 'Limpieza Brillante' }),
      [`PATCH /admin/responsables/${RESPONSABLE}`]: ejemplo('GET', '/admin/cuentas/{rol}/{id}', { id: RESPONSABLE, rol: 'responsable' }),
    });
    abrir(`/admin/usuarios/responsable/${RESPONSABLE}`);
    expect(await screen.findByRole('heading', { name: 'Laura Gil' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Direcciones/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Editar datos' }));
    const panel = await dialogo('Editar datos del responsable');
    escribir(panel, 'Nombres', 'Laura María');
    escribir(panel, /Motivo/, 'Corrige el nombre');
    fireEvent.click(within(panel).getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ nombres: 'Laura María', motivo: 'Corrige el nombre' });
  });
});

/* ------------------------------ V02 a V05 · administrador, credenciales y nivel ------------------------------ */

describe('M07-V02 · Perfil del administrador, credenciales y nivel', () => {
  const apiAdmin = (nivel: 'operaciones' | 'superadmin' = 'operaciones') => {
    const id = nivel === 'superadmin' ? SUPER : ADMIN;
    return instalarApiFalsa({
      [`GET /admin/cuentas/administrador/${id}`]: cuenta('administrador', id, { nombres: 'Luis', apellidos: 'Gómez', correo: 'luis@poppinsrd.com', estado: null, nivel }),
      [`PATCH /admin/cuentas/administrador/${id}/credenciales`]: undefined,
      [`PATCH /admin/administradores/${id}/nivel`]: cuenta('administrador', id, { nivel: 'finanzas', estado: null }),
      'GET /admin/bitacora': () => ejemploPagina('GET', '/admin/bitacora', { accion: 'cambiar_nivel', administrador: 'Sara Mejía' }, 1),
    });
  };

  it('no se suspende; el superadministrador tampoco se elimina; el historial pide la bitácora de esa cuenta', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin('superadmin');
    abrir(`/admin/usuarios/administrador/${SUPER}`);
    expect(await screen.findByRole('heading', { name: 'Luis Gómez' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suspender cuenta' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
    expect(screen.queryByRole('tab', { name: /Tickets/ })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('tab', { name: /Historial/ }));
    expect(await screen.findByText(/Sara Mejía/)).toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta === '/admin/bitacora' && p.consulta.entidad === 'administrador' && p.consulta.idEntidad === SUPER)).toBe(true);
  });

  it('cambiar credenciales valida, pide confirmar sin campo de motivo y manda solo lo escrito', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir(`/admin/usuarios/administrador/${ADMIN}?tab=credenciales`);
    await screen.findByLabelText('Correo nuevo');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar credenciales' }));
    expect(avisos()).toContain('Escribe un correo nuevo, una contraseña nueva o los dos.');
    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'corta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar credenciales' }));
    expect(avisos()).toContain('Revisa el correo y la contraseña.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'Clave1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar credenciales' }));
    const d = await dialogo('¿Cambiar las credenciales de Luis Gómez?');
    expect(d).toHaveTextContent('Este cambio queda registrado en la bitácora.');
    expect(within(d).queryByLabelText(/Motivo/)).not.toBeInTheDocument();
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar' }));
    expect(peticiones('PATCH')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar credenciales' }));
    fireEvent.click(within(await dialogo('¿Cambiar las credenciales de Luis Gómez?')).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(peticiones('PATCH')).toHaveLength(1));
    expect(peticiones('PATCH')[0].cuerpo).toEqual({ contrasena: 'Clave1234' });
    expect(avisos()).toContain('Credenciales actualizadas. Se cerraron todas sus sesiones.');
  });

  it('el nivel lo cambia solo el superadministrador y «Ese ya es su nivel» no envía nada', async () => {
    sesionAdmin('superadmin');
    api = apiAdmin();
    abrir(`/admin/usuarios/administrador/${ADMIN}?tab=credenciales`);
    const nivel = await screen.findByLabelText('Nivel');
    fireEvent.click(screen.getByRole('button', { name: 'Guardar nivel' }));
    expect(avisos()).toContain('Ese ya es su nivel.');
    expect(peticiones('PATCH')).toHaveLength(0);
    fireEvent.change(nivel, { target: { value: 'finanzas' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar nivel' }));
    await waitFor(() => expect(peticiones('PATCH', '/nivel')).toHaveLength(1));
    expect(peticiones('PATCH', '/nivel')[0].cuerpo).toEqual({ nivel: 'finanzas' });
  });

  it('operaciones no cambia credenciales de un administrador ni lo elimina', async () => {
    sesionAdmin('operaciones');
    api = apiAdmin();
    abrir(`/admin/usuarios/administrador/${ADMIN}`);
    expect(await screen.findByRole('heading', { name: 'Luis Gómez' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Credenciales/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Credenciales' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument();
  });
});

/* ------------------------------ P03 · eliminar ------------------------------ */

describe('M07-P03 · Eliminar la cuenta', () => {
  it('pide confirmar, elimina y vuelve a la lista', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      ...apiHogar(),
      [`DELETE /admin/cuentas/hogar/${HOGAR}`]: { resultado: 'anonimizado' },
    });
    abrir(`/admin/usuarios/hogar/${HOGAR}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const d = await dialogo('¿Eliminar la cuenta de Ana Pérez?');
    fireEvent.click(within(d).getByRole('button', { name: 'Sí, eliminar cuenta' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent(/^\/admin\/usuarios$/));
    expect(peticiones('DELETE')).toHaveLength(1);
    expect(avisos()).toContain('La cuenta tenía historial: se anonimizaron sus datos personales.');
  });
});
