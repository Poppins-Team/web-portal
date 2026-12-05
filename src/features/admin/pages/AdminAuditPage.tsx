import React, { useEffect, useState } from 'react';
import { adminAuditRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { ROLE_LABELS } from '../permissions';
import { AuditEvent } from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

/**
 * A10 · Bitácora de auditoría (/admin/auditoria)
 * Visible exclusivamente para nivel `superadmin`.
 */
export const AdminAuditPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!actor) return;
    setLoading(true);
    adminAuditRepo
      .list(actor)
      .then(setEvents)
      .catch((err) => showToast(getErrorMessage(err, 'No se pudo cargar la bitácora.'), 'error'))
      .finally(() => setLoading(false));
  }, [actor]);

  if (loading) return <LoadingSkeleton rows={5} />;

  const q = search.toLowerCase().trim();
  const filtered = events.filter((e) =>
    q ? `${e.action} ${e.actorName} ${e.entityType} ${e.entityId} ${e.reason}`.toLowerCase().includes(q) : true
  );

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <span className="proto-muted">Registro inmutable de auditoría ({filtered.length} eventos)</span>
        <div className="search" style={{ marginLeft: 'auto', width: 240 }}>
          <span>🔎</span>
          <input
            placeholder="Acción, actor o entidad…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Actor</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>Anterior → Nuevo</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id}>
                <td style={{ fontSize: 11.5 }}>{e.timestamp ? formatDateTime(e.timestamp) : '—'}</td>
                <td>
                  <b>{e.actorName}</b>
                  <div className="proto-muted" style={{ fontSize: 11 }}>
                    {ROLE_LABELS[e.actorRole] ?? e.actorRole}
                  </div>
                </td>
                <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{e.action}</td>
                <td>{e.entityType} · {e.entityId}</td>
                <td style={{ fontSize: 11.5 }}>
                  {e.before ? `${e.before} → ` : ''}
                  <b>{e.after || '—'}</b>
                </td>
                <td style={{ fontSize: 12 }}>{e.reason || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminAuditPage;
