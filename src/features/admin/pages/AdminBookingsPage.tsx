import React, { useCallback, useEffect, useState } from 'react';
import { formatCurrencyRD, formatDateShort, formatDateTime } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { fechaSD, horaSD } from '@/utils/dates';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { adminBookingRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import type { AdminBookingDetail, AdminBookingStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

const ESTADOS: { valor: '' | AdminBookingStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas' },
  { valor: 'agendada', etiqueta: STATUS_LABELS.agendada },
  { valor: 'confirmada', etiqueta: STATUS_LABELS.confirmada },
  { valor: 'en_camino', etiqueta: STATUS_LABELS.en_camino },
  { valor: 'en_ejecucion', etiqueta: STATUS_LABELS.en_ejecucion },
  { valor: 'completada', etiqueta: STATUS_LABELS.completada },
  { valor: 'cancelada', etiqueta: STATUS_LABELS.cancelada },
];

/**
 * A06 · Supervisión de reservas (/admin/reservas). Filtros del servidor (estado, código, empresa y
 * rango de fechas), paginación de 25 y detalle completo desde `GET /admin/reservas/{id}`. Se
 * actualiza al volver a la pestaña y cada 60 s. "Cancelar por intervención" (operaciones /
 * superadmin) deja que el servidor calcule el reembolso y lo muestra.
 */
export const AdminBookingsPage: React.FC = () => {
  const { user: actor } = useAdminAuthStore();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | AdminBookingStatus;
  const codigo = url.get('codigo');
  const idEmpresa = url.get('idEmpresa');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const [busqueda, setBusqueda] = useState(codigo);

  const lista = useListaServidor(
    () =>
      adminBookingRepo.list({
        estado: estado || undefined,
        codigo: codigo || undefined,
        idEmpresa: idEmpresa || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `${estado}|${codigo}|${idEmpresa}|${desde}|${hasta}|${url.pagina}`,
    true
  );

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<AdminBookingDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const canCancel = actor ? hasPermission(actor.role, 'bookings:cancel') : false;

  const loadDetail = useCallback(async (id: string) => {
    if (!id) {
      setDetail(null);
      return;
    }
    try {
      setDetailError(null);
      setDetail(await adminBookingRepo.getById(id));
    } catch (err) {
      setDetailError(err);
    }
  }, []);

  useEffect(() => {
    if (!selectedId && lista.data?.items[0]) setSelectedId(lista.data.items[0].id);
  }, [lista.data, selectedId]);

  useEffect(() => {
    void loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const handleConfirmInterventionCancel = async () => {
    if (!detail) return;
    setCancelling(true);
    try {
      const res = await adminBookingRepo.cancelByIntervention(detail.id, cancelReason);
      setCancelDialogOpen(false);
      setCancelReason('');
      showToast(
        `Reserva ${detail.code} cancelada por intervención. Reembolso: ${formatCurrencyRD(res.refundRD)}.`,
        'warning'
      );
      await Promise.all([lista.recargar(), loadDetail(detail.id)]);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo cancelar la reserva.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const puedeCancelar = canCancel && detail && detail.status !== 'completada' && detail.status !== 'cancelada';

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <Chips opciones={ESTADOS} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined })} />
      </div>
      <div className="filterbar" style={{ alignItems: 'center' }}>
        <form
          className="search"
          style={{ width: 220 }}
          onSubmit={(e) => {
            e.preventDefault();
            url.set({ codigo: busqueda.trim() || undefined });
          }}
        >
          <span>🔎</span>
          <input
            placeholder="Código de reserva…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar por código de reserva"
          />
        </form>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Desde
          <input type="date" value={desde} onChange={(e) => url.set({ desde: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
        </label>
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          Hasta
          <input type="date" value={hasta} onChange={(e) => url.set({ hasta: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
        </label>
        {idEmpresa && (
          <button className="tbtn" onClick={() => url.set({ idEmpresa: undefined })}>
            Quitar filtro de empresa ✕
          </button>
        )}
      </div>

      <div className="proto-grid2">
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <EstadoLista
            data={lista.data}
            loading={lista.loading}
            error={lista.error}
            onRetry={lista.recargar}
            fallback="No se pudieron cargar las reservas."
            vacio="No hay reservas con estos filtros."
            onPagina={url.setPagina}
          >
            {(items) => (
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Reserva</th>
                    <th>Empresa</th>
                    <th>Servicio</th>
                    <th>Fecha</th>
                    <th>Total</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((b) => (
                    <tr
                      key={b.id}
                      className="clickable"
                      onClick={() => setSelectedId(b.id)}
                      style={{ background: selectedId === b.id ? '#fdf6f2' : undefined }}
                    >
                      <td style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--red)' }}>{b.code}</td>
                      <td>{b.companyName}</td>
                      <td>
                        {b.category}
                        <div className="proto-muted" style={{ fontSize: 11 }}>
                          {b.sector}
                        </div>
                      </td>
                      <td>
                        {formatDateShort(fechaSD(b.dateTime))} {horaSD(b.dateTime)}
                      </td>
                      <td>
                        <b>{formatCurrencyRD(b.totalRD)}</b>
                      </td>
                      <td>
                        <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </EstadoLista>
        </div>

        <div className="proto-card" style={{ alignSelf: 'start' }}>
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar la reserva.')} onRetry={() => loadDetail(selectedId)} />
          ) : !selectedId ? (
            <p className="proto-muted">Selecciona una reserva para ver detalles.</p>
          ) : !detail ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="cardhead" style={{ marginBottom: 0 }}>
                <div>
                  <div className="t">
                    {detail.code} · {detail.category}
                  </div>
                  <div className="proto-muted">
                    {detail.companyName} · {detail.address.sector} · {formatDateShort(fechaSD(detail.dateTime))} {horaSD(detail.dateTime)}
                  </div>
                </div>
                <span className={`proto-badge ${STATUS_BADGE[detail.status]}`}>{STATUS_LABELS[detail.status]}</span>
              </div>

              <div className="proto-muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
                {[detail.address.street, detail.address.sector, detail.address.city].filter(Boolean).join(', ')}
                {detail.rooms !== null ? ` · ${detail.rooms} habitaciones` : ''}
                {detail.notes ? <div>Notas: {detail.notes}</div> : null}
                {detail.cancelReason ? <div>Motivo de cancelación: {detail.cancelReason}</div> : null}
                <div>Personal: {detail.staff ? detail.staff.name : 'Sin asignar'}</div>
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
                <span>
                  Servicio base: <b>{formatCurrencyRD(detail.breakdown.categoryRD)}</b>
                </span>
                {detail.breakdown.addons.map((a) => (
                  <span key={a.name}>
                    {a.name}: <b>{formatCurrencyRD(a.priceRD)}</b>
                  </span>
                ))}
                <span>
                  Subtotal: <b>{formatCurrencyRD(detail.breakdown.subtotalRD)}</b>
                </span>
                <span>
                  ITBIS: <b>{formatCurrencyRD(detail.breakdown.itbisRD)}</b>
                </span>
                <span>
                  Total: <b>{formatCurrencyRD(detail.breakdown.totalRD)}</b>
                </span>
                {detail.payment && (
                  <>
                    <span>
                      Pago: <b>{detail.payment.status}</b> ({detail.payment.method})
                    </span>
                    <span>
                      Comisión: <b>{formatCurrencyRD(detail.payment.commissionRD)}</b>
                    </span>
                    <span>
                      Neto empresa: <b>{formatCurrencyRD(detail.payment.netRD)}</b>
                    </span>
                    <span>
                      Reembolsado: <b>{formatCurrencyRD(detail.payment.refundedRD)}</b>
                    </span>
                  </>
                )}
              </div>

              {detail.milestones.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hitos</div>
                  {detail.milestones.map((h) => (
                    <div key={`${h.event}-${h.date}`} className="proto-muted" style={{ fontSize: 12 }}>
                      {formatDateTime(h.date)} · {h.event}
                      {h.etaMinutes !== null ? ` · ETA ${h.etaMinutes} min` : ''}
                    </div>
                  ))}
                </div>
              )}

              {(detail.incidents.length > 0 || detail.tickets.length > 0) && (
                <div className="proto-muted" style={{ fontSize: 12 }}>
                  {detail.incidents.length} incidencia(s) · {detail.tickets.length} ticket(s) asociados
                </div>
              )}

              {puedeCancelar && (
                <button
                  className="tbtn dg"
                  onClick={() => {
                    setCancelReason('');
                    setCancelDialogOpen(true);
                  }}
                >
                  ✕ Cancelar por intervención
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
        title={`¿Cancelar la reserva ${detail?.code ?? ''} por intervención?`}
        description="Se cancelará la reserva y el servidor calculará el reembolso que corresponde al hogar. Debes indicar el motivo."
        confirmLabel="Confirmar cancelación"
        variant="danger"
        isLoading={cancelling}
      >
        <div style={{ marginTop: 10 }}>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Motivo de la intervención (obligatorio)"
            style={estiloCampo}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default AdminBookingsPage;
