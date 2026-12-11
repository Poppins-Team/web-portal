import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminFinanceRepo, TAMANO_PAGINA_ADMIN } from '../services';
import { usePuede } from '../capacidades';
import type { AdminPayment, AdminPaymentDetail, PaymentStatus, Reconciliation, SettlementResult, SettlementStatus } from '../types';
import { useListaServidor, useParamsUrl } from '../hooks';
import { Chips, EstadoLista, estiloCampo, mensajeError } from '../components/Lista';
import { CampoBusqueda, FiltroActivo, FiltroSelect, RangoFechas, SelectorOrden } from '../components/Filtros';
import { EspacioAcciones, HistorialBitacora, PanelDetalle } from '../components/Detalle';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrencyRD, formatDateTime } from '@/utils/format';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';
import { AjustesFinanzas } from '../finanzas/AjustesFinanzas';
import { LiquidarPagos, ResultadoLiquidacion } from '../finanzas/LiquidarPagos';
import { TIPO_AJUSTE } from '../finanzas/comun';

type FinanceTab = 'pagos' | 'conciliacion' | 'pendientes' | 'ajustes';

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

const ORDEN = [
  { valor: 'fechaTransaccion', etiqueta: 'Fecha de la transacción' },
  { valor: 'monto', etiqueta: 'Monto' },
];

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
 *
 * Y7.4 (G8): pestaña "Ajustes" con `finance_adjustments`. "Liquidar seleccionados" muestra antes de confirmar lo que se
 * le paga a cada empresa con sus ajustes pendientes, advierte si alguna queda en negativo y, al terminar, los ajustes
 * incluidos. La conciliación muestra aparte los ajustes del día.
 */
export const AdminFinancesPage: React.FC = () => {
  const navigate = useNavigate();
  const puede = usePuede();
  const url = useParamsUrl();
  const estado = url.get('estado') as '' | PaymentStatus;
  const desde = url.get('desde');
  const hasta = url.get('hasta');
  const codigo = url.get('codigo');
  const idEmpresa = url.get('idEmpresa');
  const estadoLiquidacion = url.get('estadoLiquidacion') as '' | SettlementStatus;
  const orden = url.get('orden');
  const direccion = url.get('direccion');
  const canManage = puede('finance_operations');
  const conAjustes = puede('finance_adjustments');
  const pedida = url.get('vista') as FinanceTab | '';
  const tab: FinanceTab =
    pedida === 'ajustes' ? (conAjustes ? 'ajustes' : 'pagos') : pedida && pedida !== 'pagos' && canManage ? pedida : 'pagos';

  const pagos = useListaServidor(
    () =>
      adminFinanceRepo.listPayments({
        estado: estado || undefined,
        desde,
        hasta,
        codigo,
        idEmpresa,
        estadoLiquidacion: estadoLiquidacion || undefined,
        orden: (orden || undefined) as 'monto' | undefined,
        direccion: (direccion || undefined) as 'asc' | undefined,
        pagina: url.pagina,
        limite: TAMANO_PAGINA_ADMIN,
      }),
    ['pagos', estado, desde, hasta, codigo, idEmpresa, estadoLiquidacion, orden, direccion, url.pagina].join('|'),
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

  const [selected, setSelected] = useState<Map<string, AdminPayment>>(new Map());
  const [liquidacion, setLiquidacion] = useState<{ resultado: SettlementResult; nombres: Record<string, string> } | null>(null);
  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const cambiarVista = (vista: FinanceTab) => url.set({ vista: vista === 'pagos' ? undefined : vista });

  // D-1: detalle del pago en el panel lateral (`?id=`).
  const [detalle, setDetalle] = useState<AdminPaymentDetail | null>(null);
  const [detalleError, setDetalleError] = useState<unknown>(null);
  const cargarDetalle = useCallback(async (id: string) => {
    setDetalle(null);
    setDetalleError(null);
    if (!id) return;
    try {
      setDetalle(await adminFinanceRepo.getPayment(id));
    } catch (err) {
      setDetalleError(err);
    }
  }, []);
  useEffect(() => {
    void cargarDetalle(url.abierto);
  }, [url.abierto, cargarDetalle]);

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
      await Promise.all([pagos.recargar(), url.abierto ? cargarDetalle(url.abierto) : undefined]);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo procesar el reembolso.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const trasLiquidar = (resultado: SettlementResult) => {
    const nombres = Object.fromEntries([...selected.values()].map((p) => [p.companyId, p.companyName]));
    setLiquidacion({ resultado, nombres });
    showToast(`${resultado.settled} ${resultado.settled === 1 ? 'pago liquidado' : 'pagos liquidados'}.`, 'success');
    setSelected(new Map());
    void pagos.recargar();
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

  const toggle = (p: AdminPayment) =>
    setSelected((prev) => {
      const siguiente = new Map(prev);
      if (siguiente.has(p.id)) siguiente.delete(p.id);
      else siguiente.set(p.id, p);
      return siguiente;
    });

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(canManage || conAjustes) && (
          <Chips
            opciones={[
              { valor: 'pagos' as FinanceTab, etiqueta: 'Pagos y liquidaciones' },
              ...(canManage
                ? [
                    { valor: 'conciliacion' as FinanceTab, etiqueta: 'Conciliación diaria' },
                    { valor: 'pendientes' as FinanceTab, etiqueta: 'Reembolsos pendientes' },
                  ]
                : []),
              ...(conAjustes ? [{ valor: 'ajustes' as FinanceTab, etiqueta: 'Ajustes' }] : []),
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
          </div>
          <div className="filterbar" style={{ alignItems: 'center' }}>
            <CampoBusqueda valor={codigo} onCambiar={(v) => url.set({ codigo: v })} placeholder="Código de reserva…" etiqueta="Buscar pagos por código de reserva" ancho={200} />
            <FiltroSelect
              etiqueta="Liquidación"
              valor={estadoLiquidacion}
              opciones={[
                { valor: 'por_liquidar', etiqueta: 'Por liquidar' },
                { valor: 'liquidada', etiqueta: 'Liquidada' },
              ]}
              onCambiar={(v) => url.set({ estadoLiquidacion: v })}
              todos="Todas"
            />
            <RangoFechas desde={desde} hasta={hasta} onCambiar={url.set} />
            <SelectorOrden opciones={ORDEN} orden={orden} direccion={direccion} onCambiar={url.set} />
            {idEmpresa && <FiltroActivo etiqueta="Quitar filtro de empresa" onQuitar={() => url.set({ idEmpresa: undefined })} />}
            {canManage && <LiquidarPagos pagos={[...selected.values()]} onHecho={trasLiquidar} />}
          </div>

          {liquidacion && (
            <ResultadoLiquidacion resultado={liquidacion.resultado} nombres={liquidacion.nombres} onCerrar={() => setLiquidacion(null)} />
          )}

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
                      <tr key={p.id} className="clickable" onClick={() => url.abrir(p.id)}>
                        {canManage && (
                          <td onClick={(e) => e.stopPropagation()}>
                            {p.status === 'aprobado' && p.settlement === 'por_liquidar' && (
                              <input
                                type="checkbox"
                                checked={selected.has(p.id)}
                                onChange={() => toggle(p)}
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
                          <td onClick={(e) => e.stopPropagation()}>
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

      <PanelDetalle
        abierto={Boolean(url.abierto)}
        onCerrar={url.cerrar}
        titulo={detalle ? `Pago de ${detalle.bookingCode}` : 'Pago'}
        descripcion="Detalle del pago"
      >
        {detalleError ? (
          <ErrorState message={mensajeError(detalleError, 'No se pudo cargar el pago.')} onRetry={() => cargarDetalle(url.abierto)} />
        ) : !detalle || detalle.id !== url.abierto ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <>
            <div style={{ fontSize: 12.5, lineHeight: 1.8 }}>
              <div>
                <span className={`proto-badge ${BADGE_PAGO[detalle.status]}`}>{detalle.status}</span> ·{' '}
                {detalle.settlement === 'liquidada' ? 'Liquidada' : 'Por liquidar'}
                {detalle.settledAt ? ` el ${formatDateTime(detalle.settledAt)}` : ''}
              </div>
              <div>
                {detalle.companyName} · Reserva {detalle.bookingCode} ({detalle.bookingStatus}) · {detalle.method}
              </div>
              <div>
                Cobrado <b>{formatCurrencyRD(detalle.chargedRD)}</b> · Comisión {formatCurrencyRD(detalle.commissionRD)} · Neto{' '}
                {formatCurrencyRD(detalle.netRD)} · Reembolsado {formatCurrencyRD(detalle.refundedRD)}
              </div>
              {detalle.reference && <div className="proto-muted">Referencia: {detalle.reference}</div>}
            </div>
            {detalle.attempts.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Intentos en la pasarela</div>
                {detalle.attempts.map((a, i) => (
                  <div key={i} className="proto-muted" style={{ fontSize: 12 }}>
                    {formatDateTime(a.date)} · {a.result}
                    {a.reason ? ` · ${a.reason}` : ''}
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="tbtn" onClick={() => navigate(`/admin/reservas?id=${detalle.bookingId}`)}>
                Ver la reserva →
              </button>
              <button className="tbtn" onClick={() => url.set({ idEmpresa: detalle.companyId, id: undefined })}>
                Pagos de esta empresa
              </button>
            </div>
            <EspacioAcciones>
              {canManage && detalle.status === 'aprobado' && (
                <button
                  className="tbtn dg"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => {
                    setRefundTarget(detalle);
                    setRefundAmount('');
                    setRefundReason('');
                  }}
                >
                  Reembolsar
                </button>
              )}
            </EspacioAcciones>
            <HistorialBitacora entidad="pago" idEntidad={detalle.id} />
          </>
        )}
      </PanelDetalle>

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
              {conciliacion.adjustments.length > 0 && (
                <section aria-label="Ajustes del día" style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Ajustes del día (aparte: no pasan por la pasarela)</div>
                  <table className="proto-table">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th>Tipo</th>
                        <th>Monto</th>
                        <th>Motivo</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {conciliacion.adjustments.map((a) => (
                        <tr key={a.id}>
                          <td>{a.companyName}</td>
                          <td>{TIPO_AJUSTE[a.kind]}</td>
                          <td>{formatCurrencyRD(a.amountRD)}</td>
                          <td>{a.reason}</td>
                          <td>{a.voided ? 'Anulado' : a.settlement === 'liquidada' ? 'Liquidada' : 'Por liquidar'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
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

      {tab === 'ajustes' && <AjustesFinanzas />}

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
