import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import { Booking, BookingStatus } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { Drawer } from '@/components/ui/Drawer';
import { formatCurrencyRD, formatDateShort, formatDateTime } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { showToast } from '@/utils/toast';
import { adminTicketRepo } from '../services';
import { useAdminAuthStore } from '../store';

/**
 * A06 · Supervisión de reservas (/admin/reservas)
 * Consulta servicio, cliente, empresa, pago y cronología sin reemplazar el flujo empresarial
 * ni forzar estados/cobros. Permite escalar una incidencia asociada.
 */
export const AdminBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user: admin } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [statusFilter, setStatusFilter] = useState<'TODAS' | BookingStatus>('TODAS');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [incidentSubject, setIncidentSubject] = useState('');
  const [escalating, setEscalating] = useState(false);

  useEffect(() => {
    bookingRepository
      .list()
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return bookings.filter((b) => {
      if (statusFilter !== 'TODAS' && b.status !== statusFilter) return false;
      if (
        q &&
        !`${b.id} ${b.customerName} ${b.serviceName} ${b.zone} ${b.assignedStaffName ?? ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, statusFilter, search]);

  const handleEscalate = async () => {
    if (!admin || !selected) return;
    if (!incidentSubject.trim()) {
      showToast('Describe la incidencia antes de escalar el caso.', 'warning');
      return;
    }
    setEscalating(true);
    try {
      const ticket = await adminTicketRepo.createFromBooking(
        admin,
        selected.id,
        selected.customerName,
        'Hogar Claro (demo)',
        incidentSubject
      );
      setIncidentSubject('');
      showToast(`Incidencia escalada como ticket ${ticket.id}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo escalar la incidencia.', 'error');
    } finally {
      setEscalating(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODAS', 'CONFIRMADA', 'EN_CAMINO', 'EN_EJECUCION', 'COMPLETADA', 'CANCELADA'] as const).map(
          (st) => (
            <div
              key={st}
              className={`fchip ${statusFilter === st ? 'on' : ''}`}
              onClick={() => setStatusFilter(st)}
              role="button"
              tabIndex={0}
            >
              {st === 'TODAS' ? `Todas · ${bookings.length}` : STATUS_LABELS[st]}
            </div>
          )
        )}
        <div className="search" style={{ marginLeft: 'auto', width: '230px' }}>
          <span>🔎</span>
          <input
            placeholder="Reserva, cliente o zona…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar reservas"
          />
        </div>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div className="proto-muted" style={{ padding: '6px 12px 10px' }}>
          Vista de supervisión: la empresa asigna personal verificado y opera estados; el backoffice no fuerza estados ni altera pagos.
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Reserva</th>
              <th>Empresa</th>
              <th>Cliente</th>
              <th>Servicio</th>
              <th>Fecha</th>
              <th>Pago</th>
              <th>Estado</th>
              <th style={{ textAlign: 'right' }}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay reservas que coincidan con los filtros.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="clickable" onClick={() => setSelected(b)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.id}</b>
                  </td>
                  <td>Hogar Claro (demo)</td>
                  <td>
                    <div>{b.customerName}</div>
                    <div className="proto-muted" style={{ fontSize: '11px' }}>{b.zone}</div>
                  </td>
                  <td>{b.serviceName}</td>
                  <td>
                    {formatDateShort(b.date)}
                    <div className="proto-muted" style={{ fontSize: '10.5px' }}>{b.time}</div>
                  </td>
                  <td>
                    <b>{formatCurrencyRD(b.totalAmount)}</b>
                    <div>
                      <span className={`proto-badge ${b.paymentApproved ? 'b-ok' : 'b-gray'}`}>
                        {b.paymentApproved ? 'Aprobado' : 'Sin cobro'}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>
                      {STATUS_LABELS[b.status]}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="tbtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(b);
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
        title={selected ? `Supervisión · ${selected.id}` : 'Detalle de reserva'}
        description="Consulta de evidencia financiera y cronología de estados (sin cobro ni alteración forzada)."
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className={`proto-badge ${STATUS_BADGE[selected.status]}`}>
                {STATUS_LABELS[selected.status]}
              </span>
              <span className={`proto-badge ${selected.paymentApproved ? 'b-ok' : 'b-gray'}`}>
                {selected.paymentApproved ? '✓ Pago aprobado (simulado)' : 'Pago no vigente'}
              </span>
            </div>

            <div className="proto-card" style={{ padding: '14px', fontSize: '12.5px', lineHeight: 1.7 }}>
              <div><b>Cliente:</b> {selected.customerName}</div>
              <div><b>Servicio:</b> {selected.serviceName} ({selected.durationHours}h)</div>
              <div><b>Zona:</b> {selected.zone}</div>
              <div><b>Fecha:</b> {formatDateShort(selected.date)} · {selected.time}</div>
              <div><b>Personal asignado:</b> {selected.assignedStaffName || 'Sin asignar'}</div>
              <div><b>Importe congelado (RN-07):</b> {formatCurrencyRD(selected.totalAmount)}</div>
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: 'var(--wine)' }}>
                Cronología de estados ({selected.events.length})
              </div>
              {selected.events.length === 0 ? (
                <p className="proto-muted">Sin eventos registrados.</p>
              ) : (
                selected.events.map((ev) => (
                  <div key={ev.id} className="rev">
                    <div className="h">
                      <span className="nm">{ev.newStatus}</span>
                      <span className="dt">{formatDateTime(ev.timestamp)}</span>
                    </div>
                    <p>{ev.note}</p>
                    <div className="dt">Actor: {ev.actor}</div>
                  </div>
                ))
              )}
            </div>

            <div className="proto-card" style={{ padding: '14px' }}>
              <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: 'var(--wine)' }}>
                Escalar incidencia asociada
              </div>
              <input
                type="text"
                value={incidentSubject}
                onChange={(e) => setIncidentSubject(e.target.value)}
                placeholder="Ej. Retraso reportado o reclamo del cliente…"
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
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="tbtn dg" disabled={escalating} onClick={handleEscalate}>
                  Escalar a Soporte
                </button>
                <button className="tbtn" onClick={() => navigate('/admin/soporte')}>
                  Ir a Tickets
                </button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};

export default AdminBookingsPage;
