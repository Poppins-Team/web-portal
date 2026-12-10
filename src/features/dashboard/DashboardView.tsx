import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  availabilityRepository,
  bookingRepository,
  companyRepository,
  financeRepository,
} from '@/repositories';
import type { Agenda, Booking, CompanyMetrics, CompanyProfile } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { getErrorMessage } from '@/lib/api';
import { formatCurrencyRD, formatDateShort } from '@/utils/format';
import { hoyEnSantoDomingo } from '@/utils/dates';
import { STATUS_BADGE, STATUS_LABELS } from '@/utils/metrics';
import { useSoloLectura } from '@/store/authStore';
import { PrimerosPasos } from './PrimerosPasos';

function porcentaje(tasa: number | null): string {
  return tasa === null ? '—' : `${Math.round(tasa * 1000) / 10} %`;
}

/**
 * Panel principal. Los KPI salen de `GET /empresa/metricas` (mes en curso) y la agenda del día de
 * `GET /empresa/agenda?vista=dia`; el navegador no suma ni calcula montos. "Requieren revisión" es el
 * `total` de `GET /empresa/reservas?requiereRevision=true`.
 */
export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const soloLectura = useSoloLectura();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState('');
  const [metrics, setMetrics] = useState<CompanyMetrics | null>(null);
  const [agenda, setAgenda] = useState<Agenda | null>(null);
  const [recent, setRecent] = useState<Booking[]>([]);
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [enRevision, setEnRevision] = useState(0);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const hoy = hoyEnSantoDomingo();
      const [m, a, r, c, rev] = await Promise.all([
        financeRepository.getMetrics({ from: `${hoy.slice(0, 8)}01`, to: hoy }),
        availabilityRepository.getAgenda({ from: hoy, to: hoy, view: 'dia' }),
        bookingRepository.list({ limite: 5 }),
        companyRepository.getProfile(),
        // DEC-06: solo el total de las marcadas para revisión.
        bookingRepository.list({ requiresReview: true, limite: 1 }),
      ]);
      setToday(hoy);
      setMetrics(m);
      setAgenda(a);
      setRecent(r.items);
      setCompany(c);
      setEnRevision(rev.total);
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible cargar el panel.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error || !metrics || !agenda || !company) {
    return <ErrorState message={error ?? 'No fue posible cargar el panel.'} onRetry={loadData} />;
  }

  const todayBookings = agenda.slots
    .flatMap((s) => s.bookings)
    .sort((a, b) => a.time.localeCompare(b.time));
  const maxCategory = Math.max(1, ...metrics.servicesByCategory.map((c) => c.completed));

  return (
    <div className="proto-pane">
      {!soloLectura && <PrimerosPasos />}
      <div className="kpis">
        <div className="kpi c1" onClick={() => navigate('/empresa/agenda')} style={{ cursor: 'pointer' }} title="Ver agenda">
          <div className="lb">Sin personal asignado hoy</div>
          <div className="vl">{agenda.unassigned.length}</div>
          <div className="dl">Reservas por asignar</div>
        </div>
        <div className="kpi c2" onClick={() => navigate('/empresa/agenda')} style={{ cursor: 'pointer' }} title="Ver agenda">
          <div className="lb">Servicios hoy</div>
          <div className="vl">{todayBookings.length}</div>
          <div className="dl">{formatDateShort(today)}</div>
        </div>
        <div className="kpi c3" onClick={() => navigate('/empresa/ingresos')} style={{ cursor: 'pointer' }} title="Ver ingresos">
          <div className="lb">Ingresos del mes</div>
          <div className="vl">{formatCurrencyRD(metrics.grossIncome)}</div>
          <div className="dl up">Neto {formatCurrencyRD(metrics.netIncome)}</div>
        </div>
        <div
          className="kpi c2"
          onClick={() => navigate('/empresa/reservas?requiereRevision=true')}
          style={{ cursor: 'pointer' }}
          title="Ver reservas que requieren revisión"
          aria-label={`Requieren revisión: ${enRevision}`}
        >
          <div className="lb">Requieren revisión</div>
          <div className="vl">{enRevision}</div>
          <div className="dl">Atrasadas o con personal retirado</div>
        </div>
        <div className="kpi c4" onClick={() => navigate('/empresa/resenas')} style={{ cursor: 'pointer' }} title="Ver reseñas">
          <div className="lb">Calificación</div>
          <div className="vl">{company.totalReviews > 0 ? `${company.rating} ★` : '—'}</div>
          <div className="dl">{company.totalReviews} reseñas</div>
        </div>
      </div>

      <div className="proto-grid2" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Servicios completados · mes en curso</div>
            <div className="a" onClick={() => navigate('/empresa/metricas')} role="button" tabIndex={0}>
              Ver métricas
            </div>
          </div>
          {metrics.servicesByCategory.length === 0 ? (
            <div className="proto-muted" style={{ padding: '16px 0', textAlign: 'center' }}>
              Aún no hay servicios completados este mes.
            </div>
          ) : (
            metrics.servicesByCategory.map((c) => (
              <div key={c.id} className="proto-progress">
                <div className="pl">
                  <span>{c.name}</span>
                  <b>{c.completed}</b>
                </div>
                <div className="track">
                  <div
                    className="fill"
                    style={{ width: `${(c.completed / maxCategory) * 100}%`, background: 'var(--wine)' }}
                  ></div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Agenda del día</div>
            <div className="a" onClick={() => navigate('/empresa/agenda')} role="button" tabIndex={0}>
              Agenda
            </div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            {todayBookings.length === 0 ? (
              <div className="proto-muted" style={{ padding: '16px 0', textAlign: 'center' }}>
                No hay servicios programados para hoy.
              </div>
            ) : (
              todayBookings.map((b, idx) => (
                <div
                  key={b.id}
                  onClick={() => navigate(`/empresa/reservas/${b.id}`)}
                  className="hover:bg-[#fdf6f2] px-2 rounded-lg transition-colors"
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '11px 8px',
                    borderBottom: idx < todayBookings.length - 1 ? '1px solid var(--line)' : 'none',
                    cursor: 'pointer',
                    alignItems: 'center',
                  }}
                >
                  <b style={{ color: idx === 0 ? 'var(--tang)' : 'var(--wine)', width: '64px' }}>{b.time}</b>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }} className="truncate">
                      {b.category} · {b.code}
                    </div>
                    <div className="proto-muted truncate">
                      {b.sector} · {b.staffName || 'sin asignar'}
                    </div>
                  </div>
                  <span className={`proto-badge ${b.staffId ? STATUS_BADGE[b.status] : 'b-warn'}`}>
                    {b.staffId ? STATUS_LABELS[b.status] : 'Asignar'}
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
                <th>Servicio</th>
                <th>Fecha</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((b) => (
                <tr key={b.id} className="clickable" onClick={() => navigate(`/empresa/reservas/${b.id}`)}>
                  <td>
                    <b style={{ color: 'var(--red)', fontFamily: 'monospace' }}>{b.code}</b>
                  </td>
                  <td>{b.serviceName}</td>
                  <td>{formatDateShort(b.date)}</td>
                  <td>
                    <span className={`proto-badge ${STATUS_BADGE[b.status]}`}>{STATUS_LABELS[b.status]}</span>
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={4} className="proto-muted" style={{ textAlign: 'center' }}>
                    Todavía no tienes reservas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Indicadores del mes</div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Puntualidad</span>
              <b>{porcentaje(metrics.punctuality.rate)}</b>
            </div>
            <div className="proto-muted">
              {metrics.punctuality.onTime} de {metrics.punctuality.measured} servicios a tiempo
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Hogares que repiten</span>
              <b>{porcentaje(metrics.repurchase.rate)}</b>
            </div>
            <div className="proto-muted">
              {metrics.repurchase.repeating} de {metrics.repurchase.households} hogares
            </div>
          </div>
          <div className="proto-progress">
            <div className="pl">
              <span>Ticket promedio</span>
              <b>{formatCurrencyRD(metrics.averageTicket)}</b>
            </div>
            <div className="proto-muted">{metrics.paidBookings} reservas pagadas</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
