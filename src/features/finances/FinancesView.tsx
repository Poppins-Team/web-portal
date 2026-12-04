import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository, financeRepository } from '@/repositories';
import { Booking, FinanceTransaction } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { showToast } from '@/utils/toast';
import { downloadCSV } from '@/utils/csv';
import { buildTransactions, summarizeTransactions } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';
import { isMockMode } from '@/lib/env';
import {
  DEMO_TODAY,
  DAY_LABELS,
  MONTH_LABELS,
  addDays,
  parseLocalDate,
  startOfWeek,
  toISODate,
} from '@/utils/dates';

type Period = 'semana' | 'mes' | 'todo';

/**
 * W08 · Pagos e ingresos
 * Muestra subtotal, ITBIS (18%), total, comisión y neto tal como los entrega la API.
 * Nunca calcula comisiones ni impuestos en el frontend.
 */
export const FinancesView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [apiPayments, setApiPayments] = useState<FinanceTransaction[]>([]);
  const [period, setPeriod] = useState<Period>('mes');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [bookingsData, paymentsData] = await Promise.all([
        bookingRepository.list(),
        financeRepository.listPayments({ pagina: 1, limite: 50 }),
      ]);
      setBookings(bookingsData);
      setApiPayments(paymentsData);
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar los movimientos financieros.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const view = useMemo(() => {
    const all = !isMockMode() && apiPayments.length > 0 ? apiPayments : buildTransactions(bookings);
    const refDateStr = isMockMode() ? DEMO_TODAY : new Date().toISOString().slice(0, 10);
    const ref = parseLocalDate(refDateStr);
    let txs = all;
    let chart: { key: string; label: string; amount: number; hl: boolean }[] = [];

    if (period === 'semana') {
      const start = startOfWeek(ref);
      const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
      const isos = days.map(toISODate);
      txs = all.filter((t) => isos.includes(t.date));
      chart = days.map((d, i) => ({
        key: isos[i],
        label: `${DAY_LABELS[d.getDay()]} ${d.getDate()}`,
        amount: txs.filter((t) => t.date === isos[i]).reduce((s, t) => s + t.grossAmount, 0),
        hl: isos[i] === refDateStr,
      }));
    } else if (period === 'mes') {
      const prefix = refDateStr.slice(0, 7);
      txs = all.filter((t) => t.date.startsWith(prefix));
      const weeks = [1, 8, 15, 22, 29];
      chart = weeks.map((startDay, i) => {
        const endDay = startDay + 6;
        const amount = txs
          .filter((t) => {
            const d = parseLocalDate(t.date).getDate();
            return d >= startDay && d <= endDay;
          })
          .reduce((s, t) => s + t.grossAmount, 0);
        return {
          key: `w${i}`,
          label: `Sem ${i + 1}`,
          amount,
          hl: ref.getDate() >= startDay && ref.getDate() <= endDay,
        };
      });
    } else {
      const months = new Map<string, number>();
      all.forEach((t) =>
        months.set(t.date.slice(0, 7), (months.get(t.date.slice(0, 7)) ?? 0) + t.grossAmount)
      );
      chart = Array.from(months.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, amount]) => ({
          key,
          label: MONTH_LABELS[Number(key.slice(5, 7)) - 1]?.slice(0, 3) ?? key,
          amount,
          hl: key === refDateStr.slice(0, 7),
        }));
    }

    const max = Math.max(1, ...chart.map((c) => c.amount));
    const pendingSettlement = txs
      .filter((t) => bookings.find((b) => b.id === t.bookingId)?.status !== 'completada')
      .reduce((s, t) => s + t.netAmount, 0);
    return { txs, chart, max, summary: summarizeTransactions(txs), pendingSettlement };
  }, [bookings, apiPayments, period]);

  const handleExport = () => {
    if (view.txs.length === 0) {
      showToast('No hay movimientos en el periodo seleccionado.', 'warning');
      return;
    }
    downloadCSV(
      `poppins-ingresos-${period}.csv`,
      ['Reserva', 'Fecha', 'Servicio', 'Subtotal RD$', 'ITBIS (18%) RD$', 'Total RD$', 'Comisión RD$', 'Neto RD$'],
      view.txs.map((t) => [
        t.bookingId,
        t.date,
        t.serviceName,
        t.subtotalAmount,
        t.itbisAmount,
        t.grossAmount,
        t.commissionAmount,
        t.netAmount,
      ])
    );
    showToast('Reporte CSV descargado.', 'success');
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const refDate = isMockMode() ? DEMO_TODAY : new Date().toISOString().slice(0, 10);
  const periodLabels: Record<Period, string> = {
    semana: 'Esta semana',
    mes: `${MONTH_LABELS[parseLocalDate(refDate).getMonth()]}`,
    todo: 'Todo el historial',
  };

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(Object.keys(periodLabels) as Period[]).map((p) => (
          <div
            key={p}
            className={`fchip ${period === p ? 'on' : ''}`}
            onClick={() => setPeriod(p)}
            role="button"
            tabIndex={0}
            style={{ textTransform: 'capitalize' }}
          >
            {periodLabels[p]}
          </div>
        ))}
      </div>

      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Subtotal servicios</div>
          <div className="vl">{formatCurrencyRD(view.summary.subtotal)}</div>
          <div className="dl">
            ITBIS (18%): {formatCurrencyRD(view.summary.itbis)} · Total:{' '}
            {formatCurrencyRD(view.summary.gross)}
          </div>
        </div>
        <div className="kpi c2">
          <div className="lb">Comisión Poppins</div>
          <div className="vl">-{formatCurrencyRD(view.summary.commission)}</div>
          <div className="dl down">Calculada por plataforma sobre subtotal sin ITBIS</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Neto a liquidar</div>
          <div className="vl" style={{ color: 'var(--ok)' }}>
            {formatCurrencyRD(view.summary.net)}
          </div>
          <div className="dl up">{view.summary.count} servicios pagados</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Pendiente por liquidar</div>
          <div className="vl">{formatCurrencyRD(view.pendingSettlement)}</div>
          <div className="dl">Servicios aún no completados</div>
        </div>
      </div>

      <div className="proto-card" style={{ marginTop: '16px' }}>
        <div className="cardhead">
          <div className="t">Facturación total · {periodLabels[period]}</div>
          <div className="a" onClick={() => navigate('/empresa/metricas')} role="button" tabIndex={0}>
            Ver métricas
          </div>
        </div>
        {view.chart.length === 0 ? (
          <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
            Sin datos para graficar.
          </div>
        ) : (
          <div className="bars">
            {view.chart.map((c) => (
              <div key={c.key} className={`bar ${c.hl ? 'hl' : ''}`} title={formatCurrencyRD(c.amount)}>
                <div
                  className="col"
                  style={{ height: `${Math.max(4, Math.round((c.amount / view.max) * 100))}%` }}
                ></div>
                <div className="lb">{c.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="proto-card" style={{ marginTop: '16px', padding: '8px 10px', overflowX: 'auto' }}>
        <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Movimientos · {view.txs.length}</span>
          <button className="tbtn pri" onClick={handleExport}>
            ⬇ Exportar CSV
          </button>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Reserva</th>
              <th>Fecha</th>
              <th>Servicio</th>
              <th>Subtotal</th>
              <th>ITBIS (18%)</th>
              <th>Total</th>
              <th>Comisión</th>
              <th>Neto</th>
            </tr>
          </thead>
          <tbody>
            {view.txs.length === 0 ? (
              <tr>
                <td colSpan={8} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
                  No hay movimientos en el periodo seleccionado.
                </td>
              </tr>
            ) : (
              view.txs.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${t.bookingId}`)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{t.bookingId}</b>
                  </td>
                  <td>{formatDateShort(t.date)}</td>
                  <td>{t.serviceName}</td>
                  <td>{formatCurrencyRD(t.subtotalAmount)}</td>
                  <td>{formatCurrencyRD(t.itbisAmount)}</td>
                  <td>
                    <b>{formatCurrencyRD(t.grossAmount)}</b>
                  </td>
                  <td style={{ color: 'var(--red)' }}>-{formatCurrencyRD(t.commissionAmount)}</td>
                  <td style={{ color: 'var(--ok)', fontWeight: 700 }}>{formatCurrencyRD(t.netAmount)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FinancesView;
