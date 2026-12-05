import React, { useEffect, useState } from 'react';
import { adminCompanyRepo, adminFinanceRepo } from '../services';
import { useAdminAuthStore } from '../store';
import {
  AdminCompany,
  AdminPayment,
  PendingRefundItem,
  ReconciliationSummary,
} from '../types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatCurrencyRD, formatDateTime } from '@/utils/format';
import { getErrorMessage } from '@/lib/api';
import { showToast } from '@/utils/toast';

type FinanceTab = 'pagos' | 'liquidaciones' | 'conciliacion' | 'pendientes' | 'comisiones';

/**
 * Vista de Pagos y Finanzas (/admin/pagos) — Exclusiva para niveles `finanzas` y `superadmin`.
 * Gestiona reembolsos, liquidaciones, conciliación diaria, reembolsos pendientes y comisión por empresa.
 */
export const AdminFinancesPage: React.FC = () => {
  const { user } = useAdminAuthStore();
  const [tab, setTab] = useState<FinanceTab>('pagos');
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [pendingRefunds, setPendingRefunds] = useState<PendingRefundItem[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [reconciliationDate, setReconciliationDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reconciliation, setReconciliation] = useState<ReconciliationSummary | null>(null);

  // Refund modal
  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Settlement form
  const [settlementCompanyId, setSettlementCompanyId] = useState('');
  const [settlementRef, setSettlementRef] = useState('');

  // Per-company commission edits
  const [commissionDrafts, setCommissionDrafts] = useState<Record<string, string>>({});

  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [payList, pendingList, compList, rec] = await Promise.all([
        adminFinanceRepo.listPayments(user),
        adminFinanceRepo.listPendingRefunds(user),
        adminCompanyRepo.list(),
        adminFinanceRepo.getReconciliation(user, reconciliationDate),
      ]);
      setPayments(payList);
      setPendingRefunds(pendingList);
      setCompanies(compList);
      setReconciliation(rec);
      if (!settlementCompanyId && compList.length > 0) {
        setSettlementCompanyId(compList[0].id);
      }
      const drafts: Record<string, string> = {};
      compList.forEach((c) => {
        drafts[c.id] = String(c.commissionRate ?? 15);
      });
      setCommissionDrafts(drafts);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudieron cargar los datos financieros.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleConfirmRefund = async () => {
    if (!user || !refundTarget) return;
    setSubmitting(true);
    try {
      const parsedAmount = refundAmount.trim() ? Number(refundAmount) : undefined;
      await adminFinanceRepo.refundPayment(user, refundTarget.id, {
        montoRD: parsedAmount,
        motivo: refundReason,
      });
      showToast('Reembolso procesado correctamente.', 'success');
      setRefundTarget(null);
      setRefundAmount('');
      setRefundReason('');
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo procesar el reembolso.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSettlement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !settlementCompanyId) return;
    setSubmitting(true);
    try {
      await adminFinanceRepo.createSettlement(user, {
        idEmpresa: settlementCompanyId,
        referencia: settlementRef.trim() || undefined,
      });
      setSettlementRef('');
      showToast('Liquidación registrada correctamente.', 'success');
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo registrar la liquidación.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFetchReconciliation = async () => {
    if (!user) return;
    try {
      const rec = await adminFinanceRepo.getReconciliation(user, reconciliationDate);
      setReconciliation(rec);
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo consultar la conciliación.'), 'error');
    }
  };

  const handleSaveCommission = async (companyId: string) => {
    if (!user) return;
    const rate = Number(commissionDrafts[companyId]);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      showToast('Ingresa un porcentaje de comisión válido (0–100).', 'warning');
      return;
    }
    try {
      await adminCompanyRepo.updateCommission(user, companyId, rate);
      showToast(`Comisión actualizada a ${rate}%.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo actualizar la comisión.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar">
        {(
          [
            ['pagos', `Pagos y reembolsos (${payments.length})`],
            ['liquidaciones', 'Liquidaciones'],
            ['conciliacion', 'Conciliación diaria'],
            ['pendientes', `Reembolsos pendientes (${pendingRefunds.length})`],
            ['comisiones', 'Comisión por empresa'],
          ] as [FinanceTab, string][]
        ).map(([key, label]) => (
          <div
            key={key}
            className={`fchip ${tab === key ? 'on' : ''}`}
            onClick={() => setTab(key)}
            role="button"
            tabIndex={0}
          >
            {label}
          </div>
        ))}
      </div>

      {tab === 'pagos' && (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Pago</th>
                <th>Reserva</th>
                <th>Empresa</th>
                <th>Subtotal</th>
                <th>ITBIS</th>
                <th>Total</th>
                <th>Comisión</th>
                <th>Neto</th>
                <th>Reembolsado</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>{p.id}</td>
                  <td style={{ fontFamily: 'monospace', color: 'var(--red)' }}>{p.bookingId}</td>
                  <td>{p.companyName}</td>
                  <td>{formatCurrencyRD(p.subtotalRD)}</td>
                  <td>{formatCurrencyRD(p.itbisRD)}</td>
                  <td><b>{formatCurrencyRD(p.totalRD)}</b></td>
                  <td>-{formatCurrencyRD(p.commissionRD)}</td>
                  <td style={{ color: 'var(--ok)', fontWeight: 700 }}>{formatCurrencyRD(p.netRD)}</td>
                  <td>{formatCurrencyRD(p.refundedRD)}</td>
                  <td><span className="proto-badge b-ok">{p.status}</span></td>
                  <td>
                    <button
                      className="tbtn dg"
                      disabled={p.refundedRD >= p.totalRD}
                      onClick={() => {
                        setRefundTarget(p);
                        setRefundAmount('');
                        setRefundReason('');
                      }}
                    >
                      Reembolsar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'liquidaciones' && (
        <div className="proto-card" style={{ maxWidth: 560 }}>
          <div className="cardhead">
            <div className="t">Registrar liquidación a empresa</div>
          </div>
          <form onSubmit={handleCreateSettlement} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Empresa
              </label>
              <select
                className="fselect"
                style={{ width: '100%' }}
                value={settlementCompanyId}
                onChange={(e) => setSettlementCompanyId(e.target.value)}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Referencia bancaria / transferencia (opcional)
              </label>
              <input
                type="text"
                value={settlementRef}
                onChange={(e) => setSettlementRef(e.target.value)}
                placeholder="Ej. TRF-2026-1124"
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--line)',
                  fontSize: 12.5,
                }}
              />
            </div>
            <button type="submit" className="tbtn pri" disabled={submitting}>
              {submitting ? 'Procesando…' : 'Registrar liquidación'}
            </button>
          </form>
        </div>
      )}

      {tab === 'conciliacion' && (
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Conciliación diaria</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="date"
                className="fselect"
                value={reconciliationDate}
                onChange={(e) => setReconciliationDate(e.target.value)}
              />
              <button className="tbtn pri" onClick={handleFetchReconciliation}>
                Consultar
              </button>
            </div>
          </div>
          {reconciliation && (
            <div className="kpis" style={{ marginTop: 12 }}>
              <div className="kpi c1">
                <div className="lb">Pagos conciliados</div>
                <div className="vl">{reconciliation.totalPagos}</div>
                <div className="dl">Fecha: {reconciliation.fecha}</div>
              </div>
              <div className="kpi c2">
                <div className="lb">Monto cobrado</div>
                <div className="vl">{formatCurrencyRD(reconciliation.montoCobradoRD)}</div>
                <div className="dl">Reembolsado: {formatCurrencyRD(reconciliation.reembolsadoRD)}</div>
              </div>
              <div className="kpi c3">
                <div className="lb">Comisión plataforma</div>
                <div className="vl">{formatCurrencyRD(reconciliation.comisionRD)}</div>
                <div className="dl">Neto empresas: {formatCurrencyRD(reconciliation.netoRD)}</div>
              </div>
              <div className="kpi c4">
                <div className="lb">Discrepancias</div>
                <div className="vl">{reconciliation.discrepancias}</div>
                <div className="dl">{reconciliation.discrepancias === 0 ? 'Cuadre exacto' : 'Revisar'}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'pendientes' && (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <table className="proto-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Pago</th>
                <th>Reserva</th>
                <th>Monto</th>
                <th>Motivo</th>
                <th>Intentos</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {pendingRefunds.length === 0 ? (
                <tr>
                  <td colSpan={7} className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
                    No hay reembolsos pendientes en cola.
                  </td>
                </tr>
              ) : (
                pendingRefunds.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontFamily: 'monospace' }}>{r.id}</td>
                    <td style={{ fontFamily: 'monospace' }}>{r.paymentId}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--red)' }}>{r.bookingId}</td>
                    <td><b>{formatCurrencyRD(r.amountRD)}</b></td>
                    <td>{r.reason}</td>
                    <td>{r.attempts}</td>
                    <td>{r.createdAt ? formatDateTime(r.createdAt) : '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'comisiones' && (
        <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Estado</th>
                <th>Comisión actual (%)</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.name}</b></td>
                  <td><span className="proto-badge b-ok">{c.status}</span></td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={commissionDrafts[c.id] ?? String(c.commissionRate ?? 15)}
                      onChange={(e) =>
                        setCommissionDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      style={{
                        width: 90,
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid var(--line)',
                        fontSize: 12.5,
                      }}
                    />
                  </td>
                  <td>
                    <button className="tbtn pri" onClick={() => handleSaveCommission(c.id)}>
                      Guardar comisión
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(refundTarget)}
        onCancel={() => setRefundTarget(null)}
        onConfirm={handleConfirmRefund}
        title={`Reembolsar pago ${refundTarget?.id ?? ''}`}
        description={`Total cobrado: ${formatCurrencyRD(refundTarget?.totalRD ?? 0)}. Deja el monto vacío para reembolso total (100%).`}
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
            placeholder="Monto parcial en RD$ (vacío = total)"
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
          <input
            type="text"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Motivo del reembolso (obligatorio)"
            style={{ padding: '8px 10px', borderRadius: 8, border: '1px solid var(--line)', fontSize: 12.5 }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};

export default AdminFinancesPage;
