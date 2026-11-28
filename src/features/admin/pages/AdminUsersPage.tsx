import React, { useEffect, useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { showToast } from '@/utils/toast';
import { formatDateShort, formatDateTime } from '@/utils/format';
import { adminUserRepo } from '../services';
import { AccountStatus, UserAccount } from '../types';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';

const STATUS_BADGE: Record<AccountStatus, string> = {
  ACTIVA: 'b-ok',
  SUSPENDIDA: 'b-wine',
  INACTIVA: 'b-gray',
};

/**
 * A03 · Gestión de usuarios (/admin/usuarios)
 * Estados ACTIVA, SUSPENDIDA e INACTIVA. Suspender/reactivar requiere motivo y genera auditoría.
 */
export const AdminUsersPage: React.FC = () => {
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [statusFilter, setStatusFilter] = useState<'TODAS' | AccountStatus>('TODAS');
  const [typeFilter, setTypeFilter] = useState<'TODOS' | 'Hogar' | 'Empresa'>('TODOS');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserAccount | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await adminUserRepo.list());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const canSuspend = admin ? hasPermission(admin.role, 'users:suspend') : false;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      if (statusFilter !== 'TODAS' && u.status !== statusFilter) return false;
      if (typeFilter !== 'TODOS' && u.type !== typeFilter) return false;
      if (q && !`${u.id} ${u.name} ${u.email} ${u.zone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, statusFilter, typeFilter, search]);

  const handleStatusChange = async (targetStatus: AccountStatus) => {
    if (!admin || !selected) return;
    if (!reason.trim()) {
      showToast('Debes indicar un motivo antes de cambiar el estado.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const updated = await adminUserRepo.changeStatus(admin, selected.id, targetStatus, reason);
      setUsers(await adminUserRepo.list());
      setSelected(updated);
      setReason('');
      showToast(`Cuenta ${updated.name} actualizada a ${targetStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Acción no permitida.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODAS', 'ACTIVA', 'SUSPENDIDA', 'INACTIVA'] as const).map((st) => (
          <div
            key={st}
            className={`fchip ${statusFilter === st ? 'on' : ''}`}
            onClick={() => setStatusFilter(st)}
            role="button"
            tabIndex={0}
          >
            {st === 'TODAS' ? `Todas · ${users.length}` : st}
          </div>
        ))}
        <select
          className="fselect"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          aria-label="Filtrar por tipo de cuenta"
        >
          <option value="TODOS">Tipo: todos</option>
          <option value="Hogar">Hogar</option>
          <option value="Empresa">Empresa</option>
        </select>
        <div className="search" style={{ marginLeft: 'auto', width: '230px' }}>
          <span>🔎</span>
          <input
            placeholder="Buscar usuario o zona…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar cuentas"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
          Sin exposición de credenciales ni cédulas reales.{' '}
          {!canSuspend && 'Modo solo lectura para tu rol actual (suspender requiere Superadmin).'}
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Tipo</th>
              <th>Zona</th>
              <th>Alta</th>
              <th>Estado</th>
              <th style={{ textAlign: 'right' }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No se encontraron cuentas con los filtros seleccionados.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className="clickable" onClick={() => setSelected(u)}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                    <div className="proto-muted" style={{ fontSize: '11px' }}>{u.email}</div>
                  </td>
                  <td>
                    <span className="proto-badge b-gray">{u.type}</span>
                  </td>
                  <td>{u.zone}</td>
                  <td>{formatDateShort(u.createdAt)}</td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[u.status]}`}>{u.status}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="tbtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(u);
                        setReason('');
                      }}
                    >
                      Ver
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Drawer
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} (${selected.id})` : 'Detalle de cuenta'}
        description="Consulta de estado, historial de eventos y acciones administrativas autorizadas."
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`proto-badge ${STATUS_BADGE[selected.status]}`}>{selected.status}</span>
              <span className="proto-badge b-gray">{selected.type}</span>
              <span className="proto-muted">Zona: {selected.zone}</span>
            </div>

            <div className="proto-card" style={{ padding: '14px' }}>
              <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: 'var(--wine)' }}>
                Acción sobre la cuenta
              </div>
              {canSuspend ? (
                <>
                  <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                    Motivo obligatorio (se registra en bitácora inmutable)
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Indica la justificación del cambio de estado…"
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--line)',
                      font: 'inherit',
                      fontSize: '12px',
                      marginBottom: '10px',
                    }}
                  />
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {selected.status !== 'SUSPENDIDA' && (
                      <button
                        className="tbtn dg"
                        disabled={submitting}
                        onClick={() => handleStatusChange('SUSPENDIDA')}
                      >
                        Suspender cuenta
                      </button>
                    )}
                    {selected.status !== 'ACTIVA' && (
                      <button
                        className="tbtn pri"
                        disabled={submitting}
                        onClick={() => handleStatusChange('ACTIVA')}
                      >
                        Reactivar cuenta
                      </button>
                    )}
                    {selected.status !== 'INACTIVA' && (
                      <button
                        className="tbtn"
                        disabled={submitting}
                        onClick={() => handleStatusChange('INACTIVA')}
                      >
                        Marcar inactiva
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p className="proto-muted">
                  Tu rol actual no tiene permiso para suspender o reactivar cuentas.
                </p>
              )}
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '8px', color: 'var(--wine)' }}>
                Eventos previos de la cuenta ({selected.events.length})
              </div>
              {selected.events.length === 0 ? (
                <p className="proto-muted">Sin eventos registrados todavía.</p>
              ) : (
                selected.events.map((ev) => (
                  <div key={ev.id} className="rev">
                    <div className="h">
                      <span className="nm">{ev.action}</span>
                      <span className="dt">{formatDateTime(ev.timestamp)}</span>
                    </div>
                    <p>{ev.reason}</p>
                    <div className="dt">Actor: {ev.actor}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default AdminUsersPage;
