import React, { useEffect, useMemo, useState } from 'react';
import { Booking, BookingStatus } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { adminBookingRepo } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

/**
 * A06 · Supervisión de reservas (/admin/reservas)
 * Permite consultar reservas y ejecutar "Cancelar por intervención" con reembolso del 100%
 * (solo operaciones / superadmin, con confirmación y motivo).
 */
export const AdminBookingsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<'todas' | BookingStatus>('todas');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const canCancel = actor ? hasPermission(actor.role, 'bookings:cancel') : false;

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminBookingRepo.list();
      setBookings(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar las reservas.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return bookings.filter((b) => {
      if (statusFilter !== 'todas' && b.status !== statusFilter) return false;
      if (q && !`${b.id} ${b.customerName} ${b.serviceName} ${b.zone}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [bookings, statusFilter, search]);

  const selected = bookings.find((b) => b.id === selectedId) ?? filtered[0] ?? null;
  const canCancelSelected =
    canCancel &&
    selected &&
    (selected.status === 'confirmada' || selected.status === 'en_camino');

  const handleConfirmInterventionCancel = async () => {
    if (!actor || !selected) return;
    setCancelling(true);
    try {
      await adminBookingRepo.cancelByIntervention(actor, selected.id, cancelReason);
      setCancelDialogOpen(false);
      setCancelReason('');
      showToast(
        `Reserva ${selected.id} cancelada por intervención con reembolso del 100%.`,
        'warning'
      );
      await load();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cancelar la reserva.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['todas', 'confirmada', 'en_camino', 'en_ejecucion', 'completada', 'cancelada'] as const).map(
          (st) => (
            <div
              key={st}
              className={`fchip ${statusFilter === st ? 'on' : ''}`}
              onClick={() => setStatusFilter(st)}
              role="button"
              tabIndex={0}
            >
              {st === 'todas' ? `Todas · ${bookings.length}` : STATUS_LABELS[st]}
            </div>
          )
        )}
        <div className="search" style={{ marginLeft: 'auto', width: 220 }}>
          <span>🔎</span>
          <input
            placeholder="ID, cliente o zona…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="proto-grid2">
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Reserva</th>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr
                  key={b.id}
                  className="clickable"
                  onClick={() => setSelectedId(b.id)}
                  style={{ background: selected?.id === b.id ? '#fdf6f2' : undefined }}
                >
                  <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--red)' }}>
                    {b.id}
                  </td>
                  <td>{b.customerName}</td>
                  <td>{b.serviceName}</td>
                  <td>{formatDateShort(b.date)}</td>
                  <td><b>{formatCurrencyRD(b.totalAmount)}</b></td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>
                      {STATUS_LABELS[b.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {!selected ? (
            <p className="proto-muted">Selecciona una reserva para ver detalles.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">{selected.id} · {selected.serviceName}</div>
                  <div className="proto-muted">
                    {selected.customerName} · {selected.zone} · {formatDateShort(selected.date)} {selected.time}
                  </div>
                </div>
                <span className={`proto-badge ${STATUS_BADGE[selected.status]}`}>
                  {STATUS_LABELS[selected.status]}
                </span>
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#faf4f0',
                  border: '1px solid var(--line)',
                  fontSize: 12.5,
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                }}
              >
                <span>Subtotal: <b>{formatCurrencyRD(selected.subtotalAmount)}</b></span>
                <span>ITBIS (18%): <b>{formatCurrencyRD(selected.itbisAmount)}</b></span>
                <span>Total: <b>{formatCurrencyRD(selected.totalAmount)}</b></span>
                <span>Comisión: <b>{formatCurrencyRD(selected.commissionAmount)}</b></span>
              </div>

              {canCancelSelected && (
                <button
                  className="tbtn dg"
                  onClick={() => {
                    setCancelReason('');
                    setCancelDialogOpen(true);
                  }}
                >
                  ✕ Cancelar por intervención (reembolso 100%)
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onCancel={() => setCancelDialogOpen(false)}
        onConfirm={handleConfirmInterventionCancel}
        title={`¿Cancelar reserva ${selected?.id ?? ''} por intervención?`}
        description="Esta acción cancelará la reserva y emitirá un reembolso del 100% al cliente. Debes indicar el motivo."
        confirmLabel="Confirmar cancelación (100% reembolso)"
        variant="danger"
        isLoading={cancelling}
      >
        <div style={{ marginTop: 10 }}>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Motivo de intervención administrativa (obligatorio)"
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 8,
              border: '1px solid var(--line)',
              fontSize: 12.5,
            }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default AdminBookingsPage;
