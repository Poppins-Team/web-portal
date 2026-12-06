import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { financeRepository } from '@/repositories';
import type { CompanyMetrics } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { downloadText } from '@/utils/csv';
import { showToast } from '@/utils/toast';
import { getErrorMessage } from '@/lib/api';
import { rangoPeriodo, type Periodo } from '@/utils/dates';

const PERIODOS: Record<Periodo, string> = {
  semana: 'Esta semana',
  mes: 'Este mes',
  trimestre: 'Últimos 90 días',
  todo: 'Todo el historial',
};

/** La API entrega tasas como proporción (0 a 1); aquí solo se les da formato. */
function porcentaje(tasa: number | null): string {
  return tasa === null ? '—' : `${Math.round(tasa * 1000) / 10}%`;
}

/**
 * Métricas del negocio. Todo sale de `GET /empresa/metricas?desde&hasta` (KPI, mezcla por categoría,
 * tendencia de calificación, puntualidad y recompra); la exportación usa `formato=csv`. El
 * navegador no recalcula nada.
 */
export const MetricsView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<CompanyMetrics | null>(null);
  const [period, setPeriod] = useState<Periodo>('mes');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setMetrics(await financeRepository.getMetrics(rangoPeriodo(period)));
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar las métricas.'));
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    try {
      const csv = await financeRepository.exportMetricsCsv(rangoPeriodo(period));
      downloadText(`poppins-metricas-${period}.csv`, csv);
      showToast('Reporte de métricas exportado (CSV).', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'No se pudo exportar el reporte.'), 'error');
    }
  };

  if (loading && !metrics) return <LoadingSkeleton rows={5} />;
  if (error || !metrics) return <ErrorState message={error ?? 'No fue posible cargar las métricas.'} onRetry={load} />;

  const m = metrics;
  const maxCategoria = Math.max(1, ...m.servicesByCategory.map((c) => c.completed));
  const trend = m.ratingTrend.map((p, i) => {
    const x = m.ratingTrend.length === 1 ? 150 : 15 + (i * 270) / (m.ratingTrend.length - 1);
    const y = 130 - ((p.average - 1) / 4) * 110;
    return { ...p, x, y };
  });

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(Object.keys(PERIODOS) as Periodo[]).map((p) => (
          <div key={p} className={`fchip ${period === p ? 'on' : ''}`} onClick={() => setPeriod(p)} role="button" tabIndex={0}>
            {PERIODOS[p]}
          </div>
        ))}
        <button className="tbtn pri" style={{ marginLeft: 'auto' }} onClick={handleExport}>
          ⬇ Exportar reporte (CSV)
        </button>
      </div>

      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Ingresos brutos</div>
          <div className="vl">{formatCurrencyRD(m.grossIncome)}</div>
          <div className="dl">{m.paidBookings} reservas pagadas</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Ticket promedio</div>
          <div className="vl">{formatCurrencyRD(m.averageTicket)}</div>
          <div className="dl">por reserva pagada</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Puntualidad</div>
          <div className="vl">{porcentaje(m.punctuality.rate)}</div>
          <div className="dl">
            {m.punctuality.onTime} de {m.punctuality.measured} a tiempo (tolerancia {m.punctualityToleranceMinutes} min)
          </div>
        </div>
        <div className="kpi c4">
          <div className="lb">Recompra</div>
          <div className="vl">{porcentaje(m.repurchase.rate)}</div>
          <div className="dl">
            {m.repurchase.repeating} de {m.repurchase.households} hogares repiten
          </div>
        </div>
      </div>

      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Servicios completados por categoría</div>
            <div className="a" onClick={() => navigate('/empresa/servicios')} role="button" tabIndex={0}>
              Catálogo
            </div>
          </div>
          {m.servicesByCategory.length === 0 ? (
            <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
              Sin servicios completados en este periodo.
            </div>
          ) : (
            m.servicesByCategory.map((c) => (
              <div key={c.id} className="proto-progress">
                <div className="pl">
                  <span>{c.name}</span>
                  <b>{c.completed}</b>
                </div>
                <div className="track">
                  <div className="fill" style={{ width: `${(c.completed / maxCategoria) * 100}%`, background: 'var(--wine)' }}></div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tendencia de calificación (por semana)</div>
            <div className="a" onClick={() => navigate('/empresa/resenas')} role="button" tabIndex={0}>
              Reseñas
            </div>
          </div>
          {trend.length === 0 ? (
            <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>Sin reseñas en este periodo.</div>
          ) : (
            <>
              <svg width="100%" height="150" viewBox="0 0 300 150" preserveAspectRatio="none">
                <g stroke="#f0eae6" strokeWidth="1">
                  <line x1="0" y1="20" x2="300" y2="20" />
                  <line x1="0" y1="75" x2="300" y2="75" />
                  <line x1="0" y1="130" x2="300" y2="130" />
                </g>
                <polyline fill="none" stroke="#FF7F51" strokeWidth="3" strokeLinecap="round" points={trend.map((p) => `${p.x},${p.y}`).join(' ')} />
                {trend.map((p) => (
                  <circle key={p.week} cx={p.x} cy={p.y} r="4" fill="#720026" />
                ))}
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap' }} className="proto-muted">
                {trend.map((p) => (
                  <span key={p.week}>
                    {formatDateShort(p.week.slice(0, 10))} · <b style={{ color: 'var(--wine)' }}>{p.average} ★</b> ({p.reviews})
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MetricsView;
