/**
 * PW-88 (ORDEN-ALAN-WEB-5, Y8; era el PW-67 del Anexo B): para cada perfil, las acciones visibles coinciden con el
 * Anexo A. Cada fila del Anexo A es una pantalla real dentro del `AdminLayout`; el nivel de acceso del Anexo
 * ("Todo", "Ver" o "—") dice qué debe verse: "Todo" muestra los botones de escritura, "Ver" muestra la pantalla sin ellos
 * y "—" muestra "Acceso restringido" sin llamar a la API. Las capacidades vienen de la respuesta simulada de `GET /yo`
 * (copiadas de `ADMIN_CAPABILITIES` del backend en 207c706); el portal no tiene matriz propia.
 *
 * Donde el Anexo A y el backend no coinciden, la prueba no lo esconde: `DESVIACIONES` dice qué hace el portal (que
 * sigue al backend). Randy las decidió el 11-dic-2026 y el Anexo A se corrige a eso (`docs/orden-web-5.md`).
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, cleanup, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AdminUsersPage } from '@/features/admin/pages/AdminUsersPage';
import { AdminCompaniesPage } from '@/features/admin/pages/AdminCompaniesPage';
import { AdminVerificationsPage } from '@/features/admin/pages/AdminVerificationsPage';
import { AdminBookingsPage } from '@/features/admin/pages/AdminBookingsPage';
import { AdminSupportPage } from '@/features/admin/pages/AdminSupportPage';
import { AdminFinancesPage } from '@/features/admin/pages/AdminFinancesPage';
import { AdminReportsPage } from '@/features/admin/pages/AdminReportsPage';
import { AdminConfiguracionPage } from '@/features/admin/configuracion/AdminConfiguracionPage';
import { AdminAuditPage } from '@/features/admin/pages/AdminAuditPage';
import { AdminCatalogPage } from '@/features/admin/pages/AdminCatalogPage';
import type { AdminRole } from '@/features/admin/types';
import { ErrorFalso, instalarApiFalsa, type Respuesta } from './apiFalsa';
import { ejemplo } from './contrato';
import { sesionAdmin } from './sesiones';

vi.mock('@/config/entorno', async (original) => {
  const m = await original<typeof import('@/config/entorno')>();
  return { ...m, entorno: { ...m.entorno, portalConfigurado: true } };
});

let api: ReturnType<typeof instalarApiFalsa> | null = null;
afterEach(() => {
  cleanup();
  api?.restaurar();
  api = null;
});

type Acceso = 'Todo' | 'Ver' | '—';
const NIVELES: AdminRole[] = ['superadmin', 'operaciones', 'soporte', 'finanzas'];
const fila = (superadmin: Acceso, operaciones: Acceso, soporte: Acceso, finanzas: Acceso): Record<AdminRole, Acceso> => ({
  superadmin,
  operaciones,
  soporte,
  finanzas,
});

/** El Anexo A de la ORDEN-ALAN-WEB-5, tal cual (la fila de personal y de pagos se lee por separado abajo). */
const ANEXO_A = {
  'Sectores y catálogo': fila('Todo', 'Todo', 'Ver', 'Ver'),
  Sectores: fila('Todo', 'Todo', 'Ver', 'Ver'),
  Hogares: fila('Todo', 'Todo', 'Ver', '—'),
  'Empresas, responsables, personal': fila('Todo', 'Todo', 'Ver', 'Ver'), // finanzas: solo empresas
  'Verificaciones y certificación': fila('Todo', 'Todo', '—', '—'),
  Reservas: fila('Todo', 'Todo', 'Ver', 'Ver'),
  'Tickets, incidencias, reseñas, avisos': fila('Todo', 'Todo', 'Todo', '—'),
  'Pagos, reembolsos, conciliación, liquidaciones, comisiones, ajustes': fila('Todo', 'Ver', 'Ver', 'Todo'),
  Reportes: fila('Ver', 'Ver', 'Ver', 'Ver'),
  Administradores: fila('Todo', '—', '—', '—'),
  Configuración: fila('Todo', '—', '—', '—'),
  Bitácora: fila('Todo', '—', '—', '—'),
} as const;

/**
 * Lo que hace el portal donde el Anexo A original dice otra cosa. El portal sigue las capacidades de `GET /yo`, y el
 * backend las define así. Randy lo decidió el 11-dic-2026 (PR #28): el backend no cambia y el Anexo A se corrige a lo que
 * hace el portal. Por eso estas tres filas ya no son una diferencia pendiente, sino el comportamiento acordado.
 */
const DESVIACIONES: Partial<Record<keyof typeof ANEXO_A, Partial<Record<AdminRole, Acceso>>>> = {
  // El backend lee sectores con `manage_sectors` y el catálogo con `manage_catalog`: solo superadmin y operaciones.
  'Sectores y catálogo': { soporte: '—', finanzas: '—' },
  // La pestaña Sectores de Configuración se oculta sin `manage_sectors`: la pantalla se ve (`view_settings`) pero sin «Nuevo sector».
  // (Antes los sectores estaban en Catálogo, que pide `manage_catalog`.)
  // `view_settings` es de los cuatro niveles: leen la configuración en solo lectura.
  Configuración: { operaciones: 'Ver', soporte: 'Ver', finanzas: 'Ver' },
  // `GET /admin/cuentas` pide `view_accounts` sea cual sea el `rol`: operaciones y soporte también listan a los
  // administradores (el filtro "Administradores" de Usuarios). Solo crear y cambiar el nivel es de superadmin.
  Administradores: { operaciones: 'Ver', soporte: 'Ver' },
};

interface Pantalla {
  area: keyof typeof ANEXO_A;
  ruta: string;
  pagina: React.ReactNode;
  /** Botones o textos que solo ve quien tiene "Todo". */
  escritura: RegExp[];
}

const PANTALLAS: Pantalla[] = [
  { area: 'Sectores y catálogo', ruta: '/admin/servicios', pagina: <AdminCatalogPage />, escritura: [/Nueva categoría/] },
  // M15: los sectores pasaron a Configuración; sin `manage_sectors` la pestaña no aparece y la pantalla queda en solo lectura.
  { area: 'Sectores', ruta: '/admin/configuracion?tab=sectores', pagina: <AdminConfiguracionPage />, escritura: [/Nuevo sector/] },
  { area: 'Hogares', ruta: '/admin/usuarios', pagina: <AdminUsersPage />, escritura: [/Nuevo hogar/] },
  { area: 'Empresas, responsables, personal', ruta: '/admin/empresas', pagina: <AdminCompaniesPage />, escritura: [/Nueva empresa/] },
  { area: 'Verificaciones y certificación', ruta: '/admin/verificaciones', pagina: <AdminVerificationsPage />, escritura: [] },
  { area: 'Reservas', ruta: '/admin/reservas', pagina: <AdminBookingsPage />, escritura: [] },
  { area: 'Tickets, incidencias, reseñas, avisos', ruta: '/admin/soporte', pagina: <AdminSupportPage />, escritura: [/Enviar aviso/, /\+ Nuevo ticket/] },
  {
    area: 'Pagos, reembolsos, conciliación, liquidaciones, comisiones, ajustes',
    ruta: '/admin/pagos',
    pagina: <AdminFinancesPage />,
    escritura: [/^Ajustes$/],
  },
  {
    area: 'Pagos, reembolsos, conciliación, liquidaciones, comisiones, ajustes',
    ruta: '/admin/pagos?vista=ajustes',
    pagina: <AdminFinancesPage />,
    escritura: [/\+ Nuevo ajuste/, /Liquidar solo ajustes/],
  },
  { area: 'Reportes', ruta: '/admin/reportes', pagina: <AdminReportsPage />, escritura: [] },
  { area: 'Administradores', ruta: '/admin/usuarios', pagina: <AdminUsersPage />, escritura: [/Nuevo administrador/] },
  { area: 'Configuración', ruta: '/admin/configuracion', pagina: <AdminConfiguracionPage />, escritura: [/Guardar cambios/] },
  { area: 'Bitácora', ruta: '/admin/auditoria', pagina: <AdminAuditPage />, escritura: [] },
];

/** La API falsa responde cualquier lectura con el ejemplo del contrato: aquí solo importa qué se ve, no los datos. */
function apiGenerica() {
  const propias: Record<string, Respuesta> = {};
  return new Proxy(propias, {
    has: () => true,
    get: (destino, clave: string) => {
      if (clave in destino) return destino[clave];
      const [metodo, ...resto] = clave.split(' ');
      try {
        return ejemplo(metodo, resto.join(' '));
      } catch {
        return new ErrorFalso(404, 'not_found', 'Sin ejemplo en el contrato.');
      }
    },
  });
}

function abrir(ruta: string, pagina: React.ReactNode) {
  const [camino] = ruta.split('?');
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path={camino.replace('/admin/', '')} element={pagina} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const asentar = () => act(async () => new Promise((r) => setTimeout(r, 60)));

describe('PW-88 · Cada perfil ve exactamente las acciones del Anexo A', () => {
  for (const nivel of NIVELES) {
    describe(nivel, () => {
      for (const p of PANTALLAS) {
        const esperado: Acceso = DESVIACIONES[p.area]?.[nivel] ?? ANEXO_A[p.area][nivel];
        it(`${p.area} (${p.ruta}): ${esperado}`, async () => {
          sesionAdmin(nivel);
          api = instalarApiFalsa(apiGenerica());
          abrir(p.ruta, p.pagina);

          if (esperado === '—') {
            expect(await screen.findByText(/Acceso restringido/)).toBeInTheDocument();
            // No monta la pantalla: no pide nada a la API.
            expect(api.peticiones.map((q) => q.ruta).filter((r) => r.startsWith('/admin'))).toEqual([]);
            return;
          }
          await waitFor(() => expect(api!.peticiones.length).toBeGreaterThan(0));
          await asentar();
          expect(screen.queryByText(/Acceso restringido/)).not.toBeInTheDocument();
          for (const marca of p.escritura) {
            const visibles = screen.queryAllByText(marca);
            if (esperado === 'Todo') expect(visibles.length, String(marca)).toBeGreaterThan(0);
            else expect(visibles, String(marca)).toHaveLength(0);
          }
          // Quien solo ve, no manda ninguna escritura mientras mira.
          expect(api.peticiones.filter((q) => q.metodo !== 'GET')).toHaveLength(0);
        });
      }
    });
  }
});
