import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import { Booking } from '@/types';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { showToast } from '@/utils/toast';
import { downloadCSV } from '@/utils/csv';
import { buildTransactions, summarizeTransactions, COMMISSION_RATE } from '@/utils/metrics';
import { DEMO_TODAY, DAY_LABELS, MONTH_LABELS, addDays, parseLocalDate, startOfWeek, toISODate } from '@/utils/dates';

type Period = 'semana' | 'mes' | 'todo';

/**
 * W08 · Pagos e ingresos
 * Bruto, comisión y neto derivados de reservas con pago aprobado. Cifras simuladas, sin liquidación real.
 */
export const FinancesView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [period, setPeriod] = useState<Period>('mes');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      setBookings(await bookingRepository.list());
    } catch {
      setError('No fue posible cargar los movimientos locales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const view = useMemo(() => {
    const all = buildTransactions(bookings);
    const ref = parseLocalDate(DEMO_TODAY);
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
        hl: isos[i] === DEMO_TODAY,
      }));
    } else if (period === 'mes') {
      const prefix = DEMO_TODAY.slice(0, 7);
      txs = all.filter((t) => t.date.startsWith(prefix));
      // Agrupado por semana del mes
      const weeks = [1, 8, 15, 22, 29];
      chart = weeks.map((startDay, i) => {
        const endDay = startDay + 6;
        const amount = txs
          .filter((t) => {
            const d = parseLocalDate(t.date).getDate();
            return d >= startDay && d <= endDay;
          })
          .reduce((s, t) => s + t.grossAmount, 0);
        return { key: `w${i}`, label: `Sem ${i + 1}`, amount, hl: ref.getDate() >= startDay && ref.getDate() <= endDay };
      });
    } else {
      const months = new Map<string, number>();
      all.forEach((t) => months.set(t.date.slice(0, 7), (months.get(t.date.slice(0, 7)) ?? 0) + t.grossAmount));
      chart = Array.from(months.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, amount]) => ({
          key,
          label: MONTH_LABELS[Number(key.slice(5, 7)) - 1].slice(0, 3),
          amount,
          hl: key === DEMO_TODAY.slice(0, 7),
        }));
    }

    const max = Math.max(1, ...chart.map((c) => c.amount));
    const pendingSettlement = txs
      .filter((t) => bookings.find((b) => b.id === t.bookingId)?.status !== 'COMPLETADA')
      .reduce((s, t) => s + t.netAmount, 0);
    return { txs, chart, max, summary: summarizeTransactions(txs), pendingSettlement };
  }, [bookings, period]);

  const handleExport = () => {
    if (view.txs.length === 0) {
      showToast('No hay movimientos en el periodo seleccionado.', 'warning');
      return;
    }
    downloadCSV(
      `poppins-ingresos-${period}.csv`,
      ['Reserva', 'Fecha', 'Servicio', 'Bruto RD$', 'Comisión RD$', 'Neto RD$'],
      view.txs.map((t) => [t.bookingId, t.date, t.serviceName, t.grossAmount, t.commissionAmount, t.netAmount])
    );
    showToast('Reporte CSV generado localmente.', 'success');
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const periodLabels: Record<Period, string> = {
    semana: 'Esta semana',
    mes: `${MONTH_LABELS[parseLocalDate(DEMO_TODAY).getMonth()]}`,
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
        <span className="proto-muted" style={{ marginLeft: 'auto' }}>
          Cifras simuladas · sin liquidación real
        </span>
      </div>

      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Ingresos brutos</div>
          <div className="vl">{formatCurrencyRD(view.summary.gross)}</div>
          <div className="dl">{view.summary.count} servicios pagados</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Comisión Poppins ({COMMISSION_RATE * 100}%)</div>
          <div className="vl">-{formatCurrencyRD(view.summary.commission)}</div>
          <div className="dl down">Retención de plataforma</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Neto</div>
          <div className="vl" style={{ color: 'var(--ok)' }}>{formatCurrencyRD(view.summary.net)}</div>
          <div className="dl up">Ingreso neto del periodo</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Pendiente por liquidar</div>
          <div className="vl">{formatCurrencyRD(view.pendingSettlement)}</div>
          <div className="dl">Servicios aún no completados</div>
        </div>
      </div>

      <div className="proto-card" style={{ marginTop: '16px' }}>
        <div className="cardhead">
          <div className="t">Ingresos brutos · {periodLabels[period]}</div>
          <div className="a" onClick={() => navigate('/empresa/metricas')} role="button" tabIndex={0}>
            Ver métricas
          </div>
        </div>
        {view.chart.length === 0 ? (
          <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>Sin datos para graficar.</div>
        ) : (
          <div className="bars">
            {view.chart.map((c) => (
              <div key={c.key} className={`bar ${c.hl ? 'hl' : ''}`} title={formatCurrencyRD(c.amount)}>
                <div className="col" style={{ height: `${Math.max(4, Math.round((c.amount / view.max) * 100))}%` }}></div>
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
              <th>Bruto</th>
              <th>Comisión</th>
              <th>Neto</th>
              <th>Pago</th>
            </tr>
          </thead>
          <tbody>
            {view.txs.length === 0 ? (
              <tr>
                <td colSpan={7} className="proto-muted" style={{ textAlign: 'center', padding: 28 }}>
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
                  <td>
                    <b>{formatCurrencyRD(t.grossAmount)}</b>
                  </td>
                  <td style={{ color: 'var(--red)' }}>-{formatCurrencyRD(t.commissionAmount)}</td>
                  <td style={{ color: 'var(--ok)', fontWeight: 700 }}>{formatCurrencyRD(t.netAmount)}</td>
                  <td>
                    <span className="proto-badge b-ok">Aprobado (simulado)</span>
                  </td>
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
