import React, { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatDateTime } from '@/utils/format';
import { adminAuditRepo } from '../services';
import { AdminRole, AuditEvent } from '../types';
import { useAdminAuthStore } from '../store';

/**
 * A10 · Bitácora de auditoría (/admin/auditoria)
 * Solo añadir registros (inmutable, no editar ni borrar). Sin inventar IP ni evidencias reales.
 */
export const AdminAuditPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [roleFilter, setRoleFilter] = useState<'TODOS' | AdminRole>('TODOS');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!admin) return;
    setLoading(true);
    adminAuditRepo
      .list(admin)
      .then(setEvents)
      .finally(() => setLoading(false));
  }, [admin]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return events.filter((e) => {
      if (roleFilter !== 'TODOS' && e.actorRole !== roleFilter) return false;
      if (
        q &&
        !`${e.actorName} ${e.action} ${e.entityLabel} ${e.reason}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, roleFilter, search]);

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODOS', 'SUPERVISOR', 'SUPERADMIN', 'SOPORTE'] as const).map((r) => (
          <div
            key={r}
            className={`fchip ${roleFilter === r ? 'on' : ''}`}
            onClick={() => setRoleFilter(r)}
            role="button"
            tabIndex={0}
          >
            {r === 'TODOS' ? `Todos · ${events.length}` : r}
          </div>
        ))}
        <div className="search" style={{ marginLeft: 'auto', width: '240px' }}>
          <span>🔎</span>
          <input
            placeholder="Actor, acción o entidad…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar en bitácora"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
          Bitácora inmutable de demostración (solo lectura, sin edición ni borrado).
          {admin?.role === 'SOPORTE' && ' Vista limitada a eventos de soporte para tu rol.'}
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Actor</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>Antes → Después</th>
              <th>Motivo</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay eventos de auditoría que coincidan con el filtro.
                </td>
              </tr>
            ) : (
              filtered.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{e.actorName}</div>
                    <div className="proto-muted" style={{ fontSize: '10.5px' }}>{e.actorRole}</div>
                  </td>
                  <td>
                    <span className="proto-badge b-gray">{e.action}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{e.entityLabel}</div>
                    <div className="proto-muted" style={{ fontSize: '10.5px' }}>
                      {e.entityType} · {e.entityId}
                    </div>
                  </td>
                  <td>
                    {e.before || e.after ? (
                      <span style={{ fontSize: '11.5px', fontFamily: 'monospace' }}>
                        {e.before ?? '—'} → <b>{e.after ?? '—'}</b>
                      </span>
                    ) : (
                      <span className="proto-muted">Consulta</span>
                    )}
                  </td>
                  <td className="proto-muted" style={{ maxWidth: '280px' }}>{e.reason}</td>
                  <td className="proto-muted">{formatDateTime(e.timestamp)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminAuditPage;
