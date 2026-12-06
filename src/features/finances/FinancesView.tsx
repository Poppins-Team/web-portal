import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { financeRepository } from '@/repositories';
import type { CompanyMetrics, FinanceTransaction, Page } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Paginador, TAMANO_PAGINA } from '@/components/ui/Paginador';
import { showToast } from '@/utils/toast';
import { downloadText } from '@/utils/csv';
import { getErrorMessage } from '@/lib/api';
import { rangoPeriodo, type Periodo } from '@/utils/dates';

type Liquidacion = 'todas' | 'por_liquidar' | 'liquidada';

const PERIODOS: Record<Exclude<Periodo, 'trimestre'>, string> = {
  semana: 'Esta semana',
  mes: 'Este mes',
  todo: 'Todo el historial',
};

const SETTLEMENT_LABELS = { por_liquidar: 'Por liquidar', liquidada: 'Liquidada' } as const;

/**
 * Pagos e ingresos. Los totales vienen de `GET /empresa/metricas` y la tabla de
 * `GET /empresa/pagos` (código, fecha, cobrado, comisión, neto, reembolsado, liquidación) con filtro
 * y paginación en el servidor. El navegador no suma ni calcula montos.
 */
export const FinancesView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<CompanyMetrics | null>(null);
  const [payments, setPayments] = useState<Page<FinanceTransaction> | null>(null);
  const [period, setPeriod] = useState<Exclude<Periodo, 'trimestre'>>('mes');
  const [settlement, setSettlement] = useState<Liquidacion>('todas');
  const [pagina, setPagina] = useState(1);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [m, p] = await Promise.all([
        financeRepository.getMetrics(rangoPeriodo(period)),
        financeRepository.listPayments({
          settlement: settlement === 'todas' ? undefined : settlement,
          pagina,
          limite: TAMANO_PAGINA,
        }),
      ]);
      setMetrics(m);
      setPayments(p);
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar los movimientos financieros.'));
    } finally {
      setLoading(false);
    }
  }, [period, settlement, pagina]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    try {
      const csv = await financeRepository.exportMetricsCsv(rangoPeriodo(period));
      downloadText(`poppins-ingresos-${period}.csv`, csv);
      showToast('Reporte CSV descargado.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo exportar el reporte.'), 'error');
    }
  };

  if (loading && !metrics) return <LoadingSkeleton rows={5} />;
  if (error || !metrics || !payments) return <ErrorState message={error ?? 'No fue posible cargar los datos.'} onRetry={load} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(Object.keys(PERIODOS) as Array<keyof typeof PERIODOS>).map((p) => (
          <div key={p} className={`fchip ${period === p ? 'on' : ''}`} onClick={() => setPeriod(p)} role="button" tabIndex={0}>
            {PERIODOS[p]}
          </div>
        ))}
      </div>

      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Ingresos brutos</div>
          <div className="vl">{formatCurrencyRD(metrics.grossIncome)}</div>
          <div className="dl">{metrics.paidBookings} reservas pagadas</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Comisión Poppins</div>
          <div className="vl">-{formatCurrencyRD(metrics.commission)}</div>
          <div className="dl down">Calculada por la plataforma</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Ingresos netos</div>
          <div className="vl" style={{ color: 'var(--ok)' }}>
            {formatCurrencyRD(metrics.netIncome)}
          </div>
          <div className="dl up">Ticket promedio {formatCurrencyRD(metrics.averageTicket)}</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Reembolsado a hogares</div>
          <div className="vl">{formatCurrencyRD(metrics.refunded)}</div>
          <div className="dl">En el periodo seleccionado</div>
        </div>
      </div>

      <div className="filterbar" style={{ alignItems: 'center', marginTop: 16 }}>
        {(['todas', 'por_liquidar', 'liquidada'] as Liquidacion[]).map((s) => (
          <div
            key={s}
            className={`fchip ${settlement === s ? 'on' : ''}`}
            onClick={() => {
              setSettlement(s);
              setPagina(1);
            }}
            role="button"
            tabIndex={0}
          >
            {s === 'todas' ? 'Todos los pagos' : SETTLEMENT_LABELS[s]}
          </div>
        ))}
        <button className="tbtn pri" style={{ marginLeft: 'auto' }} onClick={handleExport}>
          ⬇ Exportar CSV
        </button>
      </div>

      <div className="proto-card" style={{ padding: '8px 10px', overflowX: 'auto' }}>
        <div style={{ padding: '8px 12px' }}>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Pagos · {payments.total}</span>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Reserva</th>
              <th>Fecha</th>
              <th>Cobrado</th>
              <th>Comisión</th>
              <th>Neto</th>
              <th>Reembolsado</th>
              <th>Liquidación</th>
            </tr>
          </thead>
          <tbody>
            {payments.items.length === 0 ? (
              <tr>
                <td colSpan={7} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay pagos con el filtro seleccionado.
                </td>
              </tr>
            ) : (
              payments.items.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${t.bookingId}`)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{t.bookingCode}</b>
                  </td>
                  <td>{formatDateShort(t.bookingDate)}</td>
                  <td>
                    <b>{formatCurrencyRD(t.charged)}</b>
                  </td>
                  <td style={{ color: 'var(--red)' }}>-{formatCurrencyRD(t.commission)}</td>
                  <td style={{ color: 'var(--ok)', fontWeight: 700 }}>{formatCurrencyRD(t.net)}</td>
                  <td>{t.refunded > 0 ? formatCurrencyRD(t.refunded) : '—'}</td>
                  <td>
                    <span className={`proto-badge ${t.settlement === 'liquidada' ? 'b-ok' : 'b-warn'}`}>
                      {SETTLEMENT_LABELS[t.settlement]}
                    </span>
                    {t.settledAt && <div className="proto-muted" style={{ fontSize: 10.5 }}>{formatDateShort(t.settledAt)}</div>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Paginador pagina={payments.page} limite={payments.limit} total={payments.total} onCambiar={setPagina} disabled={loading} />
      </div>
    </div>
  );
};

export default FinancesView;
