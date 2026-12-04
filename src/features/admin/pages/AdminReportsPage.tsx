import React, { useEffect, useMemo, useState } from 'react';
import { bookingRepository } from '@/repositories';
import { Booking } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { formatCurrencyRD } from '@/utils/format';
import { downloadCSV } from '@/utils/csv';
import { showToast } from '@/utils/toast';
import { adminStorage } from '../services';

/**
 * A11 · Reportes operativos (/admin/reportes)
 * Datos agregados de demostración sin exposición de identidad ni indicadores inventados.
 */
export const AdminReportsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'TODAS' | 'Express' | 'Profunda' | 'Mudanza'>('TODAS');
  const [period, setPeriod] = useState<'trimestre' | 'todo'>('todo');

  useEffect(() => {
    bookingRepository
      .list()
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  const mapCategory = (serviceName: string): 'Express' | 'Profunda' | 'Mudanza' => {
    const lower = serviceName.toLowerCase();
    if (lower.includes('express')) return 'Express';
    if (lower.includes('mudanza')) return 'Mudanza';
    return 'Profunda';
  };

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (period === 'trimestre' && b.date < '2026-10-01') return false;
      if (categoryFilter !== 'TODAS' && mapCategory(b.serviceName) !== categoryFilter) return false;
      return true;
    });
  }, [bookings, categoryFilter, period]);

  const report = useMemo(() => {
    const active = filtered.filter((b) => b.status !== 'cancelada');
    const total = active.length || 1;
    const catCounts = {
      Express: active.filter((b) => mapCategory(b.serviceName) === 'Express').length,
      Profunda: active.filter((b) => mapCategory(b.serviceName) === 'Profunda').length,
      Mudanza: active.filter((b) => mapCategory(b.serviceName) === 'Mudanza').length,
    };

    const byMonthMap = new Map<string, { label: string; count: number; amount: number }>();
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    active.forEach((b) => {
      const key = b.date.slice(0, 7);
      const label = monthNames[Number(key.slice(5, 7)) - 1] ?? key;
      const cur = byMonthMap.get(key) ?? { label, count: 0, amount: 0 };
      cur.count += 1;
      cur.amount += b.totalAmount;
      byMonthMap.set(key, cur);
    });
    const monthly = Array.from(byMonthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, v]) => ({ key, ...v }));
    const maxCount = Math.max(1, ...monthly.map((m) => m.count));

    const snap = adminStorage.getSnapshot();
    return {
      activeCount: active.length,
      completedCount: active.filter((b) => b.status === 'completada').length,
      totalVolume: active.reduce((s, b) => s + b.totalAmount, 0),
      certifiedCompanies: snap.companies.filter((c) => c.status === 'certificada').length,
      catRows: [
        { name: 'Express', count: catCounts.Express, pct: Math.round((catCounts.Express / total) * 100), color: 'var(--coral)' },
        { name: 'Profunda', count: catCounts.Profunda, pct: Math.round((catCounts.Profunda / total) * 100), color: 'var(--wine)' },
        { name: 'Mudanza', count: catCounts.Mudanza, pct: Math.round((catCounts.Mudanza / total) * 100), color: 'var(--tang)' },
      ],
      monthly,
      maxCount,
    };
  }, [filtered]);

  const handleExport = () => {
    downloadCSV(
      'poppins-admin-reporte-demo.csv',
      ['Categoría', 'Servicios (demo)', 'Participación %'],
      report.catRows.map((c) => [c.name, c.count, `${c.pct}%`])
    );
    showToast('Reporte agregado de demostración exportado (CSV).', 'success');
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {(['TODAS', 'Express', 'Profunda', 'Mudanza'] as const).map((c) => (
          <div
            key={c}
            className={`fchip ${categoryFilter === c ? 'on' : ''}`}
            onClick={() => setCategoryFilter(c)}
            role="button"
            tabIndex={0}
          >
            {c === 'TODAS' ? 'Todas las categorías' : c}
          </div>
        ))}
        <select
          className="fselect"
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          aria-label="Período de consulta"
        >
          <option value="todo">Todo el escenario demo</option>
          <option value="trimestre">Último trimestre</option>
        </select>
        <span className="proto-badge b-tang" style={{ marginLeft: 'auto' }}>
          Datos de demostración
        </span>
      </div>

      <div className="kpis" style={{ marginBottom: '16px' }}>
        <div className="kpi c1">
          <div className="lb">Servicios activos / completados</div>
          <div className="vl">{report.activeCount}</div>
          <div className="dl">{report.completedCount} completados</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Volumen bruto demo</div>
          <div className="vl">{formatCurrencyRD(report.totalVolume)}</div>
          <div className="dl">Agregado sin datos reales</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Empresas certificadas</div>
          <div className="vl">{report.certifiedCompanies}</div>
          <div className="dl">Elegibles en marketplace</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Categorías MVP</div>
          <div className="vl">3</div>
          <div className="dl">Express · Profunda · Mudanza</div>
        </div>
      </div>

      <div className="proto-grid2">
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Volumen por mes · datos demo</div>
            <button className="tbtn pri" onClick={handleExport}>
              ⬇ Exportar CSV
            </button>
          </div>
          {report.monthly.length === 0 ? (
            <p className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>
              Sin registros para el filtro seleccionado.
            </p>
          ) : (
            <div className="bars">
              {report.monthly.map((m, i) => (
                <div
                  key={m.key}
                  className={`bar ${i === report.monthly.length - 1 ? 'hl' : ''}`}
                  title={`${m.label}: ${m.count} servicios · ${formatCurrencyRD(m.amount)}`}
                >
                  <div
                    className="col"
                    style={{ height: `${Math.max(12, Math.round((m.count / report.maxCount) * 100))}%` }}
                  />
                  <div className="lb">
                    {m.label} ({m.count})
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Distribución por categoría</div>
          </div>
          {report.catRows.map((row) => (
            <div key={row.name} className="proto-progress">
              <div className="pl">
                <span>{row.name}</span>
                <b>
                  {row.pct}% ({row.count})
                </b>
              </div>
              <div className="track">
                <div className="fill" style={{ width: `${row.pct}%`, background: row.color }} />
              </div>
            </div>
          ))}
          <div className="proto-muted" style={{ marginTop: '14px' }}>
            Los filtros recalculan en vivo desde los fixtures locales, sin exposición de datos personales.
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminReportsPage;
