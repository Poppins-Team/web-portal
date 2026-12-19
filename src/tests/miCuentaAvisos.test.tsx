/**
 * M16 · Mi cuenta y Avisos (V01 a V08, P01 y P02, A01 a A07). Cada petición pasa por `validarContrato`; la API falsa de avisos
 * atiende el filtro `leida` (BE-011) y trae `fechaCreacion` en `GET /yo` (BE-001).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AvisosAdminPage, AvisosEmpresaPage, CuentaAdminPage, CuentaEmpresaPage } from '@/features/cuenta-portal/paginas';
import { useAuthStore, mapYoToCompanyUser } from '@/store/authStore';
import { useAdminAuthStore } from '@/features/admin/store';
import { useUIStore } from '@/store/uiStore';
import { useAvisosStore } from '@/features/cuenta-portal/avisosStore';
import { signOutSupabase } from '@/lib/supabase';
import { instalarApiFalsa, ErrorFalso, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});
vi.mock('@/lib/supabase', async (original) => {
  const m = await original<typeof import('@/lib/supabase')>();
  return { ...m, signOutSupabase: vi.fn(async () => {}) };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  useAvisosStore.getState().reiniciar();
  vi.mocked(signOutSupabase).mockClear();
});

function Ubicacion() {
  const { pathname, search } = useLocation();
  return <div data-testid="ubicacion">{pathname + search}</div>;
}
const avisos = () => useUIStore.getState().toasts.map((t) => t.title);
const ubicacion = () => screen.getByTestId('ubicacion').textContent;

function yoResponsable(sobre: Record<string, unknown> = {}) {
  return ejemplo('GET', '/yo', {
    rol: 'responsable',
    idPerfil: uuid(80),
    nombres: 'Randy',
    apellidos: 'Made',
    correo: 'randy@randynamics.do',
    telefono: '809 555 0101',
    fechaCreacion: '2026-12-09T14:00:00.000Z',
    estadoCuenta: 'activo',
    empresa: { idEmpresa: uuid(2), nombreComercial: 'RanDynamics', estado: 'certificada' },
    ...sobre,
  });
}

function sesionEmpresa(sobre: Record<string, unknown> = {}) {
  useAuthStore.setState({ initialized: true, isAuthenticated: true, user: mapYoToCompanyUser(yoResponsable(sobre) as never) });
}

function montar(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/empresa/avisos" element={<AvisosEmpresaPage />} />
        <Route path="/empresa/cuenta" element={<CuentaEmpresaPage />} />
        <Route path="/admin/avisos" element={<AvisosAdminPage />} />
        <Route path="/admin/cuenta" element={<CuentaAdminPage />} />
        <Route path="/empresa/login" element={<div>Entrada empresa</div>} />
      </Routes>
      <Ubicacion />
    </MemoryRouter>
  );
}

/** Avisos con estado: la API falsa filtra por `leida` y cuenta como el backend. */
function bandeja(tipos: Array<[string, boolean]> = [['reserva_confirmada', false], ['ticket_respondido', false], ['pago_procesado', true], ['reembolso_procesado', true]]) {
  const avisos = tipos.map(([tipo, leida], i) => ({
    idNotificacion: uuid(40 + i),
    tipo,
    mensaje: `Aviso ${i + 1} de ${tipo}`,
    leida,
    estadoEnvio: 'enviado',
    fecha: `2026-12-1${i}T14:00:00.000Z`,
  }));
  const respuestas: Record<string, Respuesta> = {
    'GET /notificaciones': (p: PeticionRegistrada) => {
      const filtro = p.consulta.leida;
      const lista = filtro === undefined ? avisos : avisos.filter((a) => String(a.leida) === filtro);
      return {
        elementos: lista.slice(0, Number(p.consulta.limite)),
        sinLeer: avisos.filter((a) => !a.leida).length,
        pagina: Number(p.consulta.pagina),
        limite: Number(p.consulta.limite),
        total: lista.length,
      };
    },
    'POST /notificaciones/leer-todas': () => {
      const n = avisos.filter((a) => !a.leida).length;
      avisos.forEach((a) => (a.leida = true));
      return { actualizadas: n };
    },
  };
  for (const a of avisos) {
    respuestas[`PATCH /notificaciones/${a.idNotificacion}/leida`] = () => {
      a.leida = true;
      return undefined;
    };
  }
  return respuestas;
}

describe('M16-V01 y V05 · Avisos: chips «Todos / Sin leer / Leídos» con números reales (BE-011)', () => {
  it('empresa: encabezado con «2 sin leer», chips con sus totales y filtro en la URL y en la API (`leida`)', async () => {
    sesionEmpresa();
    api = instalarApiFalsa(bandeja());
    montar('/empresa/avisos');

    expect(await screen.findAllByTestId('aviso')).toHaveLength(4);
    expect(screen.getByRole('heading', { name: 'Avisos' })).toBeInTheDocument();
    expect(screen.getByText('2 sin leer')).toBeInTheDocument();
    const chips = screen.getByRole('group', { name: 'Filtrar por estado' });
    expect(within(chips).getByRole('button', { name: /Todos\s*4/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(chips).getByRole('button', { name: /Sin leer\s*2/ })).toBeInTheDocument();
    expect(within(chips).getByRole('button', { name: /Leídos\s*2/ })).toBeInTheDocument();

    fireEvent.click(within(chips).getByRole('button', { name: /Sin leer/ }));
    await waitFor(() => expect(ubicacion()).toBe('/empresa/avisos?estado=sin_leer'));
    await waitFor(() => expect(screen.getAllByTestId('aviso')).toHaveLength(2));
    expect(api.peticiones.some((p) => p.ruta === '/notificaciones' && p.consulta.leida === 'false' && p.consulta.limite === '20')).toBe(true);

    fireEvent.click(within(chips).getByRole('button', { name: /Leídos/ }));
    await waitFor(() => expect(ubicacion()).toBe('/empresa/avisos?estado=leidos'));
    await waitFor(() => expect(screen.getAllByTestId('aviso')).toHaveLength(2));
    expect(api.peticiones.some((p) => p.ruta === '/notificaciones' && p.consulta.leida === 'true')).toBe(true);
    for (const aviso of screen.getAllByTestId('aviso')) {
      expect(within(aviso).queryByRole('button', { name: 'Marcar como leído' })).not.toBeInTheDocument();
    }
  });

  it('el filtro de la URL se conserva al recargar y «Marcar como leído» saca el aviso de «Sin leer» y baja los números', async () => {
    sesionEmpresa();
    api = instalarApiFalsa(bandeja());
    montar('/empresa/avisos?estado=sin_leer');
    const [primero] = await screen.findAllByTestId('aviso');
    expect(screen.getAllByTestId('aviso')).toHaveLength(2);
    fireEvent.click(within(primero).getByRole('button', { name: 'Marcar como leído' }));
    await waitFor(() => expect(screen.getAllByTestId('aviso')).toHaveLength(1));
    expect(screen.getByText('1 sin leer')).toBeInTheDocument();
    const chips = screen.getByRole('group', { name: 'Filtrar por estado' });
    expect(within(chips).getByRole('button', { name: /Leídos\s*3/ })).toBeInTheDocument();
    expect(useAvisosStore.getState().sinLeer).toBe(1);
  });

  it('«Marcar todos como leídos» deja todo leído, el subtítulo en 0 y el botón desactivado', async () => {
    sesionEmpresa();
    api = instalarApiFalsa(bandeja());
    montar('/empresa/avisos');
    await screen.findAllByTestId('aviso');
    fireEvent.click(screen.getByRole('button', { name: 'Marcar todos como leídos' }));
    await waitFor(() => expect(screen.getByText('0 sin leer')).toBeInTheDocument());
    expect(api.peticiones.some((p) => p.metodo === 'POST' && p.ruta === '/notificaciones/leer-todas')).toBe(true);
    expect(screen.getByRole('button', { name: 'Marcar todos como leídos' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Marcar como leído' })).not.toBeInTheDocument();
  });

  it('cada aviso lleva el punto de «Nuevo» solo si no está leído y el ícono de su tipo; sin avisos sale «No tienes avisos»', async () => {
    sesionEmpresa();
    api = instalarApiFalsa(bandeja());
    montar('/empresa/avisos');
    const avisos = await screen.findAllByTestId('aviso');
    expect(within(avisos[0]).getByLabelText('Nuevo')).toBeInTheDocument();
    expect(within(avisos[2]).queryByLabelText('Nuevo')).not.toBeInTheDocument();
    expect(within(avisos[0]).getByText(/Aviso 1/)).toBeInTheDocument();
    expect(avisos[0].querySelector('.dotc svg')).not.toBeNull();
    cleanup();
    api.restaurar();

    api = instalarApiFalsa(bandeja([]));
    montar('/empresa/avisos');
    expect(await screen.findByText('No tienes avisos')).toBeInTheDocument();
    expect(screen.getByText('0 sin leer')).toBeInTheDocument();
  });

  it('con error de la API muestra el mensaje y «Reintentar» vuelve a pedir', async () => {
    sesionEmpresa();
    let falla = true;
    const buena = bandeja();
    api = instalarApiFalsa({
      ...buena,
      'GET /notificaciones': (p: PeticionRegistrada) => {
        if (falla) return new ErrorFalso(500, 'internal_error', 'Fallo del servidor');
        return (buena['GET /notificaciones'] as (p: PeticionRegistrada) => unknown)(p) as never;
      },
    });
    montar('/empresa/avisos');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    falla = false;
    fireEvent.click(screen.getByRole('button', { name: /Reintentar/ }));
    expect(await screen.findAllByTestId('aviso')).toHaveLength(4);
  });

  it('administrador: la misma pantalla; un nivel solo ve «Abrir» donde su capacidad lo permite', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(bandeja());
    montar('/admin/avisos');
    const avisos = await screen.findAllByTestId('aviso');
    expect(avisos).toHaveLength(4);
    expect(within(avisos[1]).queryByRole('button', { name: 'Abrir' })).not.toBeInTheDocument();
    expect(within(avisos[2]).getByRole('button', { name: 'Abrir' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Filtrar por estado' })).toBeInTheDocument();
  });
});

describe('M16-V06 · Mi cuenta de la empresa: encabezado, acciones y pestaña Datos', () => {
  it('el encabezado trae nombre, empresa, correo, teléfono, estado y «Miembro desde» de `GET /yo` (BE-001)', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({});
    montar('/empresa/cuenta');
    expect(await screen.findByRole('heading', { name: 'Randy Made' })).toBeInTheDocument();
    const hero = document.querySelector('.hero') as HTMLElement;
    expect(hero).toHaveTextContent('Responsable');
    expect(hero).toHaveTextContent('RanDynamics');
    expect(hero).toHaveTextContent('randy@randynamics.do');
    expect(hero).toHaveTextContent('809 555 0101');
    expect(hero).toHaveTextContent('Cuenta activa');
    expect(hero).toHaveTextContent('Miembro desde');
    expect(hero).toHaveTextContent('9 dic 2026');
    const resumen = screen.getByRole('region', { name: 'Resumen de la cuenta' });
    expect(resumen).toHaveTextContent('9 dic 2026');
    expect(within(resumen).getByText('Activa')).toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0); // la pantalla usa la sesión: no pide nada más
  });

  it('las acciones rápidas llevan a su pestaña y las tres pestañas viven en la URL', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({});
    montar('/empresa/cuenta');
    fireEvent.click(await screen.findByRole('link', { name: /Cambiar correo/ }));
    expect(ubicacion()).toBe('/empresa/cuenta?tab=acceso');
    expect(screen.getByRole('region', { name: 'Correo de acceso' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Sesiones/ }));
    expect(ubicacion()).toBe('/empresa/cuenta?tab=sesiones');
    expect(screen.getByText(/Esta sesión · /)).toBeInTheDocument();
    expect(screen.getByText('Actual')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: /Editar datos/ }));
    expect(ubicacion()).toBe('/empresa/cuenta?tab=datos');
    expect(screen.getByRole('region', { name: 'Datos personales' })).toBeInTheDocument();
  });

  it('A04 · guardar envía nombres, apellidos y teléfono; el teléfono vacío lo borra y uno mal escrito no llama a la API', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'PATCH /yo': yoResponsable({ nombres: 'Randy Mariano', telefono: null }) });
    montar('/empresa/cuenta');
    const seccion = await screen.findByRole('region', { name: 'Datos personales' });

    fireEvent.change(within(seccion).getByLabelText('Teléfono'), { target: { value: 'abc' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    expect(within(seccion).getByRole('alert')).toHaveTextContent('Escribe un teléfono válido, por ejemplo 809 555 0101.');
    expect(api.peticiones).toHaveLength(0);

    fireEvent.change(within(seccion).getByLabelText(/^Nombres/), { target: { value: 'Randy Mariano' } });
    fireEvent.change(within(seccion).getByLabelText('Teléfono'), { target: { value: '' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    await waitFor(() => expect(useAuthStore.getState().user?.nombres).toBe('Randy Mariano'));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH' && p.ruta === '/yo')!.cuerpo).toEqual({ nombres: 'Randy Mariano', apellidos: 'Made', telefono: null });
    await waitFor(() => expect(avisos()).toContain('Guardamos tus datos.'));
  });

  it('nombres vacíos avisan sin llamar a la API y un rechazo del servidor se ve con su motivo', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'PATCH /yo': () => new ErrorFalso(400, 'validation_error', 'El teléfono no es válido') });
    montar('/empresa/cuenta');
    const seccion = await screen.findByRole('region', { name: 'Datos personales' });
    fireEvent.change(within(seccion).getByLabelText(/^Apellidos/), { target: { value: '  ' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    expect(within(seccion).getByRole('alert')).toHaveTextContent('Escribe tus nombres y apellidos.');
    expect(api.peticiones).toHaveLength(0);
    fireEvent.change(within(seccion).getByLabelText(/^Apellidos/), { target: { value: 'Made' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    await waitFor(() => expect(within(seccion).getByRole('alert')).toHaveTextContent('El teléfono no es válido'));
  });
});

describe('M16-V07 · Correo y contraseña', () => {
  it('A05 · correo: valida, rechaza el mismo correo y cambia con PATCH /yo/credenciales; después refresca `GET /yo`', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      'PATCH /yo/credenciales': undefined,
      'GET /yo': yoResponsable({ correo: 'nuevo@randynamics.do' }),
    });
    montar('/empresa/cuenta?tab=acceso');
    const seccion = await screen.findByRole('region', { name: 'Correo de acceso' });
    expect(seccion).toHaveTextContent('Hoy entras con randy@randynamics.do.');

    fireEvent.change(within(seccion).getByLabelText('Correo nuevo'), { target: { value: 'sin-arroba' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Cambiar correo' }));
    expect(within(seccion).getByRole('alert')).toHaveTextContent('Escribe un correo válido.');
    expect(within(seccion).getByLabelText('Correo nuevo')).toHaveClass('err');

    fireEvent.change(within(seccion).getByLabelText('Correo nuevo'), { target: { value: 'RANDY@randynamics.do' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Cambiar correo' }));
    expect(within(seccion).getByRole('alert')).toHaveTextContent('Ese ya es tu correo de acceso.');
    expect(api.peticiones).toHaveLength(0);

    fireEvent.change(within(seccion).getByLabelText('Correo nuevo'), { target: { value: 'nuevo@randynamics.do' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Cambiar correo' }));
    await waitFor(() => expect(useAuthStore.getState().user?.email).toBe('nuevo@randynamics.do'));
    expect(api.peticiones.find((p) => p.ruta === '/yo/credenciales')!.cuerpo).toEqual({ correo: 'nuevo@randynamics.do' });
    await waitFor(() => expect(avisos()).toContain('Tu correo de acceso ahora es nuevo@randynamics.do.'));
  });

  it('A06 · las reglas se marcan en vivo y el botón se activa solo con las tres', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({});
    montar('/empresa/cuenta?tab=acceso');
    const seccion = await screen.findByRole('region', { name: 'Contraseña' });
    const boton = within(seccion).getByRole('button', { name: 'Cambiar contraseña' });
    const reglas = within(seccion).getByRole('list', { name: 'Reglas de la contraseña' });
    expect(boton).toBeDisabled();
    expect(reglas.querySelectorAll('li.ok')).toHaveLength(0);

    fireEvent.change(within(seccion).getByLabelText('Contraseña nueva'), { target: { value: 'Brillante2026' } });
    expect(reglas.querySelectorAll('li.ok')).toHaveLength(2);
    fireEvent.change(within(seccion).getByLabelText('Repite la contraseña nueva'), { target: { value: 'Brillante2027' } });
    expect(boton).toBeDisabled();
    fireEvent.change(within(seccion).getByLabelText('Repite la contraseña nueva'), { target: { value: 'Brillante2026' } });
    expect(reglas.querySelectorAll('li.ok')).toHaveLength(3);
    expect(boton).toBeEnabled();
  });

  it('A06 · cancelar el aviso de «se cierran todas las sesiones» no cambia nada', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'PATCH /yo/credenciales': undefined });
    montar('/empresa/cuenta?tab=acceso');
    const seccion = await screen.findByRole('region', { name: 'Contraseña' });
    fireEvent.change(within(seccion).getByLabelText('Contraseña nueva'), { target: { value: 'Brillante2026' } });
    fireEvent.change(within(seccion).getByLabelText('Repite la contraseña nueva'), { target: { value: 'Brillante2026' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Cambiar contraseña' }));
    const dialogo = screen.getByRole('dialog', { name: 'Cambiar contraseña' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0);
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });
});

describe('M16-P01 y P02 · Cerrar sesión en otros dispositivos', () => {
  it('P01 (empresa): desde el encabezado y desde Sesiones abre el diálogo; Cancelar no llama, confirmar envía alcance «otras»', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'POST /yo/cerrar-sesiones': undefined });
    montar('/empresa/cuenta');
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar otras sesiones' }));
    let dialogo = screen.getByRole('dialog', { name: 'Cerrar sesión en otros dispositivos' });
    expect(dialogo).toHaveTextContent('Se cerrarán todas tus sesiones menos esta. En los demás dispositivos tendrás que volver a entrar.');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0);

    fireEvent.click(screen.getByRole('tab', { name: /Sesiones/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión en otros dispositivos' }));
    dialogo = screen.getByRole('dialog', { name: 'Cerrar sesión en otros dispositivos' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar las otras sesiones' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/yo/cerrar-sesiones')).toBe(true));
    expect(api.peticiones.find((p) => p.ruta === '/yo/cerrar-sesiones')!.cuerpo).toEqual({ alcance: 'otras' });
    await waitFor(() => expect(avisos()).toContain('Cerramos tu sesión en los demás dispositivos. Esta sigue abierta.'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('mientras trabaja, el botón del diálogo muestra el indicador en línea junto al texto (no apilado) y se desactiva', () => {
    render(<ConfirmDialog isOpen title="Cerrar sesión" description="x" confirmLabel="Cerrar las otras sesiones" variant="danger" isLoading onConfirm={() => {}} onCancel={() => {}} />);
    const boton = screen.getByRole('button', { name: 'Cerrar las otras sesiones' });
    expect(boton).toBeDisabled();
    expect(boton.querySelector(':scope > svg.animate-spin')).not.toBeNull();
    expect(boton.querySelector('span svg')).toBeNull();
  });

  it('un error al cerrar las otras sesiones se ve y el diálogo sigue abierto', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ 'POST /yo/cerrar-sesiones': () => new ErrorFalso(500, 'internal_error', 'No se pudo') });
    montar('/empresa/cuenta?tab=sesiones');
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión en otros dispositivos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar las otras sesiones' }));
    await waitFor(() => expect(avisos().some((t) => t.startsWith('No se pudo'))).toBe(true));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('P02 (administrador): mismo diálogo desde Mi cuenta del backoffice', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({ 'POST /yo/cerrar-sesiones': undefined });
    montar('/admin/cuenta');
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar otras sesiones' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Cerrar sesión en otros dispositivos' })).getByRole('button', { name: 'Cerrar las otras sesiones' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/yo/cerrar-sesiones')).toBe(true));
  });
});

describe('M16-V02 a V04 · Mi cuenta del administrador', () => {
  it('encabezado con nivel y panel, sin teléfono; guardar envía solo nombres y apellidos', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({ 'PATCH /yo': ejemplo('GET', '/yo', { rol: 'administrador', nombres: 'Ana María', apellidos: 'Pérez', correo: 'ana@poppins.do', estadoCuenta: 'activa', nivel: 'superadmin', capacidades: [] }) });
    montar('/admin/cuenta');
    expect(await screen.findByRole('heading', { name: 'Ana Pérez' })).toBeInTheDocument();
    const hero = document.querySelector('.hero') as HTMLElement;
    expect(hero).toHaveTextContent('Administrador');
    expect(hero).toHaveTextContent('Superadministrador');
    expect(hero).toHaveTextContent('Backoffice');
    expect(hero).not.toHaveTextContent('Teléfono');
    const seccion = screen.getByRole('region', { name: 'Datos personales' });
    expect(seccion).toHaveTextContent('Así te ve el equipo de Poppins.');
    expect(within(seccion).queryByLabelText('Teléfono')).not.toBeInTheDocument();
    fireEvent.change(within(seccion).getByLabelText(/^Nombres/), { target: { value: 'Ana María' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    await waitFor(() => expect(useAdminAuthStore.getState().user?.nombres).toBe('Ana María'));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH' && p.ruta === '/yo')!.cuerpo).toEqual({ nombres: 'Ana María', apellidos: 'Pérez' });
  });

  it('cada nivel ve su etiqueta y las pestañas Acceso y Sesiones funcionan igual', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa({});
    montar('/admin/cuenta?tab=acceso');
    expect(await screen.findByRole('region', { name: 'Correo de acceso' })).toBeInTheDocument();
    expect(document.querySelector('.hero')).toHaveTextContent('Finanzas');
    fireEvent.click(screen.getByRole('tab', { name: /Sesiones/ }));
    expect(ubicacion()).toBe('/admin/cuenta?tab=sesiones');
    expect(screen.getByText('Activa ahora')).toBeInTheDocument();
  });
});
