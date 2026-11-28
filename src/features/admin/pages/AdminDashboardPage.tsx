import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository } from '@/repositories';
import { Booking } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { adminStorage } from '../services';
import { AdminStoreSnapshot } from '../types';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { countByStatus, STATUS_LABELS } from '@/utils/metrics';
import { formatDateTime } from '@/utils/format';

type PeriodFilter = '7d' | '30d' | 'todo';

/**
 * A02 · Dashboard global (/admin/dashboard)
 * Indicadores calculados desde los fixtures locales; cambian al actuar en los módulos.
 */
export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snap, setSnap] = useState<AdminStoreSnapshot | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [period, setPeriod] = useState<PeriodFilter>('30d');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const b = await bookingRepository.list();
      setBookings(b);
      setSnap(adminStorage.getSnapshot());
    } catch {
      setError('No se pudo cargar el resumen global de demostración.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredBookings = useMemo(() => {
    if (period === 'todo') return bookings;
    const cutoff = period === '7d' ? '2026-11-10' : '2026-10-20';
    return bookings.filter((b) => b.date >= cutoff);
  }, [bookings, period]);

  if (loading || !snap || !user) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const activeUsers = snap.users.filter((u) => u.status === 'ACTIVA').length;
  const certifiedCompanies = snap.companies.filter((c) => c.status === 'CERTIFICADA').length;
  const pendingCompanies = snap.companies.filter(
    (c) => c.status === 'PENDIENTE' || c.status === 'EN_REVISION'
  ).length;
  const pendingVerifications = snap.verifications.filter((v) => v.status === 'PENDIENTE').length;
  const openTickets = snap.tickets.filter(
    (t) => t.status !== 'RESUELTO' && t.status !== 'CERRADO'
  ).length;
  const reportedReviews = snap.reviews.filter((r) => r.status === 'REPORTADA').length;

  const statusCounts = countByStatus(filteredBookings);
  const statusBars = (Object.keys(STATUS_LABELS) as (keyof typeof STATUS_LABELS)[]).map((st) => ({
    key: st,
    label: STATUS_LABELS[st],
    count: statusCounts[st],
  }));
  const maxStatus = Math.max(1, ...statusBars.map((s) => s.count));

  const recentAudit = snap.audit.slice(0, 4);

  return (
    <div className="proto-pane">
      <div className="filterbar" style={{ alignItems: 'center' }}>
        {([
          { id: '7d', label: 'Últimos 7 días' },
          { id: '30d', label: 'Últimos 30 días' },
          { id: 'todo', label: 'Todo el escenario' },
        ] as { id: PeriodFilter; label: string }[]).map((p) => (
          <div
            key={p.id}
            className={`fchip ${period === p.id ? 'on' : ''}`}
            onClick={() => setPeriod(p.id)}
            role="button"
            tabIndex={0}
          >
            {p.label}
          </div>
        ))}
        <span className="proto-muted" style={{ marginLeft: 'auto' }}>
          Datos de demostración · sin datos restringidos en tarjetas
        </span>
      </div>

      {/* 4 KPIs globales calculados */}
      <div className="kpis">
        <div
          className="kpi c1"
          style={{ cursor: hasPermission(user.role, 'users:view') ? 'pointer' : 'default' }}
          onClick={() => hasPermission(user.role, 'users:view') && navigate('/admin/usuarios')}
        >
          <div className="lb">Usuarios registrados</div>
          <div className="vl">{snap.users.length}</div>
          <div className="dl up">{activeUsers} cuentas activas</div>
        </div>

        <div
          className="kpi c2"
          style={{ cursor: hasPermission(user.role, 'companies:certify') ? 'pointer' : 'default' }}
          onClick={() => hasPermission(user.role, 'companies:certify') && navigate('/admin/empresas')}
        >
          <div className="lb">Empresas</div>
          <div className="vl">{snap.companies.length}</div>
          <div className="dl up">{certifiedCompanies} certificadas</div>
        </div>

        <div
          className="kpi c3"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/admin/soporte')}
        >
          <div className="lb">Tickets abiertos</div>
          <div className="vl">{openTickets}</div>
          <div className="dl">{snap.tickets.length} en historial</div>
        </div>

        <div
          className="kpi c4"
          style={{ cursor: hasPermission(user.role, 'verifications:review') ? 'pointer' : 'default' }}
          onClick={() =>
            hasPermission(user.role, 'verifications:review') && navigate('/admin/verificaciones')
          }
        >
          <div className="lb">Verificaciones pendientes</div>
          <div className="vl">{pendingVerifications}</div>
          <div className="dl">Expedientes de personal</div>
        </div>
      </div>

      {/* Gráfica de reservas por estado + Atención pendiente */}
      <div className="proto-grid2" style={{ marginTop: '16px' }}>
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Reservas por estado · {filteredBookings.length} total</div>
            <div className="a" onClick={() => navigate('/admin/reservas')} role="button" tabIndex={0}>
              Supervisar reservas
            </div>
          </div>
          <div className="bars">
            {statusBars.map((s) => (
              <div
                key={s.key}
                className={`bar ${s.key === 'CONFIRMADA' ? 'hl' : ''}`}
                title={`${s.label}: ${s.count}`}
              >
                <div
                  className="col"
                  style={{ height: `${Math.max(8, Math.round((s.count / maxStatus) * 100))}%` }}
                />
                <div className="lb">
                  {s.label} ({s.count})
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Atención pendiente</div>
          </div>
          <div style={{ fontSize: '12.5px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '11px 0',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: '18px' }}>🏢</span>
              <div>
                <div style={{ fontWeight: 600 }}>Certificación · {pendingCompanies}</div>
                <div className="proto-muted">Empresas pendientes o en revisión</div>
              </div>
              <button
                className="tbtn"
                style={{ marginLeft: 'auto' }}
                onClick={() => navigate('/admin/empresas')}
              >
                Revisar
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '11px 0',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: '18px' }}>🪪</span>
              <div>
                <div style={{ fontWeight: 600 }}>Identidad · {pendingVerifications}</div>
                <div className="proto-muted">Personal esperando verificación demo</div>
              </div>
              <button
                className="tbtn pri"
                style={{ marginLeft: 'auto' }}
                onClick={() => navigate('/admin/verificaciones')}
              >
                Evaluar
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '11px 0',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: '18px' }}>⚠️</span>
              <div>
                <div style={{ fontWeight: 600 }}>Incidencias · {openTickets}</div>
                <div className="proto-muted">Tickets abiertos o escalados</div>
              </div>
              <button
                className="tbtn dg"
                style={{ marginLeft: 'auto' }}
                onClick={() => navigate('/admin/soporte')}
              >
                Atender
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '11px 0' }}>
              <span style={{ fontSize: '18px' }}>⭐</span>
              <div>
                <div style={{ fontWeight: 600 }}>Reseñas reportadas · {reportedReviews}</div>
                <div className="proto-muted">Pendientes de moderación</div>
              </div>
              <button
                className="tbtn"
                style={{ marginLeft: 'auto' }}
                onClick={() => navigate('/admin/resenas')}
              >
                Moderar
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Actividad reciente de auditoría */}
      <div className="proto-card" style={{ marginTop: '16px', padding: '14px 12px 8px' }}>
        <div className="cardhead" style={{ padding: '0 8px' }}>
          <div className="t">Actividad administrativa reciente</div>
          <div className="a" onClick={() => navigate('/admin/auditoria')} role="button" tabIndex={0}>
            Ver bitácora completa
          </div>
        </div>
        <table className="proto-table">
          <thead>
            <tr>
              <th>Actor</th>
              <th>Acción</th>
              <th>Entidad</th>
              <th>Motivo</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {recentAudit.map((ev) => (
              <tr key={ev.id}>
                <td>
                  <b>{ev.actorName}</b>
                  <div className="proto-muted" style={{ fontSize: '10.5px' }}>{ev.actorRole}</div>
                </td>
                <td>
                  <span className="proto-badge b-gray">{ev.action}</span>
                </td>
                <td>{ev.entityLabel}</td>
                <td className="proto-muted">{ev.reason}</td>
                <td className="proto-muted">{formatDateTime(ev.timestamp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
