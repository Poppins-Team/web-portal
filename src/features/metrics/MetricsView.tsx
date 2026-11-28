import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository, catalogRepository, reviewRepository, staffRepository } from '@/repositories';
import { Booking, ReviewItem, ServiceItem, Staff } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatCurrencyRD } from '@/utils/format';
import { downloadCSV } from '@/utils/csv';
import { showToast } from '@/utils/toast';
import { buildTransactions, categoryMix, countByStatus, summarizeTransactions } from '@/utils/metrics';
import { MONTH_LABELS } from '@/utils/dates';

export const MetricsView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const [b, s, r, st] = await Promise.all([
        bookingRepository.list(),
        catalogRepository.list(),
        reviewRepository.list(),
        staffRepository.list(),
      ]);
      setBookings(b);
      setServices(s);
      setReviews(r);
      setStaff(st);
    } catch {
      setError('No fue posible calcular las métricas locales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const m = useMemo(() => {
    const txs = buildTransactions(bookings);
    const summary = summarizeTransactions(txs);
    const counts = countByStatus(bookings);
    const total = bookings.length || 1;
    const mix = categoryMix(bookings, services);

    const customers = new Map<string, number>();
    bookings
      .filter((b) => b.status !== 'CANCELADA')
      .forEach((b) => customers.set(b.customerName, (customers.get(b.customerName) ?? 0) + 1));
    const repeat = Array.from(customers.values()).filter((n) => n > 1).length;
    const repeatRate = customers.size ? Math.round((repeat / customers.size) * 100) : 0;

    // Tendencia de calificación por mes
    const byMonth = new Map<string, number[]>();
    reviews.forEach((r) => {
      const k = r.date.slice(0, 7);
      byMonth.set(k, [...(byMonth.get(k) ?? []), r.rating]);
    });
    const ratingTrend = Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, list]) => ({
        label: MONTH_LABELS[Number(k.slice(5, 7)) - 1].slice(0, 3),
        avg: list.reduce((s, x) => s + x, 0) / list.length,
        count: list.length,
      }));

    const staffRows = staff
      .map((s) => {
        const assigned = bookings.filter((b) => b.assignedStaffId === s.id && b.status !== 'CANCELADA');
        const completed = assigned.filter((b) => b.status === 'COMPLETADA');
        const revenue = assigned.filter((b) => b.paymentApproved).reduce((sum, b) => sum + b.totalAmount, 0);
        const staffReviews = reviews.filter((r) => r.staffName === s.name);
        const avg = staffReviews.length ? staffReviews.reduce((x, r) => x + r.rating, 0) / staffReviews.length : null;
        return { staff: s, assigned: assigned.length, completed: completed.length, revenue, avg };
      })
      .sort((a, b) => b.revenue - a.revenue);

    return {
      summary,
      ticket: summary.count ? summary.gross / summary.count : 0,
      completionRate: Math.round((counts.COMPLETADA / total) * 100),
      cancelRate: Math.round((counts.CANCELADA / total) * 100),
      repeatRate,
      mix,
      ratingTrend,
      staffRows,
    };
  }, [bookings, services, reviews, staff]);

  const handleExport = () => {
    downloadCSV(
      'poppins-metricas-personal.csv',
      ['Personal', 'Zona', 'Estado', 'Servicios asignados', 'Completados', 'Facturado RD$', 'Calificación'],
      m.staffRows.map((r) => [
        r.staff.name,
        r.staff.zone,
        r.staff.status,
        r.assigned,
        r.completed,
        r.revenue,
        r.avg !== null ? r.avg.toFixed(1) : '—',
      ])
    );
    showToast('Reporte de métricas exportado (CSV).', 'success');
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  // Donut con segmentos calculados
  let offset = 25;
  const segments = m.mix.map((seg) => {
    const el = (
      <circle
        key={seg.category}
        cx="21"
        cy="21"
        r="15.9"
        fill="none"
        stroke={seg.color}
        strokeWidth="7"
        strokeDasharray={`${seg.percent} ${100 - seg.percent}`}
        strokeDashoffset={offset}
      />
    );
    offset -= seg.percent;
    return el;
  });
  const activeCount = m.mix.reduce((s, x) => s + x.count, 0);

  const trendPoints = m.ratingTrend.map((p, i) => {
    const x = m.ratingTrend.length === 1 ? 150 : 15 + (i * 270) / (m.ratingTrend.length - 1);
    const y = 130 - ((p.avg - 1) / 4) * 110;
    return { ...p, x, y };
  });

  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1">
          <div className="lb">Ingresos totales</div>
          <div className="vl">{formatCurrencyRD(m.summary.gross)}</div>
          <div className="dl">{m.summary.count} servicios pagados</div>
        </div>
        <div className="kpi c2">
          <div className="lb">Ticket promedio</div>
          <div className="vl">{formatCurrencyRD(m.ticket)}</div>
          <div className="dl">por servicio</div>
        </div>
        <div className="kpi c3">
          <div className="lb">Tasa de finalización</div>
          <div className="vl">{m.completionRate}%</div>
          <div className="dl down">{m.cancelRate}% cancelaciones</div>
        </div>
        <div className="kpi c4">
          <div className="lb">Recompra</div>
          <div className="vl">{m.repeatRate}%</div>
          <div className="dl">hogares recurrentes</div>
        </div>
      </div>

      <div className="proto-grid2b" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Mezcla por categoría</div>
            <div className="a" onClick={() => navigate('/empresa/servicios')} role="button" tabIndex={0}>
              Catálogo
            </div>
          </div>
          <div className="donut">
            <svg width="130" height="130" viewBox="0 0 42 42" role="img" aria-label="Distribución de servicios por categoría">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#f0eae6" strokeWidth="7" />
              {segments}
              <text x="21" y="20" textAnchor="middle" fontSize="6" fontWeight="700" fill="#4F000B">
                {activeCount}
              </text>
              <text x="21" y="26" textAnchor="middle" fontSize="2.6" fill="#8a7a76">
                servicios
              </text>
            </svg>
            <div className="legend2" style={{ flex: 1 }}>
              {m.mix.map((seg) => (
                <div key={seg.category} className="li">
                  <span className="sw" style={{ background: seg.color }}></span>
                  {seg.label}
                  <span className="vl">{seg.percent}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Tendencia de calificación</div>
            <div className="a" onClick={() => navigate('/empresa/resenas')} role="button" tabIndex={0}>
              Reseñas
            </div>
          </div>
          {trendPoints.length === 0 ? (
            <div className="proto-muted" style={{ textAlign: 'center', padding: 24 }}>Sin reseñas registradas.</div>
          ) : (
            <>
              <svg width="100%" height="150" viewBox="0 0 300 150" preserveAspectRatio="none">
                <g stroke="#f0eae6" strokeWidth="1">
                  <line x1="0" y1="20" x2="300" y2="20" />
                  <line x1="0" y1="75" x2="300" y2="75" />
                  <line x1="0" y1="130" x2="300" y2="130" />
                </g>
                <polyline
                  fill="none"
                  stroke="#FF7F51"
                  strokeWidth="3"
                  strokeLinecap="round"
                  points={trendPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                />
                {trendPoints.map((p) => (
                  <circle key={p.label} cx={p.x} cy={p.y} r="4" fill="#720026" />
                ))}
              </svg>
              <div style={{ display: 'flex', justifyContent: 'space-around' }} className="proto-muted">
                {trendPoints.map((p) => (
                  <span key={p.label} style={{ textTransform: 'capitalize' }}>
                    {p.label} · <b style={{ color: 'var(--wine)' }}>{p.avg.toFixed(1)} ★</b>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="proto-card" style={{ marginTop: '16px', padding: '8px 10px', overflowX: 'auto' }}>
        <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, fontSize: '13px' }}>Desempeño del personal</span>
          <button className="tbtn pri" onClick={handleExport}>
            ⬇ Exportar reporte (CSV)
          </button>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Personal</th>
              <th>Zona</th>
              <th>Verificación</th>
              <th>Asignados</th>
              <th>Completados</th>
              <th>Facturado</th>
              <th>Calificación</th>
            </tr>
          </thead>
          <tbody>
            {m.staffRows.map((r) => (
              <tr key={r.staff.id} className="clickable" onClick={() => navigate('/empresa/personal')}>
                <td style={{ fontWeight: 600 }}>{r.staff.name}</td>
                <td>{r.staff.zone}</td>
                <td>
                  <span
                    className={`proto-badge ${r.staff.status === 'VERIFICADO' || r.staff.status === 'VERIFICADA'
                        ? 'b-ok'
                        : r.staff.status === 'PENDIENTE'
                          ? 'b-warn'
                          : 'b-wine'
                      }`}
                  >
                    {r.staff.status}
                  </span>
                </td>
                <td>{r.assigned}</td>
                <td>{r.completed}</td>
                <td>
                  <b>{formatCurrencyRD(r.revenue)}</b>
                </td>
                <td className="proto-rating">{r.avg !== null ? `★ ${r.avg.toFixed(1)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MetricsView;
