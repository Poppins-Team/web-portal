import React, { useState } from 'react';
import { CompanyProfileView } from '@/features/company-profile/CompanyProfileView';
import { ServicesCatalogView } from '@/features/services/ServicesCatalogView';
import { UsuariosPortalView } from '@/features/staff/UsuariosPortalView';
import { StaffListView } from '@/features/staff/StaffListView';
import { usePuede, type Capacidad } from '../capacidades';
import { ProveedorEmpresaAdmin } from './ProveedorEmpresaAdmin';
import { CuposEmpresa } from './CuposEmpresa';

type Pestana = 'datos' | 'servicios' | 'cupos' | 'personal' | 'responsables';

const PESTANAS: { valor: Pestana; etiqueta: string; capacidad?: Capacidad }[] = [
  { valor: 'datos', etiqueta: 'Datos, logo y zonas' },
  { valor: 'servicios', etiqueta: 'Servicios y adicionales' },
  { valor: 'cupos', etiqueta: 'Cupos' },
  // G8: leer el personal pide `view_accounts` (superadmin, operaciones y soporte); finanzas ya no lo ve.
  { valor: 'personal', etiqueta: 'Personal', capacidad: 'view_accounts' },
  { valor: 'responsables', etiqueta: 'Responsables' },
];

/**
 * Gestión de la empresa desde el backoffice (ORDEN-ALAN-WEB-5 Y4, BACKEND-3 G4). Son las pantallas del portal de la
 * empresa dentro de `ProveedorEmpresaAdmin`: hablan con `/admin/empresas/{id}/...` y llevan motivo. Se lee con
 * `view_companies`; los botones salen con `manage_companies` (en Personal, con `manage_staff`, Y5 · G5), tal como los
 * entrega `GET /yo`. La pestaña Personal pide además `view_accounts`, la capacidad de su lectura desde G8.
 */
export const GestionEmpresa: React.FC<{ idEmpresa: string }> = ({ idEmpresa }) => {
  const puede = usePuede();
  const [pestana, setPestana] = useState<Pestana | null>(null);
  if (!puede('view_companies')) return null;

  return (
    <section aria-label="Gestión de la empresa" style={{ paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <b style={{ fontSize: 12.5 }}>Gestión de la empresa</b>
      <div role="tablist" aria-label="Secciones de la empresa" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {PESTANAS.filter((p) => !p.capacidad || puede(p.capacidad)).map((p) => (
          <button
            key={p.valor}
            type="button"
            role="tab"
            aria-selected={pestana === p.valor}
            className={`tbtn${pestana === p.valor ? ' pri' : ''}`}
            onClick={() => setPestana(pestana === p.valor ? null : p.valor)}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>
      {pestana && (
        <div role="tabpanel" aria-label={PESTANAS.find((p) => p.valor === pestana)?.etiqueta}>
          <ProveedorEmpresaAdmin idEmpresa={idEmpresa}>
            {pestana === 'datos' && <CompanyProfileView />}
            {pestana === 'servicios' && <ServicesCatalogView />}
            {pestana === 'cupos' && <CuposEmpresa />}
            {pestana === 'personal' && <StaffListView />}
            {pestana === 'responsables' && <UsuariosPortalView />}
          </ProveedorEmpresaAdmin>
        </div>
      )}
    </section>
  );
};
