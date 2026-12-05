import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingRepository, staffRepository } from '@/repositories';
import { Booking, Staff } from '@/types';
import { formatCurrencyRD, formatDateDO } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { useUIStore } from '@/store/uiStore';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

/**
 * W04 · Detalle de reserva
 * - El avance operativo (en_camino, en_ejecucion, completada) lo registra el personal en la app móvil.
 * - El portal solo muestra el estado, permite asignar/reasignar personal aprobado y cancelar por falta de personal.
 * - Subtotal, ITBIS (18%), total, comisión y neto vienen directamente de la API (sin cálculos en el front).
 */
export const BookingDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [verifiedStaffList, setVerifiedStaffList] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [reassignReason, setReassignReason] = useState('');
  const [cancelReason, setCancelReason] = useState('Falta de personal disponible para la franja horaria');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadDetail() {
      if (!id) return;
      try {
        setLoading(true);
        const [bookingData, staffData] = await Promise.all([
          bookingRepository.getById(id),
          staffRepository.getVerifiedStaff(),
        ]);
        setBooking(bookingData);
        setVerifiedStaffList(staffData);
        if (bookingData?.assignedStaffId) {
          setSelectedStaffId(bookingData.assignedStaffId);
        } else if (staffData.length > 0) {
          setSelectedStaffId(staffData[0].id);
        }
      } finally {
        setLoading(false);
      }
    }
    loadDetail();
  }, [id]);

  if (loading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (!booking) {
    return (
      <div className="proto-pane">
        <div className="proto-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h2 style={{ fontSize: '18px', color: 'var(--wine)', fontWeight: 700, marginBottom: '8px' }}>
            Reserva no encontrada
          </h2>
          <p className="proto-muted" style={{ marginBottom: '18px' }}>
            No se encontró ninguna reserva registrada con el identificador "{id}".
          </p>
          <button className="tbtn pri" onClick={() => navigate('/empresa/reservas')}>
            Volver a la bandeja de reservas
          </button>
        </div>
      </div>
    );
  }

  const handleAssignStaff = async () => {
    if (!selectedStaffId) {
      setErrorMsg('Selecciona un miembro del personal con verificación aprobada.');
      return;
    }
    setErrorMsg(null);
    setAssigning(true);
    try {
      const updated = await bookingRepository.assignStaff(
        booking.id,
        selectedStaffId,
        booking.assignedStaffId ? reassignReason : undefined
      );
      setBooking(updated);
      setReassignReason('');
      addToast({
        title: booking.assignedStaffId ? 'Personal reasignado' : 'Personal asignado',
        description: `Se asignó a ${updated.assignedStaffName} para atender la reserva ${booking.id}.`,
        type: 'success',
      });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'Error al asignar personal');
      setErrorMsg(msg);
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
        description: `La reserva ${booking.id} fue cancelada por falta de personal.`,
        type: 'warning',
      });
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'No se pudo cancelar la reserva');
      setErrorMsg(msg);
      addToast({ title: 'Operación no permitida', description: msg, type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  const canAssign = booking.status === 'confirmada';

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
          / Reservas / <strong style={{ color: 'var(--wine)' }}>{booking.id}</strong>
        </span>
      </div>

      {/* Cabecera Principal */}
      <div
        className="proto-card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: '22px',
                fontWeight: 700,
                color: 'var(--wine)',
              }}
            >
              {booking.id}
            </span>
            <span style={{ color: 'var(--sub)' }}>·</span>
            <span className={`proto-badge ${STATUS_BADGE[booking.status]}`}>
              {STATUS_LABELS[booking.status]}
            </span>
            {booking.paymentApproved && (
              <>
                <span style={{ color: 'var(--sub)' }}>·</span>
                <span className="proto-badge b-ok">✓ Pago aprobado</span>
              </>
            )}
          </div>
          <div className="proto-muted" style={{ marginTop: '4px' }}>
            Registrada el {formatDateDO(booking.createdAt)} · El avance operativo (en camino, en ejecución y completada) se registra desde la app del personal.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {booking.status === 'confirmada' && (
            <button
              className="tbtn dg"
              disabled={cancelling}
              onClick={() => setCancelDialogOpen(true)}
            >
              ✕ Cancelar por falta de personal
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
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

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '12px',
                fontSize: '12px',
              }}
            >
              <div
                style={{
                  background: '#faf4f0',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                }}
              >
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Servicio
                </span>
                <b style={{ color: 'var(--wine)', fontSize: '14px' }}>{booking.serviceName}</b>
                <span className="proto-muted" style={{ display: 'block', marginTop: '2px' }}>
                  Duración: {booking.durationHours} horas
                </span>
              </div>

              <div
                style={{
                  background: '#faf4f0',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                }}
              >
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Total cobrado (incl. ITBIS)
                </span>
                <b style={{ color: 'var(--red)', fontSize: '15px' }}>
                  {formatCurrencyRD(booking.totalAmount)}
                </b>
                <span className="proto-badge b-ok" style={{ display: 'inline-block', marginTop: '4px' }}>
                  ✓ Pago registrado
                </span>
              </div>

              <div
                style={{
                  background: '#faf4f0',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                }}
              >
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Fecha y hora programada
                </span>
                <b style={{ color: 'var(--ink)' }}>
                  {formatDateDO(booking.date)} · {booking.time}
                </b>
              </div>

              <div
                style={{
                  background: '#faf4f0',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--line)',
                }}
              >
                <span className="proto-muted" style={{ display: 'block', marginBottom: '2px' }}>
                  Cliente y ubicación
                </span>
                <b style={{ color: 'var(--ink)' }}>{booking.customerName}</b>
                <span className="proto-muted" style={{ display: 'block', marginTop: '2px' }}>
                  {booking.address} ({booking.zone})
                </span>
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
          </div>

          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Cronología y registro de eventos</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {booking.events.length === 0 ? (
                <div className="proto-muted" style={{ fontSize: '12px' }}>
                  Sin eventos adicionales registrados.
                </div>
              ) : (
                booking.events.map((evt, index) => (
                  <div
                    key={evt.id || index}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      fontSize: '12px',
                      paddingBottom: '8px',
                      borderBottom: index < booking.events.length - 1 ? '1px solid var(--line)' : 'none',
                    }}
                  >
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: 'var(--red)',
                        marginTop: '5px',
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '10.5px',
                          color: 'var(--sub)',
                        }}
                      >
                        <span>{evt.actor}</span>
                        <span>{new Date(evt.timestamp).toLocaleString('es-DO')}</span>
                      </div>
                      <p style={{ margin: '2px 0 0', fontWeight: 500, color: 'var(--ink)' }}>
                        {evt.note}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Asignación de Personal + Desglose Financiero */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="proto-card">
            <div className="cardhead">
              <div className="t">Asignar personal</div>
            </div>
            {booking.assignedStaffName ? (
              <div
                style={{
                  padding: '12px 14px',
                  background: '#eafaf0',
                  border: '1px solid #ccefd9',
                  borderRadius: '12px',
                  marginBottom: '14px',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    color: 'var(--ok)',
                    fontWeight: 600,
                    display: 'block',
                    marginBottom: '2px',
                  }}
                >
                  Especialista asignado:
                </span>
                <b style={{ color: 'var(--ink)', fontSize: '14px' }}>
                  {booking.assignedStaffName}
                </b>
              </div>
            ) : (
              <div
                style={{
                  padding: '12px 14px',
                  background: '#fdf3e0',
                  border: '1px solid #f9e2b8',
                  borderRadius: '12px',
                  marginBottom: '14px',
                  fontSize: '12px',
                  color: 'var(--warn)',
                }}
              >
                ⚠️ Reserva sin asignar. Asigna personal con verificación aprobada.
              </div>
            )}

            {canAssign && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 600,
                      color: 'var(--sub)',
                      display: 'block',
                      marginBottom: '6px',
                    }}
                  >
                    Seleccionar personal aprobado
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '10px',
                      border: '1px solid var(--line)',
                      background: '#fff',
                      font: 'inherit',
                      fontSize: '12.5px',
                      color: 'var(--ink)',
                    }}
                  >
                    {verifiedStaffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} · Aprobada ({s.zone})
                      </option>
                    ))}
                  </select>
                </div>

                {booking.assignedStaffId && (
                  <div>
                    <label
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: 'var(--sub)',
                        display: 'block',
                        marginBottom: '6px',
                      }}
                    >
                      Motivo de reasignación (opcional)
                    </label>
                    <input
                      type="text"
                      value={reassignReason}
                      onChange={(e) => setReassignReason(e.target.value)}
                      placeholder="Ej. Reajuste de ruta"
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--line)',
                        font: 'inherit',
                        fontSize: '12.5px',
                      }}
                    />
                  </div>
                )}

                <button
                  className="tbtn pri"
                  onClick={handleAssignStaff}
                  disabled={assigning || verifiedStaffList.length === 0}
                  style={{ width: '100%', padding: '10px 14px', fontSize: '12.5px' }}
                >
                  {assigning
                    ? 'Guardando…'
                    : booking.assignedStaffId
                      ? 'Reasignar personal'
                      : 'Asignar personal'}
                </button>
              </div>
            )}
          </div>

          {/* Tarjeta Desglose Financiero (montos entregados por la API) */}
          <div
            className="proto-card"
            style={{
              background: 'linear-gradient(180deg, var(--wine), #380006)',
              color: '#fff',
              border: 'none',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                color: 'var(--peach)',
                marginBottom: '12px',
              }}
            >
              Desglose financiero
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                marginBottom: '8px',
                color: '#f0dcd8',
              }}
            >
              <span>Subtotal servicio:</span>
              <b style={{ fontFamily: 'monospace' }}>{formatCurrencyRD(booking.subtotalAmount)}</b>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                marginBottom: '8px',
                color: '#f0dcd8',
              }}
            >
              <span>ITBIS (18%):</span>
              <b style={{ fontFamily: 'monospace' }}>{formatCurrencyRD(booking.itbisAmount)}</b>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12.5px',
                marginBottom: '10px',
                paddingBottom: '8px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#fff',
              }}
            >
              <span>Total cobrado al hogar:</span>
              <b style={{ fontFamily: 'monospace' }}>{formatCurrencyRD(booking.totalAmount)}</b>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                marginBottom: '12px',
                color: '#f0dcd8',
              }}
            >
              <span>Comisión Poppins (sobre subtotal):</span>
              <b style={{ fontFamily: 'monospace' }}>-{formatCurrencyRD(booking.commissionAmount)}</b>
            </div>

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
              <span style={{ color: 'var(--tang2)', fontFamily: 'monospace' }}>
                {formatCurrencyRD(booking.netAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={cancelDialogOpen}
        onCancel={() => setCancelDialogOpen(false)}
        onConfirm={handleConfirmCancelNoStaff}
        title="¿Cancelar reserva por falta de personal?"
        description={`La reserva ${booking.id} pasará a estado cancelada y se procesará el reembolso al cliente. Motivo registrado: "${cancelReason}".`}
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
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              fontSize: '12.5px',
            }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default BookingDetailView;
