import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminFinanceRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminPayment, PaymentStatus, Reconciliation } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrencyRD, formatDateTime } from '@/utils/format';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

type FinanceTab = 'pagos' | 'conciliacion' | 'pendientes';

const ESTADO_PAGO: { valor: '' | PaymentStatus; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'aprobado', etiqueta: 'Aprobados' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'rechazado', etiqueta: 'Rechazados' },
  { valor: 'reembolsado', etiqueta: 'Reembolsados' },
];

const BADGE_PAGO: Record<PaymentStatus, string> = {
  aprobado: 'b-ok',
  pendiente: 'b-warn',
  rechazado: 'b-wine',
  reembolsado: 'b-tang',
};

const TIPO_DIFERENCIA: Record<Reconciliation['differences'][number]['kind'], string> = {
  desconocido_en_pasarela: 'No existe en la pasarela',
  estado_distinto: 'Estado distinto',
  monto_distinto: 'Monto distinto',
};

/**
 * Pagos y finanzas (/admin/pagos): la ve quien tenga `view_payments`; reembolsos, liquidación,
 * conciliación y pendientes solo con `finance_operations` (capacidades de `GET /yo`). Pagos con filtros y
 * paginación del servidor, reembolsos (monto y motivo obligatorios), liquidación de los pagos
 * seleccionados, conciliación diaria y cola de reembolsos pendientes. La comisión por empresa se
 * edita en Empresas.
 */
export const AdminFinancesPage: React.FC = () => {
  const navigate = useNavigate();
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | PaymentStatus;
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const canManage = puede('finance_operations');
  const tab = (canManage ? url.get('vista') || 'pagos' : 'pagos') as FinanceTab;

  const pagos = useListaServidor(
    () =>
      adminFinanceRepo.listPayments({
        estado: estado || undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    `pagos|${estado}|${desde}|${hasta}|${url.pagina}`,
    false,
    tab === 'pagos'
  );

  const pendientes = useListaServidor(
    () => adminFinanceRepo.listPendingRefunds({ pagina: url.pagina, limite: TAMANO_PAGINA_ADMIN }),
    `pend|${url.pagina}`,
    false,
    canManage && tab === 'pendientes'
  );

  const [fechaConciliacion, setFechaConciliacion] = useState(hoyEnSantoDomingo());
  const [conciliacion, setConciliacion] = useState<Reconciliation | null>(null);
  const [conciliacionError, setConciliacionError] = useState<unknown>(null);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cambiarVista = (vista: FinanceTab) => url.set({ vista: vista === 'pagos' ? undefined : vista });

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    const monto = Number(refundAmount);
    if (!refundAmount.trim() || !Number.isFinite(monto) || monto <= 0) {
      showToast('Indica el monto a reembolsar en RD$.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await adminFinanceRepo.refundPayment(refundTarget.id, { montoRD: monto, motivo: refundReason });
      showToast('Reembolso procesado correctamente.', 'success');
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
      await pagos.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo procesar el reembolso.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSettle = async () => {
    setSubmitting(true);
    try {
      const liquidados = await adminFinanceRepo.settle([...selected]);
      showToast(`${liquidados} pago(s) liquidado(s).`, 'success');
      setSelected(new Set());
      await pagos.recargar();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo registrar la liquidación.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFetchReconciliation = async () => {
    try {
      setConciliacionError(null);
      setConciliacion(await adminFinanceRepo.getReconciliation(fechaConciliacion));
    } catch (err) {
      setConciliacion(null);
      setConciliacionError(err);
    }
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const siguiente = new Set(prev);
      if (siguiente.has(id)) siguiente.delete(id);
      else siguiente.add(id);
      return siguiente;
    });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {canManage && (
          <Chips
            opciones={[
              { valor: 'pagos' as FinanceTab, etiqueta: 'Pagos y liquidaciones' },
              { valor: 'conciliacion' as FinanceTab, etiqueta: 'Conciliación diaria' },
              { valor: 'pendientes' as FinanceTab, etiqueta: 'Reembolsos pendientes' },
            ]}
            valor={tab}
            onCambiar={cambiarVista}
          />
        )}
        <button className="tbtn" style={{ marginLeft: 'auto' }} onClick={() => navigate('/admin/empresas')}>
          Comisión por empresa → Empresas
        </button>
      </div>

      {tab === 'pagos' && (
        <>
          <div className="filterbar" style={{ alignItems: 'center' }}>
            <Chips opciones={ESTADO_PAGO} valor={estado} onCambiar={(v) => url.set({ estado: v || undefined, vista: undefined })} />
            <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
              Desde
              <input type="date" value={desde} onChange={(e) => url.set({ desde: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
            </label>
            <label className="proto-muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Hasta
              <input type="date" value={hasta} onChange={(e) => url.set({ hasta: e.target.value || undefined })} style={{ ...estiloCampo, width: 150 }} />
            </label>
            {canManage && (
              <button className="tbtn pri" disabled={submitting || selected.size === 0} onClick={handleSettle}>
                Liquidar seleccionados ({selected.size})
              </button>
            )}
          </div>

          <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
            <EstadoLista
              data={pagos.data}
              loading={pagos.loading}
              error={pagos.error}
              onRetry={pagos.recargar}
              fallback="No se pudieron cargar los pagos."
              vacio="No hay pagos con estos filtros."
              onPagina={url.setPagina}
            >
              {(items) => (
                <table className="proto-table">
                  <thead>
                    <tr>
                      {canManage && <th aria-label="Seleccionar" />}
                      <th>Reserva</th>
                      <th>Empresa</th>
                      <th>Cobrado</th>
                      <th>Comisión</th>
                      <th>Neto</th>
                      <th>Reembolsado</th>
                      <th>Estado</th>
                      <th>Liquidación</th>
                      {canManage && <th>Acción</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((p) => (
                      <tr key={p.id}>
                        {canManage && (
                          <td>
                            {p.status === 'aprobado' && p.settlement === 'por_liquidar' && (
                              <input
                                type="checkbox"
                                checked={selected.has(p.id)}
                                onChange={() => toggle(p.id)}
                                aria-label={`Seleccionar pago de ${p.bookingCode}`}
                              />
                            )}
                          </td>
                        )}
                        <td style={{ fontFamily: 'monospace', color: 'var(--red)', fontWeight: 700 }}>{p.bookingCode}</td>
                        <td>{p.companyName}</td>
                        <td>
                          <b>{formatCurrencyRD(p.chargedRD)}</b>
                        </td>
                        <td>{formatCurrencyRD(p.commissionRD)}</td>
                        <td style={{ color: 'var(--ok)', fontWeight: 700 }}>{formatCurrencyRD(p.netRD)}</td>
                        <td>{formatCurrencyRD(p.refundedRD)}</td>
                        <td>
                          <span className={`proto-badge ${BADGE_PAGO[p.status]}`}>{p.status}</span>
                        </td>
                        <td>{p.settlement === 'liquidada' ? 'Liquidada' : 'Por liquidar'}</td>
                        {canManage && (
                          <td>
                            {p.status === 'aprobado' && (
                              <button
                                className="tbtn dg"
                                onClick={() => {
                                  setRefundTarget(p);
                                  setRefundAmount('');
                                  setRefundReason('');
                                }}
                              >
                                Reembolsar
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </EstadoLista>
          </div>
        </>
      )}

      {tab === 'conciliacion' && (
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Conciliación diaria con la pasarela</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="date"
                className="fselect"
                value={fechaConciliacion}
                onChange={(e) => setFechaConciliacion(e.target.value)}
                aria-label="Fecha a conciliar"
              />
              <button className="tbtn pri" onClick={handleFetchReconciliation}>
                Consultar
              </button>
            </div>
          </div>
          {conciliacionError ? (
            <ErrorState message={mensajeError(conciliacionError, 'No se pudo consultar la conciliación.')} onRetry={handleFetchReconciliation} />
          ) : !conciliacion ? (
            <p className="proto-muted" style={{ padding: 16 }}>
              Elige una fecha y pulsa Consultar para comparar los pagos con la pasarela.
            </p>
          ) : (
            <>
              <div className="kpis" style={{ marginTop: 12 }}>
                <div className="kpi c1">
                  <div className="lb">Pagos revisados</div>
                  <div className="vl">{conciliacion.reviewed}</div>
                  <div className="dl">Fecha: {conciliacion.date}</div>
                </div>
                <div className="kpi c2">
                  <div className="lb">Coincidencias</div>
                  <div className="vl">{conciliacion.matches}</div>
                  <div className="dl">con la pasarela</div>
                </div>
                <div className="kpi c4">
                  <div className="lb">Diferencias</div>
                  <div className="vl">{conciliacion.differences.length}</div>
                  <div className="dl">{conciliacion.differences.length === 0 ? 'Cuadre exacto' : 'Revisar'}</div>
                </div>
              </div>
              {conciliacion.truncated && (
                <p className="proto-muted" style={{ padding: '8px 4px' }}>
                  El resultado quedó truncado: hay más pagos en esa fecha de los que la consulta devuelve.
                </p>
              )}
              {conciliacion.differences.length > 0 && (
                <table className="proto-table" style={{ marginTop: 12 }}>
                  <thead>
                    <tr>
                      <th>Reserva</th>
                      <th>Referencia</th>
                      <th>Diferencia</th>
                      <th>En Poppins</th>
                      <th>En la pasarela</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conciliacion.differences.map((d) => (
                      <tr key={d.paymentId}>
                        <td style={{ fontFamily: 'monospace', color: 'var(--red)' }}>{d.bookingCode}</td>
                        <td>{d.reference ?? '—'}</td>
                        <td>{TIPO_DIFERENCIA[d.kind]}</td>
                        <td>
                          {d.localStatus} · {formatCurrencyRD(d.localAmountRD)}
                        </td>
                        <td>
                          {d.gatewayResult ? `${d.gatewayResult} · ${formatCurrencyRD(d.gatewayAmountRD)}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'pendientes' && (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <EstadoLista
            data={pendientes.data}
            loading={pendientes.loading}
            error={pendientes.error}
            onRetry={pendientes.recargar}
            fallback="No se pudieron cargar los reembolsos pendientes."
            vacio="No hay reembolsos pendientes en cola."
            onPagina={url.setPagina}
          >
            {(items) => (
              <table className="proto-table">
                <thead>
                  <tr>
                    <th>Reserva</th>
                    <th>Monto</th>
                    <th>Estado</th>
                    <th>Intentos</th>
                    <th>Último error</th>
                    <th>Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--red)' }}>{r.bookingCode}</td>
                      <td>
                        <b>{formatCurrencyRD(r.amountRD)}</b>
                      </td>
                      <td>{r.status}</td>
                      <td>{r.attempts}</td>
                      <td>{r.lastError ?? '—'}</td>
                      <td>{formatDateTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </EstadoLista>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(refundTarget)}
        onCancel={() => setRefundTarget(null)}
        onConfirm={handleConfirmRefund}
        title={`Reembolsar el pago de ${refundTarget?.bookingCode ?? ''}`}
        description={`Cobrado: ${formatCurrencyRD(refundTarget?.chargedRD ?? null)} · Ya reembolsado: ${formatCurrencyRD(refundTarget?.refundedRD ?? null)}. Indica el monto a devolver y el motivo.`}
        confirmLabel="Confirmar reembolso"
        variant="danger"
        isLoading={submitting}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
          <input
            type="number"
            min={1}
            step={1}
            value={refundAmount}
            onChange={(e) => setRefundAmount(e.target.value)}
            placeholder="Monto a reembolsar en RD$ (obligatorio)"
            style={estiloCampo}
          />
          <input
            type="text"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Motivo del reembolso (obligatorio)"
            style={estiloCampo}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default AdminFinancesPage;
