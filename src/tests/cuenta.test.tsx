/**
 * PW-40 a PW-42 (ORDEN-ALAN-WEB-4, X3): bandeja de avisos con el contador real, "Mi cuenta" y la
 * re-aceptación de la política; más la pestaña de incidencias de Soporte. Todas las peticiones pasan
 * por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { PortalLayout } from '@/components/layout/PortalLayout';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AvisosAdminPage, AvisosEmpresaPage, CuentaEmpresaPage } from '@/features/cuenta-portal/paginas';
import { useAuthStore, mapYoToCompanyUser } from '@/store/authStore';
import { useAvisosStore } from '@/features/cuenta-portal/avisosStore';
import { signOutSupabase } from '@/lib/supabase';
import { instalarApiFalsa, type PeticionRegistrada, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});
vi.mock('@/lib/supabase', async (original) => {
  const m = await original<typeof import('@/lib/supabase')>();
  return { ...m, signOutSupabase: vi.fn(async () => {}) };
});

const ID_EMPRESA = uuid(2);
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
  return <output data-testid="ubicacion">{pathname + search}</output>;
}
const ubicacion = () => screen.getByTestId('ubicacion').textContent;

function yoResponsable(sobre: Record<string, unknown> = {}) {
  return ejemplo('GET', '/yo', {
    rol: 'responsable',
    idPerfil: uuid(80),
    nombres: 'Laura',
    apellidos: 'Martínez',
    correo: 'laura@brillante.do',
    telefono: '809-555-0101',
    estadoCuenta: 'activo',
    empresa: { idEmpresa: ID_EMPRESA, nombreComercial: 'Limpieza Brillante', estado: 'certificada' },
    ...sobre,
  });
}

function sesionEmpresa(sobre: Record<string, unknown> = {}) {
  useAuthStore.setState({
    initialized: true,
    isAuthenticated: true,
    user: mapYoToCompanyUser(yoResponsable(sobre) as never),
  });
}

/** Avisos con estado: la API falsa responde según lo que se marcó como leído. */
function bandejaFalsa() {
  const avisos = [
    { idNotificacion: uuid(31), tipo: 'reserva_confirmada', mensaje: 'La reserva POP-1001 quedó confirmada.', leida: false, estadoEnvio: null, fecha: '2026-12-08T14:00:00.000Z' },
    { idNotificacion: uuid(32), tipo: 'ticket_respondido', mensaje: 'Soporte respondió el ticket TCK-20.', leida: false, estadoEnvio: 'enviado', fecha: '2026-12-08T13:00:00.000Z' },
    { idNotificacion: uuid(33), tipo: 'pago_procesado', mensaje: 'Se procesó el pago de la reserva POP-0990.', leida: true, estadoEnvio: 'enviado', fecha: '2026-12-07T10:00:00.000Z' },
  ];
  const respuestas: Record<string, Respuesta> = {
    'GET /notificaciones': (p: PeticionRegistrada) => ({
      elementos: Number(p.consulta.limite) === 1 ? avisos.slice(0, 1) : avisos,
      sinLeer: avisos.filter((a) => !a.leida).length,
      pagina: Number(p.consulta.pagina),
      limite: Number(p.consulta.limite),
      total: avisos.length,
    }),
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

function portalEmpresa(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/empresa" element={<PortalLayout />}>
          <Route path="avisos" element={<AvisosEmpresaPage />} />
          <Route path="cuenta" element={<CuentaEmpresaPage />} />
          <Route path="perfil" element={<div>Pantalla de perfil</div>} />
          <Route path="reservas" element={<div>Pantalla de reservas</div>} />
          <Route path="dashboard" element={<div>Pantalla del dashboard</div>} />
        </Route>
        <Route path="/empresa/login" element={<div>Pantalla de entrada</div>} />
      </Routes>
      <Ubicacion />
    </MemoryRouter>
  );
}

describe('M00 · Encabezado de la empresa: solo campana y «Mi cuenta»', () => {
  it('no hay botón de agenda en el encabezado y la insignia de reservas sin asignar sigue en el menú', async () => {
    sesionEmpresa();
    const agenda = ejemplo('GET', '/empresa/agenda') as { sinAsignar: unknown[] };
    const pendientes = agenda.sinAsignar.length;
    expect(pendientes).toBeGreaterThan(0);
    api = instalarApiFalsa({ ...bandejaFalsa(), 'GET /empresa/agenda': agenda });
    portalEmpresa('/empresa/dashboard');

    await screen.findByRole('link', { name: /Avisos \(2 sin leer\)/ });
    const encabezado = document.querySelector('.top') as HTMLElement;
    expect(within(encabezado).queryByRole('link', { name: /sin asignar/i })).not.toBeInTheDocument();
    expect(encabezado.querySelector('a[href="/empresa/agenda"]')).toBeNull();

    const reservas = within(screen.getByRole('navigation', { name: 'Menú principal' })).getByRole('link', { name: /Reservas/ });
    await waitFor(() => expect(reservas.querySelector('.n')).toHaveTextContent(String(pendientes)));
  });
});

describe('PW-40 · Bandeja de avisos: contador, marcar uno y todos', () => {
  it('empresa: la campana muestra sinLeer, lleva a la bandeja y el contador baja al marcar uno y todos', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ ...bandejaFalsa(), 'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda') });
    portalEmpresa('/empresa/dashboard');

    const campana = await screen.findByRole('link', { name: 'Avisos (2 sin leer)' });
    expect(within(campana).getByTestId('contador-avisos')).toHaveClass('dot');
    expect(api.peticiones.find((p) => p.ruta === '/notificaciones')!.consulta).toEqual({ pagina: '1', limite: '1' });

    fireEvent.click(campana);
    expect(ubicacion()).toBe('/empresa/avisos');
    expect(await screen.findAllByTestId('aviso')).toHaveLength(3);
    expect(screen.getByText('2 sin leer')).toBeInTheDocument();

    const segundo = screen.getAllByTestId('aviso')[1];
    fireEvent.click(within(segundo).getByRole('button', { name: 'Marcar como leído' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Avisos (1 sin leer)' })).toBeInTheDocument());
    expect(api.peticiones.some((p) => p.metodo === 'PATCH' && p.ruta === `/notificaciones/${uuid(32)}/leida`)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Marcar todos como leídos' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Avisos (0 sin leer)' })).toBeInTheDocument());
    expect(screen.queryByTestId('contador-avisos')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar todos como leídos' })).toBeDisabled();
  });

  it('empresa: "Abrir" marca el aviso como leído y lleva a la sección de su tipo', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ ...bandejaFalsa(), 'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda') });
    portalEmpresa('/empresa/avisos');
    const primero = (await screen.findAllByTestId('aviso'))[0];
    fireEvent.click(within(primero).getByRole('button', { name: 'Abrir' }));
    await waitFor(() => expect(ubicacion()).toBe('/empresa/reservas'));
    expect(api.peticiones.some((p) => p.metodo === 'PATCH' && p.ruta === `/notificaciones/${uuid(31)}/leida`)).toBe(true);
  });

  it('backoffice: finanzas no puede abrir un aviso de ticket (sin support_operations), sí uno de pago', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa(bandejaFalsa());
    render(
      <MemoryRouter initialEntries={['/admin/avisos']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="avisos" element={<AvisosAdminPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    const avisos = await screen.findAllByTestId('aviso');
    expect(screen.getByRole('link', { name: 'Avisos (2 sin leer)' })).toBeInTheDocument();
    expect(within(avisos[1]).queryByRole('button', { name: 'Abrir' })).not.toBeInTheDocument();
    expect(within(avisos[2]).getByRole('button', { name: 'Abrir' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Avisos' })).toBeInTheDocument();
  });
});

describe('Y7 · Aviso del administrador en la bandeja (G7)', () => {
  it('empresa: sale como "Aviso de Poppins" con "título: mensaje" y no abre ninguna pantalla', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      'GET /notificaciones': {
        elementos: [
          {
            idNotificacion: uuid(34),
            tipo: 'aviso_administrador',
            mensaje: 'Mantenimiento: La app estará en mantenimiento el domingo',
            leida: false,
            estadoEnvio: 'enviado',
            fecha: '2026-12-11T09:00:00.000Z',
          },
        ],
        sinLeer: 1,
        pagina: 1,
        limite: 20,
        total: 1,
      },
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
    });
    portalEmpresa('/empresa/avisos');
    const [aviso] = await screen.findAllByTestId('aviso');
    expect(within(aviso).getByTitle('Aviso de Poppins')).toBeInTheDocument();
    expect(within(aviso).getByText('Mantenimiento: La app estará en mantenimiento el domingo')).toBeInTheDocument();
    expect(within(aviso).queryByRole('button', { name: 'Abrir' })).not.toBeInTheDocument();
    expect(within(aviso).getByRole('button', { name: 'Marcar como leído' })).toBeInTheDocument();
  });
});

describe('Y7.4 · Aviso de reserva reprogramada en la bandeja (G8)', () => {
  it('empresa: sale como "Reserva reprogramada" y "Abrir" lleva a las reservas', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      'GET /notificaciones': {
        elementos: [
          {
            idNotificacion: uuid(35),
            tipo: 'reserva_reprogramada',
            mensaje: 'La reserva POP-88 se movió al jueves a las 9:00',
            leida: false,
            estadoEnvio: 'enviado',
            fecha: '2026-12-11T09:00:00.000Z',
          },
        ],
        sinLeer: 1,
        pagina: 1,
        limite: 20,
        total: 1,
      },
      [`PATCH /notificaciones/${uuid(35)}/leida`]: undefined,
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
    });
    portalEmpresa('/empresa/avisos');
    const [aviso] = await screen.findAllByTestId('aviso');
    expect(within(aviso).getByTitle('Reserva reprogramada')).toBeInTheDocument();
    fireEvent.click(within(aviso).getByRole('button', { name: 'Abrir' }));
    await waitFor(() => expect(ubicacion()).toBe('/empresa/reservas'));
  });
});

describe('PW-41 · "Mi cuenta": contraseña con la regla y cierre de otras sesiones', () => {
  it('rechaza una contraseña sin números sin llamar a la API; con la regla, la cambia y pide volver a entrar', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      ...bandejaFalsa(),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
      'PATCH /yo/credenciales': undefined,
    });
    portalEmpresa('/empresa/cuenta?tab=acceso');
    const seccion = await screen.findByRole('region', { name: 'Contraseña' });

    // Sin números el botón sigue desactivado (como en el prototipo) y no se llama a la API.
    fireEvent.change(within(seccion).getByLabelText('Contraseña nueva'), { target: { value: 'soloLetras' } });
    fireEvent.change(within(seccion).getByLabelText('Repite la contraseña nueva'), { target: { value: 'soloLetras' } });
    expect(within(seccion).getByRole('button', { name: 'Cambiar contraseña' })).toBeDisabled();
    expect(api.peticiones.some((p) => p.ruta === '/yo/credenciales')).toBe(false);

    fireEvent.change(within(seccion).getByLabelText('Contraseña nueva'), { target: { value: 'Brillante2026' } });
    fireEvent.change(within(seccion).getByLabelText('Repite la contraseña nueva'), { target: { value: 'Brillante2026' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Cambiar contraseña' }));
    // Antes de cambiarla avisa que se cierran todas las sesiones, también esta.
    expect(api.peticiones.some((p) => p.ruta === '/yo/credenciales')).toBe(false);
    expect(screen.getByText('Se cerrarán todas tus sesiones, también esta, y tendrás que entrar con la nueva.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar y salir' }));
    await waitFor(() => expect(ubicacion()).toBe('/empresa/login'));
    const cambio = api.peticiones.find((p) => p.ruta === '/yo/credenciales')!;
    expect(cambio.metodo).toBe('PATCH');
    expect(cambio.cuerpo).toEqual({ contrasena: 'Brillante2026' });
    expect(signOutSupabase).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('"Cerrar sesión en otros dispositivos" pide confirmación, envía alcance "otras" y deja esta sesión abierta', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      ...bandejaFalsa(),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
      'POST /yo/cerrar-sesiones': undefined,
    });
    portalEmpresa('/empresa/cuenta?tab=sesiones');
    fireEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión en otros dispositivos' }));
    expect(api.peticiones.some((p) => p.ruta === '/yo/cerrar-sesiones')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar las otras sesiones' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === '/yo/cerrar-sesiones')).toBe(true));
    expect(api.peticiones.find((p) => p.ruta === '/yo/cerrar-sesiones')!.cuerpo).toEqual({ alcance: 'otras' });
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(ubicacion()).toBe('/empresa/cuenta?tab=sesiones');
  });

  it('el nombre se guarda con PATCH /yo y la sesión toma la respuesta', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({
      ...bandejaFalsa(),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
      'PATCH /yo': yoResponsable({ nombres: 'Laura María' }),
    });
    portalEmpresa('/empresa/cuenta');
    const seccion = await screen.findByRole('region', { name: 'Datos personales' });
    fireEvent.change(within(seccion).getByLabelText(/^Nombres/), { target: { value: ' Laura María ' } });
    fireEvent.click(within(seccion).getByRole('button', { name: 'Guardar datos' }));
    await waitFor(() => expect(useAuthStore.getState().user?.nombres).toBe('Laura María'));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH' && p.ruta === '/yo')!.cuerpo).toEqual({
      nombres: 'Laura María',
      apellidos: 'Martínez',
      telefono: '809-555-0101',
    });
  });
});

describe('PW-42 · Política nueva: pantalla de aceptación antes de continuar', () => {
  it('con la versión aceptada anterior a la vigente no se monta el portal hasta aceptar', async () => {
    sesionEmpresa({ versionPoliticaVigente: '1.2', versionPoliticaAceptada: '1.0' });
    api = instalarApiFalsa({
      'POST /yo/consentimiento': undefined,
      'GET /yo': yoResponsable({ versionPoliticaVigente: '1.2', versionPoliticaAceptada: '1.2' }),
      ...bandejaFalsa(),
      'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda'),
    });
    portalEmpresa('/empresa/dashboard');

    expect(screen.getByRole('heading', { name: 'Actualizamos la política de privacidad' })).toBeInTheDocument();
    expect(screen.queryByText('Pantalla del dashboard')).not.toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 50));
    expect(api.peticiones).toHaveLength(0);
    const aceptar = screen.getByRole('button', { name: 'Aceptar y continuar' });
    expect(aceptar).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/Leí y acepto la política de privacidad de Poppins \(versión 1\.2\)/));
    fireEvent.click(aceptar);
    expect(await screen.findByText('Pantalla del dashboard')).toBeInTheDocument();
    expect(api.peticiones[0]).toMatchObject({ metodo: 'POST', ruta: '/yo/consentimiento', cuerpo: { versionPolitica: '1.2' } });
    expect(api.peticiones[1]).toMatchObject({ metodo: 'GET', ruta: '/yo' });
  });

  it('sin versión aceptada (cuenta anterior a la política versionada) o con la vigente, entra directo', async () => {
    sesionEmpresa({ versionPoliticaVigente: '1.2' });
    api = instalarApiFalsa({ ...bandejaFalsa(), 'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda') });
    const { unmount } = portalEmpresa('/empresa/dashboard');
    expect(screen.getByText('Pantalla del dashboard')).toBeInTheDocument();
    unmount();

    sesionEmpresa({ versionPoliticaVigente: '1.10', versionPoliticaAceptada: '1.9' });
    portalEmpresa('/empresa/dashboard');
    expect(screen.getByRole('heading', { name: 'Actualizamos la política de privacidad' })).toBeInTheDocument();
  });
});

describe('X3 · Incidencias en Soporte (WEB-014)', () => {
  const incidencia = (estado: string) =>
    ejemploPagina('GET', '/admin/incidencias', {
      idIncidencia: uuid(40),
      codigoReserva: 'POP-2040',
      tipo: 'cliente_ausente',
      estado,
      descripcion: 'Nadie abrió la puerta en 20 minutos.',
    });

  it('la pestaña filtra por estado en el servidor y cambia el estado desde el panel', async () => {
    sesionAdmin('soporte');
    let estado = 'abierta';
    api = instalarApiFalsa({
      'GET /admin/incidencias': () => incidencia(estado),
      [`PATCH /admin/incidencias/${uuid(40)}`]: (p: PeticionRegistrada) => {
        estado = (p.cuerpo as { estado: string }).estado;
        return ejemplo('PATCH', '/admin/incidencias/{id}', { idIncidencia: uuid(40), estado });
      },
    });
    render(
      <MemoryRouter initialEntries={['/admin/soporte?vista=incidencias&estado=abierta&tipo=cliente_ausente']}>
        <Routes>
          <Route path="*" element={<AdminSupportPage />} />
        </Routes>
        <Ubicacion />
      </MemoryRouter>
    );
    fireEvent.click(await screen.findByText('POP-2040'));
    // Las peticiones de un solo elemento son los contadores de las pestañas y de los chips.
    const listas = () => api!.peticiones.filter((p) => p.ruta === '/admin/incidencias' && p.consulta.limite !== '1');
    expect(listas()[0].consulta).toMatchObject({ estado: 'abierta', tipo: 'cliente_ausente', orden: 'fechaCreacion' });
    const panel = await screen.findByRole('dialog');
    expect(panel).toHaveTextContent('Nadie abrió la puerta en 20 minutos.');
    expect(panel).toHaveTextContent('lo consulta el nivel Superadministrador');

    fireEvent.click(within(panel).getByRole('button', { name: 'Pasar a revisión' }));
    const confirmacion = screen.getByRole('dialog', { name: 'Pasar a revisión · POP-2040' });
    expect(confirmacion).toHaveTextContent('Queda en revisión hasta que la resuelvas.');
    fireEvent.click(within(confirmacion).getByRole('button', { name: 'Pasar a revisión' }));
    await waitFor(() => expect(api!.peticiones.some((p) => p.metodo === 'PATCH')).toBe(true));
    expect(api.peticiones.find((p) => p.metodo === 'PATCH')!.cuerpo).toEqual({ estado: 'en_revision' });
    // Después del cambio se vuelve a pedir la lista (sin filtrar en el navegador) y el panel toma la fila nueva.
    await waitFor(() => expect(listas()).toHaveLength(2));
    expect(await within(screen.getByRole('dialog')).findByRole('button', { name: 'Marcar resuelta' }, { timeout: 3000 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Tickets/ }));
    expect(ubicacion()).toBe('/admin/soporte?tab=tickets');
  });
});

describe('PW-20 · Menú lateral en pantallas pequeñas', () => {
  it('empresa: el botón abre el menú, que se cierra al navegar, con Escape y tocando el fondo', async () => {
    sesionEmpresa();
    api = instalarApiFalsa({ ...bandejaFalsa(), 'GET /empresa/agenda': ejemplo('GET', '/empresa/agenda') });
    const { container } = portalEmpresa('/empresa/dashboard');
    const boton = await screen.findByRole('button', { name: 'Abrir menú' });
    const menu = screen.getByRole('complementary', { name: 'Navegación principal' });
    expect(boton).toHaveAttribute('aria-controls', menu.id);
    expect(boton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(boton);
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
    // El estado abierto se controla con .app.menu-open, no con .side.open
    const app = container.querySelector('.app');
    expect(app).toHaveClass('menu-open');
    fireEvent.click(screen.getByRole('link', { name: /Reservas/ }));
    expect(ubicacion()).toBe('/empresa/reservas');
    expect(app).not.toHaveClass('menu-open');

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(app).not.toHaveClass('menu-open');

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    fireEvent.click(container.querySelector('.scrim')!);
    expect(app).not.toHaveClass('menu-open');
    // En el menú también está "Cerrar sesión", que en el portal de empresa no está en la barra superior.
    expect(within(menu).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
  });

  it('backoffice: el mismo botón abre la navegación de administración', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa(bandejaFalsa());
    render(
      <MemoryRouter initialEntries={['/admin/avisos']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="avisos" element={<AvisosAdminPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    const menu = screen.getByRole('complementary', { name: 'Navegación de administración' });
    fireEvent.click(await screen.findByRole('button', { name: 'Abrir menú' }));
    // El estado abierto se controla con .app.menu-open
    const app = document.querySelector('.app');
    expect(app).toHaveClass('menu-open');
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-controls', menu.id);
    await screen.findAllByTestId('aviso');
  });
});
