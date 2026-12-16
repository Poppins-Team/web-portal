import React, { useEffect, useState } from 'react';
import { ACCIONES_RESALTADAS, etiquetaAccion } from './acciones';
import { Drawer } from '@/components/ui/Drawer';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatDateTime } from '@/utils/format';
import { adminAuditRepo } from '../services';
import { usePuede } from '../capacidades';
import type { AuditEvent } from '../types';
import { mensajeError } from './Lista';

interface PanelDetalleProps {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}

/** D-1: detalle del backoffice en un panel lateral; la URL guarda el `id` abierto. */
export function PanelDetalle({ abierto, onCerrar, titulo, descripcion, children }: PanelDetalleProps) {
  return (
    <Drawer isOpen={abierto} onClose={onCerrar} title={titulo} description={descripcion} className="max-w-xl">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
    </Drawer>
  );
}

/** Acciones del detalle que permite la capacidad; la ORDEN-ALAN-WEB-5 agrega aquí la gestión total. */
export function EspacioAcciones({ children }: { children?: React.ReactNode }) {
  const hijos = React.Children.toArray(children).filter(Boolean);
  return (
    <section aria-label="Acciones" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--wine)', marginBottom: 8 }}>Acciones</div>
      {hijos.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{hijos}</div>
      ) : (
        <p className="proto-muted" style={{ fontSize: 12 }}>
          Tu nivel de acceso solo permite consultar este registro.
        </p>
      )}
    </section>
  );
}

interface HistorialProps {
  /** Entidad tal como la escribe la bitácora del backend (`empresa`, `reserva`, `ticket_soporte`…). */
  entidad: string;
  idEntidad: string;
}


/** Marca visible de una acción resaltada. */
export function MarcaResaltada({ accion }: { accion: string }) {
  if (!ACCIONES_RESALTADAS.has(accion)) return null;
  return (
    <span className="proto-badge b-warn" style={{ marginLeft: 6 }}>
      Dato legal
    </span>
  );
}

/**
 * Historial de la entidad (`GET /admin/bitacora?entidad&idEntidad`). La bitácora solo la puede leer
 * quien tenga `view_audit_log`; los demás niveles ven el aviso en lugar de un 403.
 */
export function HistorialBitacora({ entidad, idEntidad }: HistorialProps) {
  const puede = usePuede();
  const permitido = puede('view_audit_log');
  const [eventos, setEventos] = useState<AuditEvent[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!permitido || !idEntidad) return;
    let vigente = true;
    setEventos(null);
    setError(null);
    adminAuditRepo
      .list({ entidad, idEntidad, limite: 20 })
      .then((res) => vigente && setEventos(res.items))
      .catch((err) => vigente && setError(err));
    return () => {
      vigente = false;
    };
  }, [entidad, idEntidad, permitido, intento]);

  return (
    <section aria-label="Historial" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--wine)', marginBottom: 8 }}>Historial (bitácora)</div>
      {!permitido ? (
        <p className="proto-muted" style={{ fontSize: 12 }}>
          El historial de cambios lo consulta el nivel Superadministrador.
        </p>
      ) : error ? (
        <ErrorState message={mensajeError(error, 'No se pudo cargar el historial.')} onRetry={() => setIntento((n) => n + 1)} />
      ) : !eventos ? (
        <LoadingSkeleton rows={2} />
      ) : eventos.length === 0 ? (
        <p className="proto-muted" style={{ fontSize: 12 }}>
          Sin acciones administrativas registradas.
        </p>
      ) : (
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.6 }}>
          {eventos.map((e) => (
            <li key={e.id}>
              <b>{etiquetaAccion(e.action)}</b>
              <MarcaResaltada accion={e.action} /> · {e.adminName} · {formatDateTime(e.date)}
              {e.reason && (
                <div style={{ fontSize: 11.5 }}>
                  Motivo: {e.reason}
                </div>
              )}
              {(e.before || e.after) && (
                <div className="proto-muted" style={{ fontSize: 11 }}>
                  {e.before ? `Antes: ${e.before}` : ''}
                  {e.before && e.after ? ' · ' : ''}
                  {e.after ? `Después: ${e.after}` : ''}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
