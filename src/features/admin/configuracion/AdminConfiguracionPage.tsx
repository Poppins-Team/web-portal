import React, { useState } from 'react';
import { AlarmClock, Map, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { PageHead } from '@/components/ui/PageHead';
import { Pestanas } from '@/components/ui/Pestanas';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { useConsulta } from '@/hooks/useConsulta';
import { usePestana } from '@/hooks/usePestana';
import { adminConfigRepo, adminSectorRepo } from '../services';
import { CAPACIDAD_ETIQUETA, NIVEL_ETIQUETA, usePuede, type Capacidad } from '../capacidades';
import { useAdminAuthStore } from '../store';
import { mensajeError } from '../components/Lista';
import type { AdminConfigParams } from '../types';
import { PestanaCobro, PestanaSla } from './PestanasParametros';
import { PestanaSectores } from './PestanaSectores';

/**
 * M15 · Configuración del administrador (`/admin/configuracion`, `view_settings`). Tres pestañas en la URL (`?tab=cobro|sla|sectores`):
 * Parámetros de cobro (V01) y SLA de soporte (V03) leen `GET /admin/configuracion` y la cambian con `edit_settings` (superadmin);
 * Sectores (V02) es el catálogo de `/admin/sectores` y solo aparece con `manage_sectors` (superadmin y operaciones), con su cantidad
 * real en la pestaña. Los sectores vivían en Catálogo (ORDEN-ALAN-WEB-5 Y2); aquí es donde los pide el prototipo.
 */
export const AdminConfiguracionPage: React.FC = () => {
  const puede = usePuede();
  const user = useAdminAuthStore((st) => st.user);
  const verSectores = puede('manage_sectors');
  const pestanas = verSectores ? ['cobro', 'sla', 'sectores'] : ['cobro', 'sla'];
  const activa = usePestana(pestanas, 'cobro');

  const config = useConsulta(() => adminConfigRepo.get(), puede('view_settings'));
  const [guardada, setGuardada] = useState<AdminConfigParams | null>(null);
  const total = useConsulta(async () => (await adminSectorRepo.list({ pagina: 1, limite: 1 })).total, verSectores);

  const vigente = guardada ?? config.dato;
  const cuerpo = () => {
    if (activa === 'sectores') return <PestanaSectores alCambiar={total.recargar} />;
    if (config.cargando && !vigente) return <LoadingSkeleton rows={5} />;
    if (config.error || !vigente) return <ErrorState message={mensajeError(config.error, 'No se pudo cargar la configuración.')} onRetry={config.recargar} />;
    const Pestana = activa === 'sla' ? PestanaSla : PestanaCobro;
    return (
      <>
        <Pestana config={vigente} puedeEditar={puede('edit_settings')} alGuardar={setGuardada} />
        {activa === 'cobro' && user && (
          <div className="cfgcard" style={{ marginTop: 12 }}>
            <div className="cfgsec">
              <ShieldCheck className="i14" />
              Lo que puede hacer tu nivel ({NIVEL_ETIQUETA[user.role]})
            </div>
            <span className="help">Estas capacidades las define el servidor para tu nivel; el portal muestra u oculta cada pantalla y botón según esta lista.</span>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: 12.5, lineHeight: 1.7 }}>
              {user.capacidades.map((c) => (
                <li key={c}>{CAPACIDAD_ETIQUETA[c as Capacidad] ?? c}</li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <PageHead titulo="Configuración" subtitulo="Parámetros del sistema, SLA de soporte y sectores" />
      <Pestanas
        activa={activa}
        items={[
          { clave: 'cobro', etiqueta: 'Parámetros de cobro', icono: <SlidersHorizontal /> },
          { clave: 'sla', etiqueta: 'SLA de soporte', icono: <AlarmClock /> },
          ...(verSectores ? [{ clave: 'sectores', etiqueta: 'Sectores', icono: <Map />, contador: total.dato }] : []),
        ]}
      />
      {cuerpo()}
    </>
  );
};

export default AdminConfiguracionPage;
