import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Booking } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  adminBookingRepo,
  adminCompanyRepo,
  adminReviewRepo,
  adminTicketRepo,
  adminVerificationRepo,
} from '../services';
import { useAdminAuthStore } from '../store';
import { hasPermission } from '../permissions';
import { countByStatus, STATUS_LABELS } from '@/utils/metrics';
import { getErrorMessage } from '@/lib/api';

/**
 * A02 · Dashboard global (/admin/dashboard)
 * Carga indicadores reales desde la API según los permisos del nivel administrativo.
 */
export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAdminAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [certifiedCompanies, setCertifiedCompanies] = useState(0);
  const [pendingCompanies, setPendingCompanies] = useState(0);
  const [pendingVerifications, setPendingVerifications] = useState(0);
  const [openTickets, setOpenTickets] = useState(0);
  const [reportedReviews, setReportedReviews] = useState(0);

  const load = async () => {
    if (!user) return;
    try {
      setLoading(true);
      setError(null);
      const [bookingsData, companiesData, verificationsData, ticketsData, reviewsData] =
        await Promise.all([
          adminBookingRepo.list().catch(() => []),
          hasPermission(user.role, 'companies:view')
            ? adminCompanyRepo.list().catch(() => [])
            : Promise.resolve([]),
          hasPermission(user.role, 'verifications:review')
            ? adminVerificationRepo.list(user).catch(() => [])
            : Promise.resolve([]),
          hasPermission(user.role, 'tickets:manage')
            ? adminTicketRepo.list().catch(() => [])
            : Promise.resolve([]),
          hasPermission(user.role, 'reviews:moderate')
            ? adminReviewRepo.list().catch(() => [])
            : Promise.resolve([]),
        ]);

      setBookings(bookingsData);
      setCertifiedCompanies(companiesData.filter((c) => c.status === 'certificada').length);
      setPendingCompanies(companiesData.filter((c) => c.status === 'pendiente').length);
      setPendingVerifications(verificationsData.filter((v) => v.status === 'pendiente').length);
      setOpenTickets(ticketsData.filter((t) => t.status !== 'resuelto').length);
      setReportedReviews(reviewsData.filter((r) => r.status === 'reportada').length);
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo cargar el resumen global.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (loading || !user) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const statusCounts = countByStatus(bookings);
  const statusBars = (Object.keys(STATUS_LABELS) as (keyof typeof STATUS_LABELS)[]).map((st) => ({
    key: st,
    label: STATUS_LABELS[st],
    count: statusCounts[st],
  }));
  const maxStatus = Math.max(1, ...statusBars.map((s) => s.count));

  return (
    <div className="proto-pane">
      <div className="kpis">
        <div
          className="kpi c1"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/admin/reservas')}
        >
          <div className="lb">Reservas totales</div>
          <div className="vl">{bookings.length}</div>
          <div className="dl">{statusCounts.confirmada} confirmadas</div>
        </div>
        {hasPermission(user.role, 'companies:view') && (
          <div
            className="kpi c2"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/admin/empresas')}
          >
            <div className="lb">Empresas certificadas</div>
            <div className="vl">{certifiedCompanies}</div>
            <div className="dl">{pendingCompanies} pendientes</div>
          </div>
        )}
        {hasPermission(user.role, 'verifications:review') && (
          <div
            className="kpi c3"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/admin/verificaciones')}
          >
            <div className="lb">Verificaciones pendientes</div>
            <div className="vl">{pendingVerifications}</div>
            <div className="dl">Personal por revisar</div>
          </div>
        )}
        {hasPermission(user.role, 'tickets:manage') && (
          <div
            className="kpi c4"
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/admin/soporte')}
          >
            <div className="lb">Tickets activos</div>
            <div className="vl">{openTickets}</div>
            <div className="dl">{reportedReviews} reseñas reportadas</div>
          </div>
        )}
      </div>

      <div className="proto-card" style={{ marginTop: 16 }}>
        <div className="cardhead">
          <div className="t">Reservas por estado · {bookings.length} total</div>
          <div className="a" onClick={() => navigate('/admin/reservas')} role="button" tabIndex={0}>
            Supervisar reservas
          </div>
        </div>
        <div className="bars">
          {statusBars.map((s) => (
            <div
              key={s.key}
              className={`bar ${s.key === 'confirmada' ? 'hl' : ''}`}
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
    </div>
  );
};

export default AdminDashboardPage;
