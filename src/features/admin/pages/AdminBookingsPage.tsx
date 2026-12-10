import React, { useCallback, useEffect, useState } from 'react';
import { formatCurrencyRD, formatDateShort, formatDateTime } from '@/utils/format';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { fechaSD, horaSD } from '@/utils/dates';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { adminBookingRepo, adminCatalogRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { CampoBusqueda, FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { useNavigate } from 'react-router-dom';
import { usePuede } from '../capacidades';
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

const ORDEN = [
  { valor: 'fechaHora', etiqueta: 'Fecha del servicio' },
  { valor: 'fechaCreacion', etiqueta: 'Fecha de creación' },
  { valor: 'total', etiqueta: 'Total' },
];

/**
 * A06 · Supervisión de reservas (/admin/reservas). Filtros del servidor en la URL (estado, código,
 * servicio, empresa, personal, cliente, rango de fechas y orden), paginación de 25 y detalle en un
 * panel lateral (`?id=`) con el historial de la bitácora. Se actualiza al volver a la pestaña y cada
 * 60 s. "Cancelar por intervención" (`manage_bookings`) deja que el servidor calcule el reembolso.
 */
export const AdminBookingsPage: React.FC = () => {
  const puede = usePuede();
  const url = useParamsUrl();
  const navigate = useNavigate();
  const estado = url.get('estado') as '' | AdminBookingStatus;
  const codigo = url.get('codigo');
  const idEmpresa = url.get('idEmpresa');
  const idCategoria = url.get('idCategoria');
  const idPersonal = url.get('idPersonal');
  const idUsuario = url.get('idUsuario');
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  /** DEC-06: reservas que el servidor marcó para revisión (`requiereRevision=true`). */
  const revision = url.get('requiereRevision') === 'true';
  const [categorias, setCategorias] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    adminCatalogRepo
      .listActiveForFilter()
      .then(setCategorias)
      .catch(() => showToast('No se pudo cargar la lista de servicios para filtrar.', 'error'));
  }, []);

  const lista = useListaServidor(
    () =>
      adminBookingRepo.list({
        estado: estado || undefined,
        codigo,
        idEmpresa,
        idCategoria,
        idPersonal,
        idUsuario,
        desde,
        hasta,
        orden: (orden || undefined) as 'total' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        requiereRevision: revision ? 'true' : undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    [estado, codigo, idEmpresa, idCategoria, idPersonal, idUsuario, desde, hasta, orden, direccion, revision, url.pagina].join('|'),
    true
  );

  const selectedId = url.abierto;
  const [detail, setDetail] = useState<AdminBookingDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const canCancel = puede('manage_bookings');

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
        <CampoBusqueda valor={codigo} onCambiar={(v) => url.set({ codigo: v })} placeholder="Código de reserva…" etiqueta="Buscar por código de reserva" ancho={200} />
        <FiltroSelect
          etiqueta="Servicio"
          valor={idCategoria}
          opciones={categorias.map((c) => ({ valor: c.id, etiqueta: c.name }))}
          onCambiar={(v) => url.set({ idCategoria: v })}
        />
        <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
        <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
        <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            type="checkbox"
            checked={revision}
            onChange={(e) => url.set({ requiereRevision: e.target.checked ? 'true' : undefined })}
          />
          Requieren revisión
        </label>
        {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
        {idPersonal && <FiltroActivo etiqueta="Quitar filtro de personal" onQuitar={() => url.set({ idPersonal: undefined })} />}
        {idUsuario && <FiltroActivo etiqueta="Quitar filtro de cliente" onQuitar={() => url.set({ idUsuario: undefined })} />}
      </div>

      <div>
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
                      onClick={() => url.abrir(b.id)}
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
                        {b.requiresReview && (
                          <span className="proto-badge b-warn" style={{ marginLeft: 4 }} title={b.reviewReason ?? undefined}>
                            Revisar
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </EstadoLista>
        </div>

        <PanelDetalle abierto={Boolean(selectedId)} onCerrar={url.cerrar} titulo={detail ? `Reserva ${detail.code}` : 'Reserva'} descripcion="Detalle de la reserva">
          {detailError ? (
            <ErrorState message={mensajeError(detailError, 'No se pudo cargar la reserva.')} onRetry={() => loadDetail(selectedId)} />
          ) : !detail || detail.id !== selectedId ? (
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

              {detail.requiresReview && (
                <div role="status" style={{ padding: '8px 10px', borderRadius: 10, background: '#fdf3e0', border: '1px solid #f9e2b8', fontSize: 12, color: 'var(--warn)' }}>
                  <b>Requiere revisión.</b> {detail.reviewReason ?? 'El servidor la marcó para revisión.'}
                </div>
              )}

              <div className="proto-muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
                {[detail.address.street, detail.address.sector, detail.address.city].filter(Boolean).join(', ')}
                {detail.rooms !== null ? ` · ${detail.rooms} habitaciones` : ''}
                {detail.notes ? <div>Notas: {detail.notes}</div> : null}
                {detail.cancelReason ? <div>Motivo de cancelación: {detail.cancelReason}</div> : null}
                <div>Personal: {detail.staff ? detail.staff.name : 'Sin asignar'}</div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {puede('view_companies') && (
                  <button className="tbtn" onClick={() => navigate(`/admin/empresas?id=${detail.companyId}`)}>
                    Ver empresa →
                  </button>
                )}
                <button className="tbtn" onClick={() => url.set({ idUsuario: detail.householdId, id: undefined })}>
                  Reservas de este cliente
                </button>
                {detail.staff && (
                  <button className="tbtn" onClick={() => url.set({ idPersonal: detail.staff?.id, id: undefined })}>
                    Reservas de este personal
                  </button>
                )}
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

              <EspacioAcciones>
                {puedeCancelar && (
                  <button
                    className="tbtn dg"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => {
                      setCancelReason('');
                      setCancelDialogOpen(true);
                    }}
                  >
                    ✕ Cancelar por intervención
                  </button>
                )}
              </EspacioAcciones>

              <HistorialBitacora entidad="reserva" idEntidad={detail.id} />
            </div>
          )}
        </PanelDetalle>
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
