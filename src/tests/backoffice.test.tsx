/**
 * PW-37 a PW-39 (ORDEN-ALAN-WEB-4, X2): listas del backoffice con filtros, búsqueda y orden del
 * servidor conservados en la URL; detalle en panel lateral con el historial de la bitácora; botones
 * según las capacidades de `GET /yo`. Todas las peticiones pasan por `validarContrato`.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import React from 'react';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminVerificationsPage } from '@/features/admin/pages/AdminVerificationsPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminBookingDetailPage } from '@/features/admin/pages/AdminBookingDetailPage';
import { AdminFinancesPage } from '@/features/admin/pages/AdminFinancesPage';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AdminReviewsPage } from '@/features/admin/pages/AdminReviewsPage';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { instalarApiFalsa, type Respuesta } from './apiFalsa';
import { ejemplo, ejemploPagina, uuid } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

const ID = uuid(1);
const ID_EMPRESA = uuid(2);
let api: ReturnType<typeof instalarApiFalsa> | null = null;

afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
  vi.useRealTimers();
});

function MostrarUrl() {
  const { search } = useLocation();
  return <output data-testid="url">{search}</output>;
}

/** El detalle de la reserva en `/admin/reservas/:id` (M03-V05). */
function abrirReserva(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/admin/reservas/${id}`]}>
      <Routes>
        <Route path="/admin/reservas/:id" element={<AdminBookingDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function abrir(pantalla: React.ReactNode, ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              {pantalla}
              <MostrarUrl />
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

const url = () => new URLSearchParams(screen.getByTestId('url').textContent ?? '');
const categorias = ejemplo('GET', '/catalogo/categorias', {
  elementos: [{ idCategoria: uuid(7), nombre: 'Limpieza profunda', descripcion: null }],
});

interface CasoLista {
  nombre: string;
  pantalla: React.ReactNode;
  ruta: string;
  api: string;
  extra?: Record<string, Respuesta>;
  esperado: Record<string, string>;
}

const CASOS: CasoLista[] = [
  {
    nombre: 'cuentas',
    pantalla: <AdminUsersPage />,
    ruta: `/admin/usuarios?rol=personal&nivel=soporte&idEmpresa=${ID_EMPRESA}&q=ana&orden=nombre&direccion=asc&p=2`,
    api: '/admin/cuentas',
    esperado: { rol: 'personal', nivel: 'soporte', idEmpresa: ID_EMPRESA, q: 'ana', orden: 'nombre', direccion: 'asc', pagina: '2' },
  },
  {
    nombre: 'empresas',
    pantalla: <AdminCompaniesPage />,
    ruta: '/admin/empresas?estado=pendiente&q=brillante&desde=2026-12-01&hasta=2026-12-31&orden=calificacion',
    api: '/admin/empresas',
    esperado: {
      estado: 'pendiente',
      q: 'brillante',
      desde: '2026-12-01T00:00:00-04:00',
      hasta: '2027-01-01T00:00:00-04:00',
      orden: 'calificacion',
    },
  },
  {
    nombre: 'verificaciones',
    pantalla: <AdminVerificationsPage />,
    ruta: `/admin/verificaciones?tipo=personal&idEmpresa=${ID_EMPRESA}&q=maria&orden=fechaEnvio&direccion=asc`,
    api: '/admin/verificaciones',
    esperado: { tipo: 'personal', idEmpresa: ID_EMPRESA, q: 'maria', orden: 'fechaEnvio', direccion: 'asc' },
  },
  {
    nombre: 'reservas',
    pantalla: <AdminBookingsPage />,
    ruta: `/admin/reservas?estado=confirmada&codigo=POP-12&idCategoria=${uuid(7)}&idPersonal=${uuid(8)}&idUsuario=${uuid(9)}&orden=total`,
    api: '/admin/reservas',
    extra: { 'GET /catalogo/categorias': categorias },
    esperado: { estado: 'confirmada', codigo: 'POP-12', idCategoria: uuid(7), idPersonal: uuid(8), idUsuario: uuid(9), orden: 'total' },
  },
  {
    nombre: 'pagos',
    pantalla: <AdminFinancesPage />,
    ruta: `/admin/pagos?estado=aprobado&estadoLiquidacion=por_liquidar&codigo=POP-9&idEmpresa=${ID_EMPRESA}&orden=monto&direccion=asc`,
    api: '/admin/pagos',
    esperado: { estado: 'aprobado', estadoLiquidacion: 'por_liquidar', codigo: 'POP-9', idEmpresa: ID_EMPRESA, orden: 'monto', direccion: 'asc' },
  },
  {
    nombre: 'tickets',
    pantalla: <AdminSupportPage />,
    ruta: `/admin/soporte?estado=abierto&tipo=solicitud_categoria&abiertoPor=empresa&codigo=TCK-1&idEmpresa=${ID_EMPRESA}&orden=slaVencimiento`,
    api: '/admin/tickets',
    esperado: { estado: 'abierto', tipo: 'solicitud_categoria', abiertoPor: 'empresa', codigo: 'TCK-1', idEmpresa: ID_EMPRESA, orden: 'slaVencimiento' },
  },
  {
    nombre: 'reseñas',
    pantalla: <AdminReviewsPage />,
    ruta: `/admin/resenas?estadoModeracion=reportada&calificacion=2&idEmpresa=${ID_EMPRESA}&orden=calificacion&direccion=asc`,
    api: '/admin/resenas',
    esperado: { estadoModeracion: 'reportada', calificacion: '2', idEmpresa: ID_EMPRESA, orden: 'calificacion', direccion: 'asc' },
  },
  {
    nombre: 'bitácora',
    pantalla: <AdminAuditPage />,
    ruta: `/admin/auditoria?entidad=empresa&idEntidad=${ID_EMPRESA}&direccion=asc`,
    api: '/admin/bitacora',
    esperado: { entidad: 'empresa', idEntidad: ID_EMPRESA, direccion: 'asc' },
  },
];

describe('PW-37 · Cada lista envía filtros, q y orden a la API y los conserva en la URL', () => {
  for (const caso of CASOS) {
    it(`${caso.nombre}: la URL se traduce en la consulta al servidor`, async () => {
      sesionAdmin('superadmin');
      api = instalarApiFalsa({ [`GET ${caso.api}`]: ejemploPagina('GET', caso.api), ...caso.extra });
      abrir(caso.pantalla, caso.ruta);
      await waitFor(() => expect(api!.peticiones.some((p) => p.ruta === caso.api)).toBe(true));
      const pedidas = api.peticiones.filter((p) => p.ruta === caso.api);
      // Con varias consultas (p. ej. los conteos de los chips), alguna lleva exactamente los filtros de la URL.
      expect(pedidas.map((q) => q.consulta)).toContainEqual(expect.objectContaining(caso.esperado));
    });
  }

  it('cambiar el orden y la búsqueda actualiza la URL y vuelve a pedir; la búsqueda espera 300 ms y 2 caracteres (D-2)', async () => {
    sesionAdmin('operaciones');
    api = instalarApiFalsa({ 'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas') });
    abrir(<AdminCompaniesPage />, '/admin/empresas?p=3');
    await waitFor(() => expect(api!.peticiones).toHaveLength(1));

    fireEvent.change(screen.getByLabelText('Ordenar por'), { target: { value: 'nombreComercial' } });
    await waitFor(() => expect(url().get('orden')).toBe('nombreComercial'));
    expect(url().get('p')).toBeNull();
    await waitFor(() => expect(api!.ultima().consulta.orden).toBe('nombreComercial'));

    vi.useFakeTimers();
    const pedidas = api.peticiones.length;
    fireEvent.change(screen.getByLabelText('Buscar empresas'), { target: { value: 'b' } });
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    expect(url().get('q')).toBeNull();
    expect(api.peticiones).toHaveLength(pedidas);

    fireEvent.change(screen.getByLabelText('Buscar empresas'), { target: { value: 'br' } });
    await act(async () => {
      vi.advanceTimersByTime(299);
    });
    expect(url().get('q')).toBeNull();
    await act(async () => {
      vi.advanceTimersByTime(1);
    });
    expect(url().get('q')).toBe('br');
    vi.useRealTimers();
    await waitFor(() => expect(api!.ultima().consulta.q).toBe('br'));
    expect(api.ultima().consulta.orden).toBe('nombreComercial');
  });
});

describe('PW-38 · El detalle se abre en un panel lateral con el historial de la bitácora', () => {
  it('superadmin: ?id= abre la empresa y pide su historial por entidad e id', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas'),
      [`GET /admin/empresas/${ID}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: ID, razonSocial: 'Brillante SRL', estado: 'pendiente' }),
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', { accion: 'rechazar_empresa', administrador: 'Ana Pérez' }),
    });
    abrir(<AdminCompaniesPage />, `/admin/empresas?id=${ID}`);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(await screen.findByText(/Rechazó la certificación/)).toBeInTheDocument();
    const bitacora = api.peticiones.find((p) => p.ruta === '/admin/bitacora')!;
    expect(bitacora.consulta).toMatchObject({ entidad: 'empresa', idEntidad: ID });

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar panel' }));
    await waitFor(() => expect(url().get('id')).toBeNull());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reserva: historial con entidad "reserva"; sin view_audit_log no se pide la bitácora', async () => {
    sesionAdmin('superadmin');
    api = instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': categorias,
      [`GET /admin/reservas/${ID}`]: ejemplo('GET', '/admin/reservas/{id}', { idReserva: ID, estado: 'confirmada' }),
      'GET /admin/bitacora': ejemploPagina('GET', '/admin/bitacora', { accion: 'cancelar_reserva' }),
    });
    const { unmount } = abrirReserva(ID);
    expect(await screen.findByText(/Canceló la reserva/)).toBeInTheDocument();
    expect(api.peticiones.find((p) => p.ruta === '/admin/bitacora')!.consulta).toMatchObject({ entidad: 'reserva', idEntidad: ID });
    unmount();

    sesionAdmin('operaciones');
    api.peticiones.length = 0;
    abrirReserva(ID);
    // Sin view_audit_log el detalle no muestra el historial ni lo pide.
    await screen.findByRole('button', { name: /Cancelar por intervención/ });
    expect(screen.queryByText(/Historial/)).not.toBeInTheDocument();
    expect(api.peticiones.some((p) => p.ruta === '/admin/bitacora')).toBe(false);
  });

  it('reseña reportada: la lista y el detalle muestran el motivo del reporte (BE-008)', async () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({
      'GET /admin/resenas': ejemploPagina('GET', '/admin/resenas', {
        idResena: ID,
        estadoModeracion: 'reportada',
        motivoReporte: 'El comentario insulta a la trabajadora',
        fechaReporte: '2026-12-05T14:00:00.000Z',
      }),
    });
    abrir(<AdminReviewsPage />, `/admin/resenas?id=${ID}`);
    expect(await screen.findByText(/Motivo del reporte: El comentario insulta/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('El comentario insulta a la trabajadora');
    expect(screen.getByRole('dialog')).toHaveTextContent('Ocultar reseña');
  });
});

describe('PW-39 · Botones según la capacidad', () => {
  const reservaConfirmada = () =>
    instalarApiFalsa({
      'GET /admin/reservas': ejemploPagina('GET', '/admin/reservas'),
      'GET /catalogo/categorias': categorias,
      [`GET /admin/reservas/${ID}`]: ejemplo('GET', '/admin/reservas/{id}', { idReserva: ID, estado: 'confirmada', codigo: 'POP-77' }),
    });

  it('soporte no ve "Cancelar por intervención"; operaciones sí', async () => {
    sesionAdmin('soporte');
    api = reservaConfirmada();
    const { unmount } = abrirReserva(ID);
    expect(await screen.findByText(/POP-77 ·/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancelar por intervención/ })).not.toBeInTheDocument();
    unmount();
    api.restaurar();

    sesionAdmin('operaciones');
    api = reservaConfirmada();
    abrirReserva(ID);
    expect(await screen.findByRole('button', { name: /Cancelar por intervención/ })).toBeInTheDocument();
  });

  it('finanzas ve la empresa pendiente sin acciones de certificación, pero con la comisión', async () => {
    sesionAdmin('finanzas');
    api = instalarApiFalsa({
      'GET /admin/empresas': ejemploPagina('GET', '/admin/empresas'),
      [`GET /admin/empresas/${ID}`]: ejemplo('GET', '/admin/empresas/{id}', { idEmpresa: ID, estado: 'pendiente' }),
    });
    abrir(<AdminCompaniesPage />, `/admin/empresas?id=${ID}`);
    expect(await screen.findByRole('button', { name: 'Guardar comisión' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Certificar empresa/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rechazar/ })).not.toBeInTheDocument();
  });
});
