/**
 * PW-36 (ORDEN-ALAN-WEB-4, X1 · DEC-09): el menú, las rutas y los botones del backoffice salen de las
 * capacidades de `GET /yo` (simuladas por nivel en `sesiones.ts`); el portal no tiene matriz propia.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import React from 'react';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { AdminLayout } from '@/features/admin/AdminLayout';
import { AdminConfiguracionPage } from '@/features/admin/configuracion/AdminConfiguracionPage';
import type { AdminRole } from '@/features/admin/types';
import { instalarApiFalsa } from './apiFalsa';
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

function backoffice(ruta: string, pantalla: React.ReactNode = <p>contenido de la sección</p>) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="*" element={pantalla} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

const MENU: Record<AdminRole, string[]> = {
  superadmin: ['Dashboard', 'Usuarios', 'Empresas', 'Verificaciones', 'Reservas', 'Pagos y finanzas', 'Servicios', 'Soporte', 'Reseñas', 'Auditoría', 'Reportes', 'Configuración'],
  operaciones: ['Dashboard', 'Usuarios', 'Empresas', 'Verificaciones', 'Reservas', 'Pagos y finanzas', 'Servicios', 'Soporte', 'Reseñas', 'Reportes', 'Configuración'],
  soporte: ['Dashboard', 'Usuarios', 'Empresas', 'Reservas', 'Pagos y finanzas', 'Soporte', 'Reseñas', 'Reportes', 'Configuración'],
  finanzas: ['Dashboard', 'Empresas', 'Reservas', 'Pagos y finanzas', 'Reportes', 'Configuración'],
};

describe('PW-36 · Menú, rutas y botones según las capacidades de GET /yo', () => {
  for (const nivel of Object.keys(MENU) as AdminRole[]) {
    it(`${nivel}: el menú muestra exactamente sus secciones`, () => {
      sesionAdmin(nivel);
      backoffice('/admin/dashboard');
      const nav = screen.getByRole('navigation', { name: 'Menú principal' });
      const visibles = Array.from(nav.querySelectorAll('a.nav')).map((n) => n.textContent);
      expect(visibles).toEqual(MENU[nivel]);
    });
  }

  it('una ruta sin capacidad muestra el acceso denegado y no monta la pantalla (no llama a la API)', () => {
    sesionAdmin('soporte');
    api = instalarApiFalsa({});
    backoffice('/admin/auditoria');
    expect(screen.getByText(/Acceso restringido/)).toBeInTheDocument();
    expect(screen.queryByText('contenido de la sección')).not.toBeInTheDocument();
    expect(api.peticiones).toHaveLength(0);
  });

  it('el botón de guardar la configuración solo aparece con edit_settings', async () => {
    api = instalarApiFalsa({ 'GET /admin/configuracion': ejemplo('GET', '/admin/configuracion') });
    sesionAdmin('superadmin');
    const { unmount } = backoffice('/admin/configuracion', <AdminConfiguracionPage />);
    expect(await screen.findByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
    unmount();

    sesionAdmin('operaciones');
    backoffice('/admin/configuracion', <AdminConfiguracionPage />);
    expect(await screen.findByText('Solo lectura')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar cambios' })).not.toBeInTheDocument();
  });

  it('no queda matriz local de permisos en src/ (regla 1)', () => {
    const raiz = resolve(__dirname, '..');
    expect(existsSync(join(raiz, 'features/admin/permissions.ts'))).toBe(false);
    const archivos: string[] = [];
    const recorrer = (dir: string) => {
      for (const n of readdirSync(dir)) {
        const ruta = join(dir, n);
        if (statSync(ruta).isDirectory()) {
          if (n !== 'tests') recorrer(ruta);
        } else if (/\.tsx?$/.test(n)) archivos.push(ruta);
      }
    };
    recorrer(raiz);
    for (const archivo of archivos) {
      const texto = readFileSync(archivo, 'utf8');
      // Un nivel asociado a una lista de capacidades o permisos (p. ej. `soporte: ['support_operations', …]`).
      expect(texto, archivo).not.toMatch(/(superadmin|operaciones|soporte|finanzas)\s*:\s*\[\s*'[a-z_:]+'/);
      expect(texto, archivo).not.toMatch(/ROLE_PERMISSIONS|hasPermission\(/);
    }
  });
});
