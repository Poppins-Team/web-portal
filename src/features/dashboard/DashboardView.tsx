import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository, companyRepository } from '@/repositories';
import { Booking, CompanyProfile } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { DEMO_TODAY, addDays, parseHour, parseLocalDate, toISODate, DAY_LABELS } from '@/utils/dates';
import {
  buildTransactions,
  countByStatus,
  summarizeTransactions,
  STATUS_BADGE,
  STATUS_LABELS,
} from '@/utils/metrics';

/**
 * W02 · Panel principal
 * KPIs, agenda del día, estados y reservas recientes calculados desde registros locales.
 */
export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [bookingsData, companyData] = await Promise.all([
        bookingRepository.list(),
        companyRepository.getProfile(),
      ]);
      setBookings(bookingsData);
      setCompany(companyData);
    } catch {
      setError('No fue posible cargar los datos locales del panel.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const data = useMemo(() => {
    const active = bookings.filter((b) => b.status !== 'cancelada');
    const today = active
      .filter((b) => b.date === DEMO_TODAY)
      .sort((a, b) => parseHour(a.time) - parseHour(b.time));
    const txs = buildTransactions(bookings);
    const monthPrefix = DEMO_TODAY.slice(0, 7);
    const monthIncome = summarizeTransactions(txs.filter((t) => t.date.startsWith(monthPrefix)));
    const unassigned = active.filter((b) => b.status === 'confirmada' && !b.assignedStaffId);

    // Ingresos de los últimos 7 días (incluye hoy)
    const ref = parseLocalDate(DEMO_TODAY);
    const days = Array.from({ length: 7 }, (_, i) => addDays(ref, i - 6));
    const chart = days.map((d) => {
      const iso = toISODate(d);
      const amount = txs.filter((t) => t.date === iso).reduce((s, t) => s + t.grossAmount, 0);
      return { iso, label: `${DAY_LABELS[d.getDay()]} ${d.getDate()}`, amount };
    });
    const maxChart = Math.max(1, ...chart.map((c) => c.amount));

    const recent = [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

    return {
      active,
      today,
      monthIncome,
      unassigned,
      chart,
      maxChart,
      recent,
      statusCounts: countByStatus(bookings),
    };
  }, [bookings]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const statusRows: { key: keyof typeof STATUS_LABELS; color: string }[] = [
    { key: 'confirmada', color: 'var(--wine)' },
    { key: 'en_camino', color: 'var(--tang)' },
    { key: 'en_ejecucion', color: 'var(--coral)' },
    { key: 'completada', color: 'var(--ok)' },
    { key: 'cancelada', color: 'var(--sub)' },
  ];
  const totalStatus = Math.max(1, bookings.length);

  return (
    <div className="proto-pane">
      <div className="kpis">
        <div className="kpi c1" onClick={() => navigate('/empresa/reservas')} style={{ cursor: 'pointer' }} title="Ver reservas">
          <div className="lb">Reservas activas</div>
          <div className="vl">{data.active.length}</div>
          <div className="dl">{data.unassigned.length} sin personal asignado</div>
        </div>
        <div className="kpi c2" onClick={() => navigate('/empresa/agenda')} style={{ cursor: 'pointer' }} title="Ver agenda">
          <div className="lb">Servicios hoy</div>
          <div className="vl">{data.today.length}</div>
          <div className="dl">{formatDateShort(DEMO_TODAY)} · fecha demo</div>
        </div>
        <div className="kpi c3" onClick={() => navigate('/empresa/ingresos')} style={{ cursor: 'pointer' }} title="Ver ingresos">
          <div className="lb">Ingresos del mes</div>
          <div className="vl">{formatCurrencyRD(data.monthIncome.gross)}</div>
          <div className="dl up">Neto {formatCurrencyRD(data.monthIncome.net)}</div>
        </div>
        <div className="kpi c4" onClick={() => navigate('/empresa/resenas')} style={{ cursor: 'pointer' }} title="Ver reseñas">
          <div className="lb">Calificación</div>
          <div className="vl">{company?.rating ?? '—'} ★</div>
          <div className="dl">{company?.totalReviews ?? 0} reseñas</div>
        </div>
      </div>

      <div className="proto-grid2" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Ingresos · últimos 7 días</div>
            <div className="a" onClick={() => navigate('/empresa/metricas')} role="button" tabIndex={0}>
              Ver métricas
            </div>
          </div>
          <div className="bars">
            {data.chart.map((c) => (
              <div key={c.iso} className={`bar ${c.iso === DEMO_TODAY ? 'hl' : ''}`} title={formatCurrencyRD(c.amount)}>
                <div className="col" style={{ height: `${Math.max(4, Math.round((c.amount / data.maxChart) * 100))}%` }}></div>
                <div className="lb">{c.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Agenda del día</div>
            <div className="a" onClick={() => navigate('/empresa/agenda')} role="button" tabIndex={0}>
              Agenda
            </div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            {data.today.length === 0 ? (
              <div className="proto-muted" style={{ padding: '16px 0', textAlign: 'center' }}>
                No hay servicios programados para hoy.
              </div>
            ) : (
              data.today.map((b, idx) => (
                <div
                  key={b.id}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                  className="hover:bg-[#fdf6f2] px-2 rounded-lg transition-colors"
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '11px 8px',
                    borderBottom: idx < data.today.length - 1 ? '1px solid var(--line)' : 'none',
                    cursor: 'pointer',
                    alignItems: 'center',
                  }}
                >
                  <b style={{ color: idx === 0 ? 'var(--tang)' : 'var(--wine)', width: '64px' }}>{b.time}</b>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }} className="truncate">
                      {b.serviceName} · {b.customerName}
                    </div>
                    <div className="proto-muted truncate">
                      {b.zone} · {b.assignedStaffName || 'sin asignar'}
                    </div>
                  </div>
                  <span className={`proto-badge ${b.assignedStaffId ? STATUS_BADGE[b.status] : 'b-warn'}`}>
                    {b.assignedStaffId ? STATUS_LABELS[b.status] : 'Asignar'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="proto-grid2" style={{ marginTop: '16px' }}>
        <div className="proto-card" style={{ padding: '18px 10px 8px' }}>
          <div className="cardhead" style={{ padding: '0 10px' }}>
            <div className="t">Reservas recientes</div>
            <div className="a" onClick={() => navigate('/empresa/reservas')} role="button" tabIndex={0}>
              Ver todas
            </div>
          </div>
          <table className="proto-table">
            <thead>
              <tr>
                <th>Reserva</th>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Fecha</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.map((b) => (
                <tr key={b.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${b.id}`)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.id}</b>
                  </td>
                  <td>{b.customerName}</td>
                  <td>{b.serviceName}</td>
                  <td>{formatDateShort(b.date)}</td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Estados del servicio</div>
          </div>
          {statusRows.map((row) => {
            const count = data.statusCounts[row.key];
            return (
              <div
                key={row.key}
                className="proto-progress"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/empresa/reservas?status=${row.key}`)}
                title={`Filtrar reservas ${STATUS_LABELS[row.key]}`}
              >
                <div className="pl">
                  <span>{STATUS_LABELS[row.key]}</span>
                  <b>{count}</b>
                </div>
                <div className="track">
                  <div className="fill" style={{ width: `${(count / totalStatus) * 100}%`, background: row.color }}></div>
                </div>
              </div>
            );
          })}
          <div className="proto-muted" style={{ marginTop: '10px' }}>
            CONFIRMADA = pago aprobado por la plataforma.
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
