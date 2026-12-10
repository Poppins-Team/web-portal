import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import type { BookingDetail } from '@/types';
import { formatCurrencyRD, formatDateDO, formatDateTime } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { horaSD } from '@/utils/dates';
import { useUIStore } from '@/store/uiStore';
import { useSoloLectura } from '@/store/authStore';
import { useRefresco } from '@/hooks/useRefresco';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorDetalle } from '@/components/ui/ErrorDetalle';

/**
 * Detalle de reserva
 * - El avance operativo (en camino, en ejecución, completada) lo registra el personal en la app móvil.
 * - El selector de personal ofrece solo `personalSugerido` (verificado, activo, disponible y libre).
 * - Subtotal, ITBIS, comisión y neto vienen de la API; el portal no calcula montos.
 * - Reasignar se ofrece mientras la reserva siga confirmada, haya confirmado o no la recepción el
 *   personal (DEC-03). Si la API la rechaza (409), se muestra su motivo.
 * - Una reserva marcada por el servidor para revisión (DEC-06) muestra el aviso con el motivo.
 */
export const BookingDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useUIStore();
  const soloLectura = useSoloLectura();

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [reassignReason, setReassignReason] = useState('');
  const [cancelReason, setCancelReason] = useState('Falta de personal disponible para la franja horaria');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDetail = useCallback(
    async (silencioso = false) => {
      if (!id) return;
      try {
        if (!silencioso) setLoading(true);
        const data = await bookingRepository.getById(id);
        setBooking(data);
        setLoadError(null);
        setSelectedStaffId((actual) =>
          data.suggestedStaff.some((p) => p.id === actual) ? actual : (data.suggestedStaff[0]?.id ?? '')
        );
      } catch (err) {
        if (!silencioso) setLoadError(err);
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useRefresco(() => void loadDetail(true));

  if (loading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (loadError || !booking) {
    return (
      <ErrorDetalle
        error={loadError}
        entidad="Reserva"
        onRetry={() => void loadDetail()}
        onBack={() => navigate('/empresa/reservas')}
        backLabel="Volver a la bandeja de reservas"
      />
    );
  }

  const reassigning = Boolean(booking.assignedStaffId);
  // DEC-03: se asigna o reasigna mientras la reserva siga confirmada (antes de que el personal salga).
  const canAssign = booking.status === 'confirmada' && !soloLectura;

  const handleAssignStaff = async () => {
    if (!selectedStaffId) {
      setErrorMsg('Selecciona una trabajadora de las sugeridas para esta reserva.');
      return;
    }
    if (reassigning && !reassignReason.trim()) {
      setErrorMsg('Indica el motivo de la reasignación.');
      return;
    }
    setErrorMsg(null);
    setAssigning(true);
    try {
      const updated = reassigning
        ? await bookingRepository.reassignStaff(booking.id, selectedStaffId, reassignReason)
        : await bookingRepository.assignStaff(booking.id, selectedStaffId);
      setBooking(updated);
      setReassignReason('');
      addToast({
        title: reassigning ? 'Personal reasignado' : 'Personal asignado',
        description: `Se asignó a ${updated.assignedStaffName} para atender la reserva ${booking.code}.`,
        type: 'success',
      });
    } catch (err: unknown) {
      // El 409 trae el motivo en español (p. ej. "Solo se reasigna una reserva confirmada…").
      const msg = getErrorMessage(err, reassigning ? 'No se pudo reasignar el personal.' : 'No se pudo asignar el personal.');
      setErrorMsg(reassigning ? `No se pudo reasignar: ${msg}` : msg);
      void loadDetail(true);
      addToast({ title: 'Error de asignación', description: msg, type: 'error' });
    } finally {
      setAssigning(false);
    }
  };

  const handleConfirmCancelNoStaff = async () => {
    setErrorMsg(null);
    setCancelling(true);
    try {
      const updated = await bookingRepository.cancelNoStaff(booking.id, cancelReason);
      setBooking(updated);
      setCancelDialogOpen(false);
      addToast({
        title: 'Reserva cancelada',
        description: `La reserva ${booking.code} fue cancelada por falta de personal.`,
        type: 'warning',
      });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'No se pudo cancelar la reserva');
      setErrorMsg(msg);
      setCancelDialogOpen(false);
      addToast({ title: 'Operación no permitida', description: msg, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  // Línea de tiempo con las fechas que trae el contrato (no hay lista de eventos).
  const timeline = [
    { label: 'Personal asignado', at: booking.assignedAt },
    { label: 'Recepción confirmada por el personal', at: booking.receptionConfirmedAt },
    { label: 'Llegada al hogar', at: booking.arrivedAt },
    { label: 'Inicio del servicio', at: booking.startedAt },
  ].filter((e): e is { label: string; at: string } => Boolean(e.at));

  const { address, breakdown, payment } = booking;

  return (
    <div className="proto-pane" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          className="tbtn"
          onClick={() => navigate('/empresa/reservas')}
          style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
        >
          ← Volver a reservas
        </button>
        <span className="proto-muted" style={{ fontSize: '12px' }}>
          / Reservas / <strong style={{ color: 'var(--wine)' }}>{booking.code}</strong>
        </span>
      </div>

      <div
        className="proto-card"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '22px', fontWeight: 700, color: 'var(--wine)' }}>
              {booking.code}
            </span>
            <span style={{ color: 'var(--sub)' }}>·</span>
            <span className={"proto-badge " + STATUS_BADGE[booking.status]}>{STATUS_LABELS[booking.status]}</span>
            {payment && (
              <>
                <span style={{ color: 'var(--sub)' }}>·</span>
                <span className="proto-badge b-ok">Pago: {payment.status}</span>
              </>
            )}
          </div>
          <div className="proto-muted" style={{ marginTop: '4px' }}>
            El avance operativo (en camino, en ejecución y completada) se registra desde la app del personal.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {booking.status === 'confirmada' && !soloLectura && (
            <button className="tbtn dg" disabled={cancelling} onClick={() => setCancelDialogOpen(true)}>
              ✕ Cancelar por falta de personal
            </button>
          )}
        </div>
      </div>

      {booking.requiresReview && (
        <div
          role="status"
          style={{ padding: '12px 16px', background: '#fdf3e0', color: 'var(--warn)', borderRadius: '12px', fontSize: '12px', border: '1px solid #f9e2b8' }}
        >
          <b>Requiere revisión.</b> {booking.reviewReason ?? 'Poppins marcó esta reserva para revisión.'}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            background: '#fbe7e7',
            color: 'var(--red)',
            borderRadius: '12px',
            fontSize: '12px',
            border: '1px solid #f2c9c9',
          }}
        >
          {errorMsg}
        </div>
      )}

      <div className="proto-grid2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Detalle del servicio contratado</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', fontSize: '12px' }}>
              <div style={{ background: '#faf4f0', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>Servicio</span>
                <b style={{ color: 'var(--wine)', fontSize: '14px' }}>{booking.serviceName}</b>
                {booking.rooms !== null && (
                  <span className="proto-muted" style={{ display: 'block', marginTop: '2px' }}>
                    Habitaciones: {booking.rooms}
                  </span>
                )}
              </div>

              <div style={{ background: '#faf4f0', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Total (incl. ITBIS)
                </span>
                <b style={{ color: 'var(--red)', fontSize: '15px' }}>{formatCurrencyRD(booking.totalAmount)}</b>
              </div>

              <div style={{ background: '#faf4f0', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Fecha y hora programada
                </span>
                <b style={{ color: 'var(--ink)' }}>
                  {formatDateDO(booking.date)} · {booking.time}
                </b>
                <span className="proto-muted" style={{ display: 'block', marginTop: '2px' }}>
                  Cupo: {horaSD(booking.slot.start)} – {horaSD(booking.slot.end)}
                </span>
              </div>

              <div style={{ background: '#faf4f0', padding: '12px 14px', borderRadius: '12px', border: '1px solid var(--line)' }}>
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>Ubicación</span>
                <b style={{ color: 'var(--ink)' }}>{address.alias ?? address.sector}</b>
                <span className="proto-muted" style={{ display: 'block', marginTop: '2px' }}>
                  {[address.street, address.sector, address.city].filter(Boolean).join(', ')}
                </span>
                {address.latitude !== null && address.longitude !== null && (
                  <a
                    href={"https://www.google.com/maps?q=" + address.latitude + "," + address.longitude}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--red)', fontSize: '11.5px', fontWeight: 600 }}
                  >
                    Ver en el mapa
                  </a>
                )}
              </div>
            </div>

            {booking.notes && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 14px',
                  background: '#fdf3e0',
                  border: '1px solid #f9e2b8',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: 'var(--ink)',
                }}
              >
                <b style={{ color: 'var(--warn)', display: 'block', marginBottom: '2px' }}>
                  Instrucciones especiales del hogar:
                </b>
                <p style={{ margin: 0 }}>{booking.notes}</p>
              </div>
            )}

            {booking.cancelReason && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 14px',
                  background: '#fbe7e7',
                  border: '1px solid #f2c9c9',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              >
                <b style={{ color: 'var(--red)', display: 'block', marginBottom: '2px' }}>Motivo de cancelación:</b>
                <p style={{ margin: 0 }}>{booking.cancelReason}</p>
              </div>
            )}
          </div>

          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Cronología</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {timeline.length === 0 ? (
                <div className="proto-muted" style={{ fontSize: '12px' }}>
                  Aún no hay hitos registrados para esta reserva.
                </div>
              ) : (
                timeline.map((evt, index) => (
                  <div
                    key={evt.label}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      fontSize: '12px',
                      paddingBottom: '8px',
                      borderBottom: index < timeline.length - 1 ? '1px solid var(--line)' : 'none',
                    }}
                  >
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--red)', marginTop: '5px', flexShrink: 0 }} />
                    <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span style={{ fontWeight: 500, color: 'var(--ink)' }}>{evt.label}</span>
                      <span style={{ fontSize: '10.5px', color: 'var(--sub)' }}>{formatDateTime(evt.at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Asignar personal</div>
            </div>
            {booking.assignedStaffName ? (
              <div style={{ padding: '12px 14px', background: '#eafaf0', border: '1px solid #ccefd9', borderRadius: '12px', marginBottom: '14px' }}>
                <span style={{ fontSize: '11px', color: 'var(--ok)', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                  Especialista asignado:
                </span>
                <b style={{ color: 'var(--ink)', fontSize: '14px' }}>{booking.assignedStaffName}</b>
                {booking.status === 'confirmada' && (
                  <span className="proto-muted" style={{ display: 'block', marginTop: 4 }}>
                    {booking.receptionConfirmedAt ? 'Confirmó la recepción.' : 'Aún no confirma la recepción.'} Puedes
                    reasignarla mientras la reserva siga confirmada.
                  </span>
                )}
              </div>
            ) : (
              booking.status === 'confirmada' && (
                <div style={{ padding: '12px 14px', background: '#fdf3e0', border: '1px solid #f9e2b8', borderRadius: '12px', marginBottom: '14px', fontSize: '12px', color: 'var(--warn)' }}>
                  Reserva sin asignar.
                </div>
              )
            )}

            {canAssign && booking.suggestedStaff.length === 0 && (
              <div className="proto-muted" style={{ fontSize: '12px' }}>
                No hay personal compatible para esta reserva. Si no puedes atenderla, cancélala por falta de personal.
              </div>
            )}

            {canAssign && booking.suggestedStaff.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                    Personal sugerido
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--line)', background: '#fff', font: 'inherit', fontSize: '12.5px', color: 'var(--ink)' }}
                  >
                    {booking.suggestedStaff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {reassigning && (
                  <div>
                    <label style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--sub)', display: 'block', marginBottom: '6px' }}>
                      Motivo de la reasignación
                    </label>
                    <input
                      type="text"
                      value={reassignReason}
                      onChange={(e) => setReassignReason(e.target.value)}
                      placeholder="Ej. Reajuste de ruta"
                      style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--line)', font: 'inherit', fontSize: '12.5px' }}
                    />
                  </div>
                )}

                <button
                  className="tbtn pri"
                  onClick={handleAssignStaff}
                  disabled={assigning}
                  style={{ width: '100%', padding: '10px 14px', fontSize: '12.5px' }}
                >
                  {assigning ? 'Guardando…' : reassigning ? 'Reasignar personal' : 'Asignar personal'}
                </button>
              </div>
            )}
          </div>

          <div className="proto-card" style={{ background: 'linear-gradient(180deg, var(--wine), #380006)', color: '#fff', border: 'none' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--peach)', marginBottom: '12px' }}>
              Desglose financiero
            </div>

            <FilaDesglose label="Precio del servicio:" value={formatCurrencyRD(breakdown.categoryPrice)} />
            {breakdown.extras.map((e) => (
              <FilaDesglose key={e.name} label={"+ " + e.name + ":"} value={formatCurrencyRD(e.price)} />
            ))}
            <FilaDesglose label="Subtotal:" value={formatCurrencyRD(breakdown.subtotal)} />
            <FilaDesglose label="ITBIS:" value={formatCurrencyRD(breakdown.itbis)} />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12.5px',
                margin: '4px 0 10px',
                paddingBottom: '8px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#fff',
              }}
            >
              <span>Total cobrado al hogar:</span>
              <b style={{ fontFamily: 'monospace' }}>{formatCurrencyRD(breakdown.total)}</b>
            </div>

            {payment ? (
              <>
                <FilaDesglose label="Comisión Poppins:" value={"-" + formatCurrencyRD(payment.commission)} />
                {payment.refunded > 0 && (
                  <FilaDesglose label="Reembolsado al hogar:" value={"-" + formatCurrencyRD(payment.refunded)} />
                )}
                <div
                  style={{
                    borderTop: '1px solid rgba(255, 255, 255, 0.15)',
                    paddingTop: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '14px',
                    fontWeight: 700,
                  }}
                >
                  <span>Neto a liquidar:</span>
                  <span style={{ color: 'var(--tang2)', fontFamily: 'monospace' }}>{formatCurrencyRD(payment.net)}</span>
                </div>
              </>
            ) : (
              <div style={{ fontSize: '12px', color: '#f0dcd8' }}>Esta reserva todavía no tiene un pago registrado.</div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onCancel={() => setCancelDialogOpen(false)}
        onConfirm={handleConfirmCancelNoStaff}
        title="¿Cancelar reserva por falta de personal?"
        description={"La reserva " + booking.code + " pasará a estado cancelada y se reembolsará al hogar. Motivo: " + cancelReason + "."}
        confirmLabel="Sí, cancelar reserva"
        cancelLabel="Volver"
        variant="danger"
        isLoading={cancelling}
      >
        <div style={{ marginTop: 10 }}>
          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: 4 }}>
            Motivo de cancelación
          </label>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--line)', fontSize: '12.5px' }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

const FilaDesglose: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px', color: '#f0dcd8' }}>
    <span>{label}</span>
    <b style={{ fontFamily: 'monospace' }}>{value}</b>
  </div>
);

export default BookingDetailView;
