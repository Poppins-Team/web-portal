import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingRepository, financeRepository, companyRepository } from '@/repositories';
import { Booking, FinanceSummary, CompanyProfile } from '@/types';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

export const DashboardView: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [, setFinances] = useState<FinanceSummary | null>(null);
  const [company, setCompany] = useState<CompanyProfile | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [bookingsData, financesData, companyData] = await Promise.all([
          bookingRepository.list(),
          financeRepository.getSummary(),
          companyRepository.getProfile(),
        ]);
        setBookings(bookingsData);
        setFinances(financesData);
        setCompany(companyData);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  // Próximos servicios dinámicos desde el repositorio local
  const upcomingServices = bookings.slice(0, 3).map((b, i) => {
    const times = ['2:00 PM', '4:30 PM', '6:00 PM'];
    const time = times[i] || '10:00 AM';
    const isEnCamino = b.status === 'EN_CAMINO';
    const isConfirmada = b.status === 'CONFIRMADA' && b.assignedStaffName;
    const badgeText = isEnCamino ? 'En camino' : isConfirmada ? 'Confirmada' : 'Asignar';
    const badgeClass = isEnCamino ? 'b-tang' : isConfirmada ? 'b-ok' : 'b-warn';

    return {
      id: b.id,
      time,
      timeColor: i === 0 ? 'var(--tang)' : 'var(--wine)',
      title: `${b.customerName} · ${b.serviceName}`,
      subtitle: `${b.zone} · ${b.assignedStaffName || 'sin asignar'}`,
      badgeText,
      badgeClass,
    };
  });

  return (
    <div className="proto-pane">
      {/* 4 KPIs con bordes laterales de color oficial */}
      <div className="kpis">
        <div
          className="kpi c1"
          onClick={() => navigate('/empresa/reservas')}
          style={{ cursor: 'pointer' }}
          title="Ver todas las solicitudes y reservas"
        >
          <div className="lb">Solicitudes hoy</div>
          <div className="vl">14</div>
          <div className="dl up">▲ 3 vs. ayer</div>
        </div>

        <div
          className="kpi c2"
          onClick={() => navigate('/empresa/ingresos')}
          style={{ cursor: 'pointer' }}
          title="Ver métricas de ingresos"
        >
          <div className="lb">Ingresos del mes</div>
          <div className="vl">RD$248K</div>
          <div className="dl up">▲ 12%</div>
        </div>

        <div
          className="kpi c3"
          onClick={() => navigate('/empresa/resenas')}
          style={{ cursor: 'pointer' }}
          title="Ver reseñas de clientes"
        >
          <div className="lb">Calificación</div>
          <div className="vl">{company?.rating || '4.9'}</div>
          <div className="dl">312 reseñas</div>
        </div>

        <div
          className="kpi c4"
          onClick={() => navigate('/empresa/agenda')}
          style={{ cursor: 'pointer' }}
          title="Ver agenda y citas activas"
        >
          <div className="lb">Servicios activos</div>
          <div className="vl">6</div>
          <div className="dl">2 en camino</div>
        </div>
      </div>

      {/* Grid de 2 columnas: Gráfico de Ingresos + Próximos Servicios */}
      <div className="proto-grid2" style={{ marginTop: '16px' }}>
        {/* Gráfico de barras: Ingresos últimos 7 meses */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Ingresos · últimos 7 meses</div>
            <div
              className="a"
              onClick={() => navigate('/empresa/ingresos')}
              role="button"
              tabIndex={0}
            >
              Ver métricas
            </div>
          </div>
          <div className="bars">
            <div className="bar">
              <div className="col" style={{ height: '46%' }}></div>
              <div className="lb">Ene</div>
            </div>
            <div className="bar">
              <div className="col" style={{ height: '58%' }}></div>
              <div className="lb">Feb</div>
            </div>
            <div className="bar">
              <div className="col" style={{ height: '52%' }}></div>
              <div className="lb">Mar</div>
            </div>
            <div className="bar">
              <div className="col" style={{ height: '68%' }}></div>
              <div className="lb">Abr</div>
            </div>
            <div className="bar">
              <div className="col" style={{ height: '74%' }}></div>
              <div className="lb">May</div>
            </div>
            <div className="bar">
              <div className="col" style={{ height: '82%' }}></div>
              <div className="lb">Jun</div>
            </div>
            <div className="bar hl">
              <div className="col" style={{ height: '95%' }}></div>
              <div className="lb">Jul</div>
            </div>
          </div>
        </div>

        {/* Lista de Próximos Servicios */}
        <div className="proto-card">
          <div className="cardhead">
            <div className="t">Próximos servicios</div>
            <div
              className="a"
              onClick={() => navigate('/empresa/agenda')}
              role="button"
              tabIndex={0}
            >
              Agenda
            </div>
          </div>

          <div style={{ fontSize: '12.5px' }}>
            {upcomingServices.map((srv, idx) => (
              <div
                key={srv.id || idx}
                onClick={() => navigate(`/empresa/reservas/${srv.id}`)}
                style={{
                  display: 'flex',
                  gap: '12px',
                  padding: '11px 0',
                  borderBottom: idx < upcomingServices.length - 1 ? '1px solid var(--line)' : 'none',
                  cursor: 'pointer',
                  alignItems: 'center',
                }}
                className="hover:bg-[#fdf6f2] px-2 rounded-lg transition-colors"
              >
                <b style={{ color: srv.timeColor, width: '60px' }}>{srv.time}</b>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: 'var(--ink)' }} className="truncate">
                    {srv.title}
                  </div>
                  <div className="proto-muted truncate">{srv.subtitle}</div>
                </div>
                <span className={`proto-badge ${srv.badgeClass}`}>
                  {srv.badgeText}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
